#include "config.hpp"
#include <iostream>
#include <cwctype>

ConfigManager::ConfigManager() {
    wchar_t appdata[MAX_PATH];
    if (SUCCEEDED(SHGetFolderPathW(NULL, CSIDL_APPDATA, NULL, 0, appdata))) {
        std::wstring dir = std::wstring(appdata) + L"\\AddictionK1ller";
        ensure_directory_exists(dir);
        config_path_ = dir + L"\\config.txt";
    } else {
        config_path_ = L"config.txt";
    }
    load();
}

std::wstring ConfigManager::to_lower(std::wstring str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](wchar_t c) { return std::towlower(c); });
    return str;
}

void ConfigManager::ensure_directory_exists(const std::wstring& path) {
    CreateDirectoryW(path.c_str(), NULL);
}

void ConfigManager::load() {
    blocked_apps_.clear();
    std::wifstream file(config_path_.c_str());
    if (!file.is_open()) return;

    std::wstring line;
    while (std::getline(file, line)) {
        // Trim whitespace
        line.erase(0, line.find_first_not_of(L" \t\r\n"));
        line.erase(line.find_last_not_of(L" \t\r\n") + 1);
        if (!line.empty()) {
            blocked_apps_.push_back(to_lower(line));
        }
    }
}

void ConfigManager::save() {
    std::wofstream file(config_path_.c_str());
    if (!file.is_open()) return;

    for (const auto& app : blocked_apps_) {
        file << app << L"\n";
    }
}

void ConfigManager::add_blocked_app(const std::wstring& exe_name) {
    std::wstring clean = to_lower(exe_name);
    if (clean.empty()) return;
    if (std::find(blocked_apps_.begin(), blocked_apps_.end(), clean) == blocked_apps_.end()) {
        blocked_apps_.push_back(clean);
        save();
    }
}

void ConfigManager::remove_blocked_app(const std::wstring& exe_name) {
    std::wstring clean = to_lower(exe_name);
    auto it = std::remove(blocked_apps_.begin(), blocked_apps_.end(), clean);
    if (it != blocked_apps_.end()) {
        blocked_apps_.erase(it, blocked_apps_.end());
        save();
    }
}

bool ConfigManager::is_blocked(const std::wstring& exe_name) const {
    std::wstring clean = to_lower(exe_name);
    return std::find(blocked_apps_.begin(), blocked_apps_.end(), clean) != blocked_apps_.end();
}
