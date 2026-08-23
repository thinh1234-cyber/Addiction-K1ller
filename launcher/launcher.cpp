#include <windows.h>
#include <string>

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPWSTR lpCmdLine, int nCmdShow) {
    // Check if Core Window is already running
    HWND hwnd = FindWindowW(L"AddictionK1llerWindow", NULL);
    if (hwnd) {
        ShowWindow(hwnd, SW_RESTORE);
        SetForegroundWindow(hwnd);
        return 0;
    }

    // Determine path to core engine binary
    wchar_t buffer[MAX_PATH];
    GetModuleFileNameW(NULL, buffer, MAX_PATH);
    std::wstring exe_path = buffer;
    size_t pos = exe_path.find_last_of(L"\\/");
    std::wstring exe_dir = (pos != std::wstring::npos) ? exe_path.substr(0, pos) : L".";

    std::wstring core_path = exe_dir + L"\\desktop_cpp\\bin\\AddictionK1llerCore.exe";

    DWORD attrib = GetFileAttributesW(core_path.c_str());
    if (attrib == INVALID_FILE_ATTRIBUTES) {
        core_path = exe_dir + L"\\AddictionK1llerCore.exe";
    }

    STARTUPINFOW si = {0};
    PROCESS_INFORMATION pi = {0};
    si.cb = sizeof(STARTUPINFOW);

    BOOL success = CreateProcessW(
        NULL,
        (LPWSTR)core_path.c_str(),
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
        std::wstring err_msg = L"Không thể khởi chạy AddictionK1llerCore.exe!\nPath: " + core_path + L"\nError Code: " + std::to_wstring(err);
        MessageBoxW(NULL, err_msg.c_str(), L"Addiction K1ller Launcher", MB_ICONERROR | MB_OK);
        return 1;
    }

    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return 0;
}
