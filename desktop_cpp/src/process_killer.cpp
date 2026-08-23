#include "process_killer.hpp"
#include <algorithm>
#include <cwctype>

ProcessKiller::ProcessKiller(ConfigManager& config) : config_(config) {}

std::wstring ProcessKiller::to_lower(std::wstring str) const {
    std::transform(str.begin(), str.end(), str.begin(), [](wchar_t c) { return std::towlower(c); });
    return str;
}

std::vector<std::wstring> ProcessKiller::scan_and_kill() {
    std::vector<std::wstring> killed;
    const auto& blocked = config_.get_blocked_apps();
    if (blocked.empty()) return killed;

    HANDLE snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (snapshot == INVALID_HANDLE_VALUE) return killed;

    PROCESSENTRY32W pe;
    pe.dwSize = sizeof(PROCESSENTRY32W);

    if (Process32FirstW(snapshot, &pe)) {
        do {
            std::wstring proc_name = to_lower(pe.szExeFile);
            if (config_.is_blocked(proc_name)) {
                HANDLE hProcess = OpenProcess(PROCESS_TERMINATE, FALSE, pe.th32ProcessID);
                if (hProcess != NULL) {
                    if (TerminateProcess(hProcess, 1)) {
                        killed.push_back(proc_name);
                    }
                    CloseHandle(hProcess);
                }
            }
        } while (Process32NextW(snapshot, &pe));
    }

    CloseHandle(snapshot);
    return killed;
}
