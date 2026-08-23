#include "device_tracker.hpp"
#include <algorithm>
#include <cwctype>

DeviceTracker::DeviceTracker() {
    browser_list_ = {
        L"chrome.exe", L"msedge.exe", L"brave.exe", L"opera.exe",
        L"firefox.exe", L"vivaldi.exe", L"arc.exe", L"sidekick.exe"
    };
    last_tick_ = std::chrono::steady_clock::now();
}

std::wstring DeviceTracker::to_lower(std::wstring str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](wchar_t c) { return std::towlower(c); });
    return str;
}

bool DeviceTracker::is_browser(const std::wstring& exe_name) const {
    if (exe_name.empty()) return false;
    return browser_list_.find(to_lower(exe_name)) != browser_list_.end();
}

std::wstring DeviceTracker::get_active_process_name() {
    HWND hwnd = GetForegroundWindow();
    if (!hwnd) return L"";

    DWORD pid = 0;
    GetWindowThreadProcessId(hwnd, &pid);
    if (pid == 0) return L"";

    HANDLE hProcess = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
    if (!hProcess) return L"";

    wchar_t path[MAX_PATH];
    DWORD size = MAX_PATH;
    std::wstring exe_name = L"";
    if (QueryFullProcessImageNameW(hProcess, 0, path, &size)) {
        std::wstring full_path(path);
        size_t pos = full_path.find_last_of(L"\\/");
        if (pos != std::wstring::npos) {
            exe_name = full_path.substr(pos + 1);
        } else {
            exe_name = full_path;
        }
    }
    CloseHandle(hProcess);
    return to_lower(exe_name);
}

void DeviceTracker::tick(bool anti_double_counting) {
    auto now = std::chrono::steady_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(now - last_tick_).count();
    last_tick_ = now;

    if (elapsed <= 0 || elapsed > 30) return;

    std::wstring exe_name = get_active_process_name();
    if (exe_name.empty()) return;

    std::wstring key = (anti_double_counting && is_browser(exe_name)) ? L"Chrome (Web Browsing)" : exe_name;
    app_seconds_[key] += elapsed;
}
