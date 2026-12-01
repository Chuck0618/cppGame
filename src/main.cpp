#include "game.hpp"
#include "httplib.h"

#include <cstdlib>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

namespace {

std::string read_known_file(const std::string &root, const std::string &name) {
    std::ifstream input(root + "/" + name, std::ios::binary);
    if (!input) return {};
    std::ostringstream buffer;
    buffer << input.rdbuf();
    return buffer.str();
}

void add_security_headers(httplib::Response &res) {
    res.set_header("X-Content-Type-Options", "nosniff");
    res.set_header("X-Frame-Options", "DENY");
    res.set_header("Referrer-Policy", "no-referrer");
    res.set_header("Cross-Origin-Resource-Policy", "same-origin");
    res.set_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    res.set_header("Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
        "connect-src 'self'; font-src 'self'; media-src 'self'; object-src 'none'; "
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
}

int parse_port(const char *value) {
    if (!value || !*value) return 8080;
    try {
        const int port = std::stoi(value);
        if (port > 0 && port <= 65535) return port;
    } catch (...) {
        // Report the same error for malformed and out-of-range values.
    }
    throw std::invalid_argument("invalid TCP port");
}

} // namespace

int main(int argc, char **argv) {
    try {
        const std::string root = argc > 1 ? argv[1] : "public";
        const int port = argc > 2 ? parse_port(argv[2]) : parse_port(std::getenv("CPPGAME_PORT"));
        const char *host_env = std::getenv("CPPGAME_HOST");
        const std::string host = argc > 3 ? argv[3] : (host_env && *host_env ? host_env : "127.0.0.1");

        httplib::Server server;
        server.new_task_queue = [] { return new httplib::ThreadPool(4, 32); };
        server.set_read_timeout(5, 0);
        server.set_write_timeout(5, 0);
        server.set_keep_alive_max_count(64);
        server.set_payload_max_length(16 * 1024);

        server.set_pre_routing_handler([](const httplib::Request &req, httplib::Response &res) {
            add_security_headers(res);
            res.set_header("Cache-Control", req.path.rfind("/api/", 0) == 0 ? "no-store" : "no-cache");
            const bool record_post = req.method == "POST" && req.path == "/api/game/records";
            if (req.method != "GET" && req.method != "HEAD" && !record_post) {
                res.status = 405;
                res.set_header("Allow", "GET, HEAD, POST");
                res.set_content("method not allowed\n", "text/plain; charset=utf-8");
                return httplib::Server::HandlerResponse::Handled;
            }
            return httplib::Server::HandlerResponse::Unhandled;
        });

        server.Get("/api/health", [](const httplib::Request &, httplib::Response &res) {
            res.set_content(
                "{\"status\":\"ok\",\"service\":\"cppGame\",\"version\":\"1.0.0\"}",
                "application/json; charset=utf-8");
        });
        register_game_routes(server, root);

        const auto game_page = [root](const httplib::Request &, httplib::Response &res) {
            const auto body = read_known_file(root, "game.html");
            if (body.empty()) {
                res.status = 404;
                res.set_content("game page not found\n", "text/plain; charset=utf-8");
                return;
            }
            res.set_content(body, "text/html; charset=utf-8");
        };
        server.Get("/", game_page);
        server.Get("/index.html", game_page);
        server.Get("/game", game_page);

        const std::vector<std::pair<std::string, std::string>> redirects = {
            {"/game/", "/game"},
            {"/test", "/game"}, {"/test/", "/game"},
            {"/test/chick-run.css", "/game/chick-run.css"},
            {"/test/chick-run.js", "/game/chick-run.js"},
            {"/admin/test/chick-run", "/game"},
            {"/admin/test/chick-run.css", "/game/chick-run.css"},
            {"/admin/test/chick-run.js", "/game/chick-run.js"},
        };
        for (const auto &[from, to] : redirects) {
            server.Get(from, [to](const httplib::Request &, httplib::Response &res) {
                res.status = 301;
                res.set_header("Location", to);
            });
        }

        if (!server.set_mount_point("/", root.c_str())) {
            std::cerr << "cannot mount public root: " << root << '\n';
            return 2;
        }
        server.set_error_handler([](const httplib::Request &req, httplib::Response &res) {
            if (req.path.rfind("/api/", 0) == 0) {
                res.set_content("{\"error\":\"resource not found\"}",
                                "application/json; charset=utf-8");
            } else {
                res.set_content("page not found\n", "text/plain; charset=utf-8");
            }
        });
        server.set_exception_handler([](const httplib::Request &, httplib::Response &res,
                                       std::exception_ptr ep) {
            try {
                if (ep) std::rethrow_exception(ep);
            } catch (const std::exception &e) {
                std::cerr << "request exception: " << e.what() << '\n';
            } catch (...) {
                std::cerr << "unknown request exception\n";
            }
            res.status = 500;
            res.set_content("internal server error\n", "text/plain; charset=utf-8");
        });
        server.set_logger([](const httplib::Request &req, const httplib::Response &res) {
            std::cout << req.method << ' ' << req.path << ' ' << res.status << '\n';
        });

        std::cout << "cppGame listening on " << host << ':' << port << ", root=" << root << '\n';
        if (!server.listen(host.c_str(), port)) {
            std::cerr << "failed to listen on " << host << ':' << port << '\n';
            return 1;
        }
        return 0;
    } catch (const std::exception &error) {
        std::cerr << error.what() << '\n';
        return 2;
    }
}
