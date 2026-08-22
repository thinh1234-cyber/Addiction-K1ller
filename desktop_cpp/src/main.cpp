#include <windows.h>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"
#include "gui.hpp"

int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, LPSTR lpCmdLine, int nCmdShow) {
    ConfigManager config;
    ProcessKiller killer(config);
    DeviceTracker tracker;

    MainWindow window(config, killer, tracker);
    if (!window.init(hInstance, nCmdShow)) {
        MessageBoxA(NULL, "Failed to initialize Addiction K1ller Native Window!", "Error", MB_ICONERROR);
        return 1;
    }

    return window.run();
}
