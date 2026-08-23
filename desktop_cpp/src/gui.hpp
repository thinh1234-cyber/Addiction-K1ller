#ifndef GUI_HPP
#define GUI_HPP

#include <windows.h>
#include <shellapi.h>
#include <commctrl.h>
#include <string>
#include <vector>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"

#define WM_TRAYICON (WM_USER + 1)
#define ID_TRAY_RESTORE 1001
#define ID_TRAY_EXIT    1002

#define ID_BTN_TAB0     1999
#define ID_BTN_TAB1     2000
#define ID_BTN_ADD      2001
#define ID_BTN_BROWSE   2002
#define ID_BTN_REMOVE   2003
#define ID_EDIT_INPUT   2004
#define ID_LIST_APPS    2005
#define ID_LIST_STATS   2006

class MainWindow {
public:
    MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker);
    ~MainWindow();

    bool init(HINSTANCE hInstance, int nCmdShow);
    int run();

    void show_toast(const std::wstring& title, const std::wstring& message);

    static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam);

private:
    ConfigManager& config_;
    ProcessKiller& killer_;
    DeviceTracker& tracker_;

    HWND hwnd_;
    HWND btn_tab0_;
    HWND btn_tab1_;
    HWND edit_input_;
    HWND list_apps_;
    HWND list_stats_;
    HWND btn_add_;
    HWND btn_browse_;
    HWND btn_remove_;
    HWND lbl_input_desc_;
    HWND lbl_stats_desc_;

    NOTIFYICONDATAW nid_;
    HFONT hFontMain_;
    HFONT hFontTitle_;
    HFONT hFontBadge_;

    HBRUSH hBgBrush_;
    HBRUSH hCardBrush_;
    HBRUSH hEditBrush_;

    int current_tab_; // 0: App Blocker, 1: Device Stats

    void setup_controls(HWND hwnd);
    void setup_tray_icon(HWND hwnd);
    void update_layout_visibility();
    void refresh_app_list();
    void refresh_stats();
    void add_app();
    void remove_app();
    void browse_exe();
    void on_timer();

    void draw_custom_button(LPDRAWITEMSTRUCT lpDraw);
    void draw_custom_list_item(LPDRAWITEMSTRUCT lpDraw);
};

#endif // GUI_HPP
