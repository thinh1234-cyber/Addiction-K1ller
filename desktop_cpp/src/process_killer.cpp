#include "process_killer.hpp"
#include <algorithm>
#include <iostream>

ProcessKiller::ProcessKiller(ConfigManager& config) : config_(config) {}

std::string ProcessKiller::to_lower(std::string str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](unsigned char c) { return std::tolower(c); });
    return str;
}

void ProcessKiller::show_popup_notification(const std::string& exe_name) {
    std::string title = "Addiction K1ller - Da Tu Dong Dong Ung Dung";
    std::string msg = "Addiction K1ller Desktop:\nUng dung " + exe_name + " da bi tu dong dong de bao ve su tap trung cua ban!";
    
    // Spawn async Win32 MessageBox or Toast alert in separate thread so it doesn't block scanner
    std::string cmd = "cmd.exe /c start msg * \"" + msg + "\"";
    WinExec(cmd.c_str(), SW_HIDE);
}

std::vector<std::string> ProcessKiller::scan_and_kill() {
    std::vector<std::string> killed;
    const auto& blocked = config_.get_blocked_apps();
    if (blocked.empty()) return killed;

    HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot == INVALID_HANDLE_VALUE) return killed;

    PROCESSENTRY32 pe;
    pe.dwSize = sizeof(PROCESSENTRY32);

    if (Process32First(snapshot, &pe)) {
        do {
            std::string proc_name = to_lower(pe.szExeFile);
            if (config_.is_blocked(proc_name)) {
                HANDLE hProcess = OpenProcess(PROCESS_TERMINATE, FALSE, pe.th32ProcessID);
                if (hProcess != NULL) {
                    if (TerminateProcess(hProcess, 1)) {
                        killed.push_back(proc_name);
                        show_popup_notification(proc_name);
                    }
                    CloseHandle(hProcess);
                }
            }
        } while (Process32Next(snapshot, &pe));
    }

    CloseHandle(snapshot);
    return killed;
}
