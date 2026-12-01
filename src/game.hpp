#pragma once

#include "httplib.h"
#include <string>

// Public, optional completion records. The SQLite database lives outside the
// public mount and survives process restarts and source deployments.
void register_game_routes(httplib::Server &server,
                          const std::string &public_root);
