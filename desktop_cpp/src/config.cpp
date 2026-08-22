#include "config.hpp"
#include <iostream>

ConfigManager::ConfigManager() {
    char appdata[MAX_PATH];
    if (SUCCEEDED(SHGetFolderPathA(NULL, CSIDL_APPDATA, NULL, 0, appdata))) {
        std::string dir = std::string(appdata) + "\\AddictionK1ller";
        ensure_directory_exists(dir);
        config_path_ = dir + "\\config.txt";
    } else {
        config_path_ = "config.txt";
    }
    load();
}

std::string ConfigManager::to_lower(std::string str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](unsigned char c) { return std::tolower(c); });
    return str;
}

void ConfigManager::ensure_directory_exists(const std::string& path) {
    CreateDirectoryA(path.c_str(), NULL);
}

void ConfigManager::load() {
    blocked_apps_.clear();
    std::ifstream file(config_path_);
    if (!file.is_open()) return;

    std::string line;
    while (std::getline(file, line)) {
        // Trim whitespace
        line.erase(0, line.find_first_not_of(" \t\r\n"));
        line.erase(line.find_last_not_of(" \t\r\n") + 1);
        if (!line.empty()) {
            blocked_apps_.push_back(to_lower(line));
        }
    }
}

void ConfigManager::save() {
    std::ofstream file(config_path_);
    if (!file.is_open()) return;

    for (const auto& app : blocked_apps_) {
        file << app << "\n";
    }
}

void ConfigManager::add_blocked_app(const std::string& exe_name) {
    std::string clean = to_lower(exe_name);
    if (clean.empty()) return;
    if (std::find(blocked_apps_.begin(), blocked_apps_.end(), clean) == blocked_apps_.end()) {
        blocked_apps_.push_back(clean);
        save();
    }
}

void ConfigManager::remove_blocked_app(const std::string& exe_name) {
    std::string clean = to_lower(exe_name);
    auto it = std::remove(blocked_apps_.begin(), blocked_apps_.end(), clean);
    if (it != blocked_apps_.end()) {
        blocked_apps_.erase(it, blocked_apps_.end());
        save();
    }
}

bool ConfigManager::is_blocked(const std::string& exe_name) const {
    std::string clean = to_lower(exe_name);
    return std::find(blocked_apps_.begin(), blocked_apps_.end(), clean) != blocked_apps_.end();
}
