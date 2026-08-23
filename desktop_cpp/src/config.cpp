#include "config.hpp"
#include <iostream>
#include <cwctype>
#include <algorithm>

ConfigManager::ConfigManager()
    : autostart_(false), toast_alerts_(true), strict_mode_(false), anti_double_counting_(true), theme_(0), lang_(0) {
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

void ConfigManager::apply_autostart_registry(bool enable) {
    HKEY hKey;
    LONG res = RegOpenKeyExW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Run", 0, KEY_SET_VALUE | KEY_QUERY_VALUE, &hKey);
    if (res == ERROR_SUCCESS) {
        if (enable) {
            wchar_t exe_path[MAX_PATH];
            GetModuleFileNameW(NULL, exe_path, MAX_PATH);
            std::wstring launcher_path = exe_path;
            size_t pos = launcher_path.find_last_of(L"\\/");
            if (pos != std::wstring::npos) {
                std::wstring dir = launcher_path.substr(0, pos);
                launcher_path = dir + L"\\Addiction K1ller.exe";
                if (GetFileAttributesW(launcher_path.c_str()) == INVALID_FILE_ATTRIBUTES) {
                    launcher_path = exe_path;
                }
            }
            RegSetValueExW(hKey, L"AddictionK1ller", 0, REG_SZ, (BYTE*)launcher_path.c_str(), (DWORD)((launcher_path.length() + 1) * sizeof(wchar_t)));
        } else {
            RegDeleteValueW(hKey, L"AddictionK1ller");
        }
        RegCloseKey(hKey);
    }
}

void ConfigManager::load() {
    blocked_apps_.clear();
    std::wifstream file(config_path_.c_str());
    if (!file.is_open()) return;

    std::wstring line;
    bool reading_settings = false;
    while (std::getline(file, line)) {
        // Trim whitespace
        line.erase(0, line.find_first_not_of(L" \t\r\n"));
        line.erase(line.find_last_not_of(L" \t\r\n") + 1);
        if (line.empty()) continue;

        if (line == L"[SETTINGS]") {
            reading_settings = true;
            continue;
        } else if (line == L"[BLOCKED_APPS]") {
            reading_settings = false;
            continue;
        }

        if (reading_settings) {
            size_t eq = line.find(L'=');
            if (eq != std::wstring::npos) {
                std::wstring key = line.substr(0, eq);
                std::wstring val = line.substr(eq + 1);
                if (key == L"autostart") autostart_ = (val == L"1");
                else if (key == L"toast_alerts") toast_alerts_ = (val == L"1");
                else if (key == L"strict_mode") strict_mode_ = (val == L"1");
                else if (key == L"anti_double_counting") anti_double_counting_ = (val == L"1");
                else if (key == L"theme") theme_ = std::stoi(val);
                else if (key == L"lang") lang_ = std::stoi(val);
            }
        } else {
            std::wstring app = to_lower(line);
            // Extract filename if a path was saved
            size_t pos = app.find_last_of(L"\\/");
            if (pos != std::wstring::npos) app = app.substr(pos + 1);
            if (app.find(L".exe") == std::wstring::npos) app += L".exe";
            if (std::find(blocked_apps_.begin(), blocked_apps_.end(), app) == blocked_apps_.end()) {
                blocked_apps_.push_back(app);
            }
        }
    }
}

void ConfigManager::save() {
    std::wofstream file(config_path_.c_str());
    if (!file.is_open()) return;

    file << L"[BLOCKED_APPS]\n";
    for (const auto& app : blocked_apps_) {
        file << app << L"\n";
    }

    file << L"\n[SETTINGS]\n";
    file << L"autostart=" << (autostart_ ? L"1" : L"0") << L"\n";
    file << L"toast_alerts=" << (toast_alerts_ ? L"1" : L"0") << L"\n";
    file << L"strict_mode=" << (strict_mode_ ? L"1" : L"0") << L"\n";
    file << L"anti_double_counting=" << (anti_double_counting_ ? L"1" : L"0") << L"\n";
    file << L"theme=" << theme_ << L"\n";
    file << L"lang=" << lang_ << L"\n";
}

void ConfigManager::set_autostart(bool enable) {
    autostart_ = enable;
    apply_autostart_registry(enable);
    save();
}

void ConfigManager::set_toast_alerts(bool enable) {
    toast_alerts_ = enable;
    save();
}

void ConfigManager::set_strict_mode(bool enable) {
    strict_mode_ = enable;
    save();
}

void ConfigManager::set_anti_double_counting(bool enable) {
    anti_double_counting_ = enable;
    save();
}

void ConfigManager::set_theme(int theme) {
    theme_ = theme;
    save();
}

void ConfigManager::set_lang(int lang) {
    lang_ = lang;
    save();
}

void ConfigManager::add_blocked_app(const std::wstring& exe_name) {
    std::wstring clean = to_lower(exe_name);
    clean.erase(0, clean.find_first_not_of(L" \t\r\n"));
    clean.erase(clean.find_last_not_of(L" \t\r\n") + 1);
    if (clean.empty()) return;

    // Extract filename basename if full path was provided
    size_t pos = clean.find_last_of(L"\\/");
    if (pos != std::wstring::npos) {
        clean = clean.substr(pos + 1);
    }

    // Append .exe extension if omitted by user
    if (clean.find(L".exe") == std::wstring::npos) {
        clean += L".exe";
    }

    if (std::find(blocked_apps_.begin(), blocked_apps_.end(), clean) == blocked_apps_.end()) {
        blocked_apps_.push_back(clean);
        save();
    }
}

void ConfigManager::remove_blocked_app(const std::wstring& exe_name) {
    std::wstring clean = to_lower(exe_name);
    size_t pos = clean.find_last_of(L"\\/");
    if (pos != std::wstring::npos) clean = clean.substr(pos + 1);
    if (clean.find(L".exe") == std::wstring::npos) clean += L".exe";

    auto it = std::remove(blocked_apps_.begin(), blocked_apps_.end(), clean);
    if (it != blocked_apps_.end()) {
        blocked_apps_.erase(it, blocked_apps_.end());
        save();
    }
}

bool ConfigManager::is_blocked(const std::wstring& exe_name) const {
    std::wstring clean = to_lower(exe_name);
    size_t pos = clean.find_last_of(L"\\/");
    if (pos != std::wstring::npos) clean = clean.substr(pos + 1);

    for (const auto& app : blocked_apps_) {
        std::wstring app_clean = app;
        size_t p = app_clean.find_last_of(L"\\/");
        if (p != std::wstring::npos) app_clean = app_clean.substr(p + 1);

        if (clean == app_clean) return true;
        // Also check if entry matches without .exe
        if (clean.find(L".exe") != std::wstring::npos) {
            std::wstring no_exe = clean.substr(0, clean.length() - 4);
            if (no_exe == app_clean) return true;
        }
    }
    return false;
}
