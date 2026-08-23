#include "device_tracker.hpp"
#include <algorithm>
#include <cwctype>
#include <fstream>
#include <sstream>
#include <ctime>
#include <shlobj.h>
#include <codecvt>
#include <locale>

DeviceTracker::DeviceTracker() {
    browser_list_ = {
        L"chrome.exe", L"msedge.exe", L"brave.exe", L"opera.exe",
        L"firefox.exe", L"vivaldi.exe", L"arc.exe", L"sidekick.exe"
    };
    last_tick_ = std::chrono::steady_clock::now();
    last_db_save_ = std::chrono::steady_clock::now();

    // Determine APPDATA database file path
    wchar_t appdata_path[MAX_PATH];
    if (SUCCEEDED(SHGetFolderPathW(NULL, CSIDL_APPDATA, NULL, 0, appdata_path))) {
        std::wstring dir = std::wstring(appdata_path) + L"\\AddictionK1ller";
        CreateDirectoryW(dir.c_str(), NULL);
        db_file_path_ = dir + L"\\stats.json";
    } else {
        db_file_path_ = L"stats.json";
    }

    load_db();
}

DeviceTracker::~DeviceTracker() {
    save_db();
}

std::wstring DeviceTracker::get_today_key() {
    std::time_t t = std::time(nullptr);
    std::tm tm_buf;
    localtime_s(&tm_buf, &t);
    wchar_t buf[20];
    wcsftime(buf, sizeof(buf)/sizeof(wchar_t), L"%Y-%m-%d", &tm_buf);
    return std::wstring(buf);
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

    // Merge all browser executables into chrome.exe to align with Extension database
    std::wstring key = (anti_double_counting && is_browser(exe_name)) ? L"chrome.exe" : exe_name;
    app_seconds_[key] += elapsed;

    // Periodically save to persistent database file every 5 seconds
    auto db_elapsed = std::chrono::duration_cast<std::chrono::seconds>(now - last_db_save_).count();
    if (db_elapsed >= 5) {
        save_db();
        last_db_save_ = now;
    }
}

void DeviceTracker::load_db() {
    std::ifstream file(db_file_path_.c_str());
    if (!file.is_open()) return;

    std::stringstream buffer;
    buffer << file.rdbuf();
    file.close();

    std::string content = buffer.str();
    if (content.empty()) return;

    // Parse JSON stats object: "app_name": seconds
    std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>> converter;
    std::wstring wcontent = converter.from_bytes(content);

    size_t pos = 0;
    while ((pos = wcontent.find(L"\"", pos)) != std::wstring::npos) {
        size_t key_start = pos + 1;
        size_t key_end = wcontent.find(L"\"", key_start);
        if (key_end == std::wstring::npos) break;

        std::wstring key = wcontent.substr(key_start, key_end - key_start);
        size_t colon = wcontent.find(L":", key_end);
        if (colon == std::wstring::npos) break;

        size_t val_start = colon + 1;
        while (val_start < wcontent.length() && (wcontent[val_start] == L' ' || wcontent[val_start] == L'\t' || wcontent[val_start] == L'\r' || wcontent[val_start] == L'\n')) {
            val_start++;
        }

        size_t val_end = val_start;
        while (val_end < wcontent.length() && std::iswdigit(wcontent[val_end])) {
            val_end++;
        }

        if (val_end > val_start) {
            std::wstring val_str = wcontent.substr(val_start, val_end - val_start);
            uint64_t sec = std::stoull(val_str);
            if (key != L"type" && key != L"date" && key != L"stats") {
                app_seconds_[key] = sec;
            }
        }
        pos = val_end;
    }
}

void DeviceTracker::save_db() {
    std::wstringstream ss;
    ss << L"{\n";
    ss << L"  \"date\": \"" << get_today_key() << L"\",\n";
    ss << L"  \"stats\": {\n";

    size_t count = 0;
    for (const auto& pair : app_seconds_) {
        ss << L"    \"" << pair.first << L"\": " << pair.second << (count + 1 < app_seconds_.size() ? L",\n" : L"\n");
        count++;
    }
    ss << L"  }\n";
    ss << L"}\n";

    std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>> converter;
    std::string content = converter.to_bytes(ss.str());

    std::ofstream out(db_file_path_.c_str());
    if (out.is_open()) {
        out << content;
        out.close();
    }
}
