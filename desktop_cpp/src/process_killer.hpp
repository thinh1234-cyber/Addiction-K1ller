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
    std::vector<std::wstring> scan_and_kill();

private:
    ConfigManager& config_;
    std::wstring to_lower(std::wstring str) const;
};

#endif // PROCESS_KILLER_HPP
