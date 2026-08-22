#include "device_tracker.hpp"
#include <algorithm>
#include <iostream>

DeviceTracker::DeviceTracker() {
    browser_list_ = {
        "chrome.exe", "msedge.exe", "brave.exe", "opera.exe",
        "firefox.exe", "vivaldi.exe", "arc.exe", "sidekick.exe"
    };
    last_tick_ = std::chrono::steady_clock::now();
}

std::string DeviceTracker::to_lower(std::string str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](unsigned char c) { return std::tolower(c); });
    return str;
}

bool DeviceTracker::is_browser(const std::string& exe_name) const {
    if (exe_name.empty()) return false;
    return browser_list_.find(to_lower(exe_name)) != browser_list_.end();
}

std::string DeviceTracker::get_active_process_name() {
    HWND hwnd = GetForegroundWindow();
    if (!hwnd) return "";

    DWORD pid = 0;
    GetWindowThreadProcessId(hwnd, &pid);
    if (pid == 0) return "";

    HANDLE hProcess = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
    if (!hProcess) return "";

    char path[MAX_PATH];
    DWORD size = MAX_PATH;
    std::string exe_name = "";
    if (QueryFullProcessImageNameA(hProcess, 0, path, &size)) {
        std::string full_path(path);
        size_t pos = full_path.find_last_of("\\/");
        if (pos != std::string::npos) {
            exe_name = full_path.substr(pos + 1);
        } else {
            exe_name = full_path;
        }
    }
    CloseHandle(hProcess);
    return to_lower(exe_name);
}

void DeviceTracker::tick() {
    auto now = std::chrono::steady_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(now - last_tick_).count();
    last_tick_ = now;

    // Anti-Sleep/Hibernate gap protection
    if (elapsed <= 0 || elapsed > 30) return;

    std::string exe_name = get_active_process_name();
    if (exe_name.empty()) return;

    // Anti-Double-Counting Rule:
    // If active window is a browser, aggregate under "Chrome (Web Browsing)"
    // and rely on Chrome Extension for detailed site analytics!
    std::string key = is_browser(exe_name) ? "Chrome (Web Browsing)" : exe_name;
    app_seconds_[key] += elapsed;
}
