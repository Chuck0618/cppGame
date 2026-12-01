#include "game.hpp"

#include "json.hpp"
#include <sqlite3.h>

#include <algorithm>
#include <chrono>
#include <cctype>
#include <cstdlib>
#include <ctime>
#include <filesystem>
#include <iostream>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

namespace fs = std::filesystem;
using nlohmann::json;

void send_json(httplib::Response &res, const json &body, int status = 200) {
    res.status = status;
    res.set_header("Cache-Control", "no-store");
    res.set_content(body.dump(), "application/json; charset=utf-8");
}

std::string trim(const std::string &value) {
    const auto first = std::find_if_not(value.begin(), value.end(), [](unsigned char c) {
        return std::isspace(c);
    });
    const auto last = std::find_if_not(value.rbegin(), value.rend(), [](unsigned char c) {
        return std::isspace(c);
    }).base();
    if (first >= last) return {};
    return std::string(first, last);
}

std::size_t utf8_points(const std::string &value) {
    return static_cast<std::size_t>(std::count_if(value.begin(), value.end(),
        [](unsigned char c) { return (c & 0xc0) != 0x80; }));
}

std::string now_iso() {
    const std::time_t now = std::time(nullptr);
    std::tm tm{};
    gmtime_r(&now, &tm);
    char buffer[32];
    if (std::strftime(buffer, sizeof(buffer), "%Y-%m-%dT%H:%M:%SZ", &tm) == 0) {
        throw std::runtime_error("cannot format timestamp");
    }
    return buffer;
}

std::string request_ip(const httplib::Request &req) {
    if (req.remote_addr == "127.0.0.1" || req.remote_addr == "::1") {
        const std::string forwarded = trim(req.get_header_value("X-Real-IP"));
        if (!forwarded.empty() && forwarded.size() <= 64) return forwarded;
    }
    return req.remote_addr.empty() ? "unknown" : req.remote_addr;
}

json parse_body(const httplib::Request &req) {
    try {
        const auto body = json::parse(req.body);
        if (!body.is_object()) throw std::invalid_argument("请求体必须是 JSON 对象");
        return body;
    } catch (const json::exception &) {
        throw std::invalid_argument("请求体不是合法 JSON");
    }
}

int record_limit(const httplib::Request &req) {
    if (!req.has_param("limit")) return 10;
    const std::string raw = req.get_param_value("limit");
    if (raw.empty() || raw.size() > 2 ||
        !std::all_of(raw.begin(), raw.end(), [](unsigned char c) { return std::isdigit(c); })) {
        throw std::invalid_argument("limit 无效");
    }
    const int value = std::stoi(raw);
    if (value < 1 || value > 50) throw std::invalid_argument("limit 必须在 1–50 之间");
    return value;
}

class GameDatabase {
public:
    explicit GameDatabase(const fs::path &path) {
        std::error_code ec;
        if (path.has_parent_path() && !fs::create_directories(path.parent_path(), ec) && ec) {
            throw std::runtime_error("cannot create game data directory");
        }
        if (sqlite3_open(path.c_str(), &db_) != SQLITE_OK) {
            const std::string message = db_ ? sqlite3_errmsg(db_) : "cannot open game database";
            if (db_) sqlite3_close(db_);
            db_ = nullptr;
            throw std::runtime_error(message);
        }
        fs::permissions(path, fs::perms::owner_read | fs::perms::owner_write, ec);
        sqlite3_busy_timeout(db_, 5000);
        execute_script("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;");
        execute_script(R"SQL(
            CREATE TABLE IF NOT EXISTS completion_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 4),
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_completion_records_created
                ON completion_records(created_at DESC, id DESC);
        )SQL");
    }

    ~GameDatabase() { if (db_) sqlite3_close(db_); }
    GameDatabase(const GameDatabase &) = delete;
    GameDatabase &operator=(const GameDatabase &) = delete;

    json records(int limit) {
        std::lock_guard<std::mutex> lock(mutex_);
        const long long total = scalar("SELECT COUNT(*) FROM completion_records");
        const auto rows = query(
            "SELECT id,name,level,created_at FROM completion_records "
            "ORDER BY id DESC LIMIT ?", {limit});
        return {{"total", total}, {"records", rows}};
    }

    json create(const std::string &name, int level) {
        std::lock_guard<std::mutex> lock(mutex_);
        execute("INSERT INTO completion_records(name,level,created_at) VALUES(?,?,?)",
                {name, level, now_iso()});
        const long long id = sqlite3_last_insert_rowid(db_);
        const auto rows = query(
            "SELECT id,name,level,created_at FROM completion_records WHERE id=?", {id});
        if (rows.empty()) throw std::runtime_error("cannot read inserted completion record");
        return rows[0];
    }

private:
    json query(const std::string &sql, const std::vector<json> &params = {}) {
        sqlite3_stmt *stmt = nullptr;
        if (sqlite3_prepare_v2(db_, sql.c_str(), -1, &stmt, nullptr) != SQLITE_OK) {
            throw std::runtime_error(sqlite3_errmsg(db_));
        }
        std::unique_ptr<sqlite3_stmt, decltype(&sqlite3_finalize)> guard(stmt, sqlite3_finalize);
        bind(stmt, params);
        json rows = json::array();
        while (true) {
            const int rc = sqlite3_step(stmt);
            if (rc == SQLITE_DONE) break;
            if (rc != SQLITE_ROW) throw std::runtime_error(sqlite3_errmsg(db_));
            json row = json::object();
            for (int i = 0; i < sqlite3_column_count(stmt); ++i) {
                const std::string name = sqlite3_column_name(stmt, i);
                if (sqlite3_column_type(stmt, i) == SQLITE_INTEGER) {
                    row[name] = sqlite3_column_int64(stmt, i);
                } else {
                    const auto *text = sqlite3_column_text(stmt, i);
                    row[name] = text ? reinterpret_cast<const char *>(text) : "";
                }
            }
            rows.push_back(std::move(row));
        }
        return rows;
    }

    void execute(const std::string &sql, const std::vector<json> &params = {}) {
        sqlite3_stmt *stmt = nullptr;
        if (sqlite3_prepare_v2(db_, sql.c_str(), -1, &stmt, nullptr) != SQLITE_OK) {
            throw std::runtime_error(sqlite3_errmsg(db_));
        }
        std::unique_ptr<sqlite3_stmt, decltype(&sqlite3_finalize)> guard(stmt, sqlite3_finalize);
        bind(stmt, params);
        if (sqlite3_step(stmt) != SQLITE_DONE) throw std::runtime_error(sqlite3_errmsg(db_));
    }

    void execute_script(const std::string &sql) {
        char *message = nullptr;
        if (sqlite3_exec(db_, sql.c_str(), nullptr, nullptr, &message) != SQLITE_OK) {
            const std::string error = message ? message : "database initialization failed";
            sqlite3_free(message);
            throw std::runtime_error(error);
        }
    }

    static void bind(sqlite3_stmt *stmt, const std::vector<json> &params) {
        for (std::size_t i = 0; i < params.size(); ++i) {
            const auto &value = params[i];
            const int index = static_cast<int>(i + 1);
            int rc = SQLITE_MISMATCH;
            if (value.is_number_integer() || value.is_number_unsigned()) {
                rc = sqlite3_bind_int64(stmt, index, value.get<long long>());
            } else if (value.is_string()) {
                const auto text = value.get<std::string>();
                rc = sqlite3_bind_text(stmt, index, text.c_str(),
                                       static_cast<int>(text.size()), SQLITE_TRANSIENT);
            } else throw std::invalid_argument("unsupported SQL parameter");
            if (rc != SQLITE_OK) throw std::runtime_error("cannot bind SQL parameter");
        }
    }

    long long scalar(const std::string &sql) {
        const auto rows = query(sql);
        if (rows.empty() || rows[0].empty()) return 0;
        return rows[0].begin().value().get<long long>();
    }

    sqlite3 *db_ = nullptr;
    std::mutex mutex_;
};

class RecordRateLimiter {
public:
    bool allowed(const std::string &ip) {
        std::lock_guard<std::mutex> lock(mutex_);
        const auto now = std::chrono::steady_clock::now();
        auto &entry = entries_[ip];
        if (entry.count == 0 || now - entry.started >= std::chrono::minutes(10)) {
            entry.started = now;
            entry.count = 0;
        }
        if (entry.count >= 8) return false;
        ++entry.count;
        if (entries_.size() > 4096) entries_.clear();
        return true;
    }

private:
    struct Entry {
        int count = 0;
        std::chrono::steady_clock::time_point started;
    };
    std::mutex mutex_;
    std::unordered_map<std::string, Entry> entries_;
};

class GameController {
public:
    explicit GameController(const std::string &public_root) {
        const fs::path base = fs::absolute(public_root).parent_path();
        const char *custom = std::getenv("GAME_DB_PATH");
        const fs::path path = custom && *custom ? fs::path(custom) :
            base / "data" / "game.db";
        database_ = std::make_unique<GameDatabase>(path);
    }

    void list(const httplib::Request &req, httplib::Response &res) {
        send_json(res, database_->records(record_limit(req)));
    }

    void create(const httplib::Request &req, httplib::Response &res) {
        const auto body = parse_body(req);
        if (!body.contains("name") || !body["name"].is_string()) {
            throw std::invalid_argument("请输入姓名");
        }
        if (!body.contains("level") || !body["level"].is_number_integer()) {
            throw std::invalid_argument("关卡无效");
        }
        const std::string name = trim(body["name"].get<std::string>());
        if (name.empty()) throw std::invalid_argument("请输入姓名");
        if (name.size() > 80 || utf8_points(name) > 20) {
            throw std::invalid_argument("姓名不能超过 20 个字符");
        }
        if (std::any_of(name.begin(), name.end(), [](unsigned char c) { return c < 32 || c == 127; })) {
            throw std::invalid_argument("姓名不能包含控制字符");
        }
        const int level = body["level"].get<int>();
        if (level < 1 || level > 4) throw std::invalid_argument("关卡无效");
        if (!limiter_.allowed(request_ip(req))) {
            res.set_header("Retry-After", "600");
            send_json(res, {{"error", "提交过于频繁，请稍后再试"}}, 429);
            return;
        }
        send_json(res, {{"ok", true}, {"record", database_->create(name, level)}}, 201);
    }

private:
    std::unique_ptr<GameDatabase> database_;
    RecordRateLimiter limiter_;
};

template <typename Handler>
auto game_route(Handler handler) {
    return [handler](const httplib::Request &req, httplib::Response &res) {
        try {
            handler(req, res);
        } catch (const std::invalid_argument &error) {
            send_json(res, {{"error", error.what()}}, 400);
        } catch (const std::exception &error) {
            std::cerr << "game record request error: " << error.what() << '\n';
            send_json(res, {{"error", "通关记录服务暂时不可用"}}, 500);
        }
    };
}

} // namespace

void register_game_routes(httplib::Server &server,
                          const std::string &public_root) {
    const auto controller = std::make_shared<GameController>(public_root);
    server.Get("/api/game/records", game_route(
        [controller](const auto &req, auto &res) { controller->list(req, res); }));
    server.Post("/api/game/records", game_route(
        [controller](const auto &req, auto &res) { controller->create(req, res); }));
}
