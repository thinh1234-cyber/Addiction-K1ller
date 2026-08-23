#include <windows.h>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"
#include "gui.hpp"

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPWSTR lpCmdLine, int nCmdShow) {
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
