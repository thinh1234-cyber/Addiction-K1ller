#include <windows.h>
#include <string>

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPSTR lpCmdLine, int nCmdShow) {
    HWND hwnd = FindWindowA("AddictionK1llerWindow", NULL);
    if (hwnd) {
        ShowWindow(hwnd, SW_RESTORE);
        SetForegroundWindow(hwnd);
        return 0;
    }

    char buffer[MAX_PATH];
    GetModuleFileNameA(NULL, buffer, MAX_PATH);
    std::string exe_path = buffer;
    size_t pos = exe_path.find_last_of("\\/");
    std::string exe_dir = (pos != std::string::npos) ? exe_path.substr(0, pos) : ".";

    std::string core_path = exe_dir + "\\desktop_cpp\\bin\\AddictionK1llerCore.exe";

    DWORD attrib = GetFileAttributesA(core_path.c_str());
    if (attrib == INVALID_FILE_ATTRIBUTES) {
        core_path = exe_dir + "\\AddictionK1llerCore.exe";
    }

    STARTUPINFOA si = {0};
    PROCESS_INFORMATION pi = {0};
    si.cb = sizeof(STARTUPINFOA);

    // Note: lpApplicationName can be NULL if lpCommandLine is provided, or pass core_path directly
    BOOL success = CreateProcessA(
        NULL,
        (LPSTR)core_path.c_str(),
        NULL,
        NULL,
        FALSE,
        0,
        NULL,
        exe_dir.c_str(),
        &si,
        &pi
    );

    if (!success) {
        DWORD err = GetLastError();
        std::string err_msg = "Không thể khởi chạy AddictionK1llerCore.exe!\nPath: " + core_path + "\nError Code: " + std::to_string(err);
        MessageBoxA(NULL, err_msg.c_str(), "Addiction K1ller Launcher", MB_ICONERROR | MB_OK);
        return 1;
    }

    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return 0;
}
