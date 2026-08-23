#ifndef GUI_HPP
#define GUI_HPP

#include <windows.h>
#include <shellapi.h>
#include <commctrl.h>
#include <gdiplus.h>
#include <string>
#include <vector>
#include "config.hpp"
#include "process_killer.hpp"
#include "device_tracker.hpp"

#define WM_TRAYICON (WM_USER + 1)
#define ID_TRAY_RESTORE 1001
#define ID_TRAY_EXIT    1002

#define ID_BTN_TAB0         2000
#define ID_BTN_TAB1         2001
#define ID_BTN_TAB2         2002

#define ID_BTN_ADD          2003
#define ID_BTN_BROWSE       2004
#define ID_BTN_REMOVE       2005
#define ID_EDIT_INPUT       2006
#define ID_LIST_APPS        2007
#define ID_LIST_STATS       2008

#define ID_CHK_AUTOSTART    2010
#define ID_CHK_TOAST        2011
#define ID_CHK_STRICT       2012
#define ID_CHK_ANTIDOUBLE   2013

#define ID_CMB_THEME        2020
#define ID_CMB_LANG         2021

struct ThemeColors {
    COLORREF bg;
    COLORREF card;
    COLORREF primary;
    COLORREF text;
    COLORREF muted;
    COLORREF danger;
};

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
    HWND lbl_header_title_;
    HWND lbl_status_pill_;

    HWND btn_tab0_;
    HWND btn_tab1_;
    HWND btn_tab2_;

    // Tab 0 Controls (Stats)
    HWND lbl_stats_desc_;
    HWND list_stats_;
    HWND lbl_metric1_title_;
    HWND lbl_metric1_val_;
    HWND lbl_metric2_title_;
    HWND lbl_metric2_val_;
    HWND lbl_metric3_title_;
    HWND lbl_metric3_val_;

    // Tab 1 Controls (App Blocker)
    HWND lbl_input_desc_;
    HWND edit_input_;
    HWND btn_browse_;
    HWND btn_add_;
    HWND list_apps_;
    HWND btn_remove_;

    // Tab 2 Controls (Settings)
    HWND lbl_cfg_header_;
    HWND lbl_theme_label_;
    HWND cmb_theme_;
    HWND lbl_lang_label_;
    HWND cmb_lang_;

    HWND chk_autostart_;
    HWND lbl_autostart_desc_;
    HWND chk_toast_;
    HWND lbl_toast_desc_;
    HWND chk_strict_;
    HWND lbl_strict_desc_;
    HWND chk_antidouble_;
    HWND lbl_antidouble_desc_;

    NOTIFYICONDATAW nid_;
    ULONG_PTR gdiplusToken_;
    HICON hTrayIcon_;

    HFONT hFontMain_;
    HFONT hFontTitle_;
    HFONT hFontBadge_;
    HFONT hFontMetric_;
    HFONT hFontSub_;

    HBRUSH hBgBrush_;
    HBRUSH hCardBrush_;
    HBRUSH hEditBrush_;

    int current_tab_; // 0: Stats, 1: App Blocker, 2: Desktop Settings
    ThemeColors theme_colors_;

    void setup_controls(HWND hwnd);
    void setup_tray_icon(HWND hwnd);
    void update_theme_colors();
    void update_language_texts();
    void update_layout_visibility();
    void refresh_app_list();
    void refresh_stats();
    void load_settings_to_ui();
    void save_settings_from_ui();

    void add_app();
    void remove_app();
    void browse_exe();
    void on_timer();

    void draw_custom_button(LPDRAWITEMSTRUCT lpDraw);
    void draw_custom_list_item(LPDRAWITEMSTRUCT lpDraw);
};

#endif // GUI_HPP
