#ifndef GUI_HPP
#define GUI_HPP

#include <windows.h>
#include <shellapi.h>
#include <gdiplus.h>
#include "WebView2.h"
#include <string>
#include <vector>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"

#define WM_TRAYICON (WM_USER + 1)
#define ID_TRAY_RESTORE 1001
#define ID_TRAY_EXIT    1002

class MainWindow {
public:
    MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker);
    ~MainWindow();

    bool init(HINSTANCE hInstance, int nCmdShow);
    int run();

    void show_toast(const std::wstring& title, const std::wstring& message);
    void send_to_js(const std::wstring& json_str);

    static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam);

private:
    ConfigManager& config_;
    ProcessKiller& killer_;
    DeviceTracker& tracker_;

    HWND hwnd_;
    ULONG_PTR gdiplusToken_;
    HICON hTrayIcon_;
    NOTIFYICONDATAW nid_;

    ICoreWebView2Controller* webviewController_;
    ICoreWebView2* webview_;

    void setup_webview();
    void setup_tray_icon(HWND hwnd);
    void handle_web_message(const std::wstring& json);
    void send_init_data();
    void send_stats_data();
    void send_blocked_apps_data();

    void browse_exe();
    void on_timer();
};

#endif // GUI_HPP
