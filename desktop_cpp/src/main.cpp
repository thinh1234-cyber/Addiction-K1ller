#include <windows.h>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"
#include "gui.hpp"

typedef BOOL (WINAPI *SetProcessDpiAwarenessContextProc)(DPI_AWARENESS_CONTEXT);

void enable_high_dpi() {
    HMODULE hUser32 = GetModuleHandleW(L"user32.dll");
    if (hUser32) {
        SetProcessDpiAwarenessContextProc setDpi = (SetProcessDpiAwarenessContextProc)GetProcAddress(hUser32, "SetProcessDpiAwarenessContext");
        if (setDpi) {
            setDpi(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
            return;
        }
    }
    SetProcessDPIAware();
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPWSTR lpCmdLine, int nCmdShow) {
    enable_high_dpi();

    ConfigManager config;
    ProcessKiller killer(config);
    DeviceTracker tracker;

    MainWindow window(config, killer, tracker);
    if (!window.init(hInstance, nCmdShow)) {
        MessageBoxW(NULL, L"Không thể khởi tạo Cửa Sổ Native Addiction K1ller!", L"Lỗi", MB_ICONERROR);
        return 1;
    }

    return window.run();
}
