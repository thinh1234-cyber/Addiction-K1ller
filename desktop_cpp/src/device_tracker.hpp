#ifndef DEVICE_TRACKER_HPP
#define DEVICE_TRACKER_HPP

#include <string>
#include <map>
#include <set>
#include <chrono>
#include <windows.h>
#include <psapi.h>

class DeviceTracker {
public:
    DeviceTracker();
    ~DeviceTracker();

    void tick(bool anti_double_counting = true);
    void load_db();
    void save_db();

    bool is_browser(const std::wstring& exe_name) const;
    std::wstring get_active_process_name();
    const std::map<std::wstring, uint64_t>& get_stats() const { return app_seconds_; }

private:
    std::set<std::wstring> browser_list_;
    std::map<std::wstring, uint64_t> app_seconds_;
    std::chrono::steady_clock::time_point last_tick_;
    std::chrono::steady_clock::time_point last_db_save_;

    std::wstring db_file_path_;
    std::wstring get_today_key();
    std::wstring to_lower(std::wstring str) const;
};

#endif // DEVICE_TRACKER_HPP
