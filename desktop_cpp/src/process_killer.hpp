#ifndef PROCESS_KILLER_HPP
#define PROCESS_KILLER_HPP

#include <string>
#include <vector>
#include <windows.h>
#include <tlhelp32.h>
#include "config.hpp"

class ProcessKiller {
public:
    explicit ProcessKiller(ConfigManager& config);
    std::vector<std::string> scan_and_kill();

private:
    ConfigManager& config_;
    void show_popup_notification(const std::string& exe_name);
    std::string to_lower(std::string str) const;
};

#endif // PROCESS_KILLER_HPP
