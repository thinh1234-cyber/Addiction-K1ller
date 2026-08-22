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
    void tick();

    bool is_browser(const std::string& exe_name) const;
    std::string get_active_process_name();
    const std::map<std::string, uint64_t>& get_stats() const { return app_seconds_; }

private:
    std::set<std::string> browser_list_;
    std::map<std::string, uint64_t> app_seconds_;
    std::chrono::steady_clock::time_point last_tick_;

    std::string to_lower(std::string str) const;
};

#endif // DEVICE_TRACKER_HPP
