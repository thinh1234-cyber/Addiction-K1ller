#include "gui.hpp"
#include <commdlg.h>
#include <algorithm>
#include <sstream>
#include <iostream>

using namespace Gdiplus;

static MainWindow* g_app_window = nullptr;

MainWindow::MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker)
    : config_(config), killer_(killer), tracker_(tracker), hwnd_(NULL),
      gdiplusToken_(0), hTrayIcon_(NULL), current_tab_(0) {
    g_app_window = this;
    ZeroMemory(&nid_, sizeof(NOTIFYICONDATAW));

    // Initialize GDI+ for crisp PNG icon loading
    GdiplusStartupInput gdiplusStartupInput;
    GdiplusStartup(&gdiplusToken_, &gdiplusStartupInput, NULL);

    update_theme_colors();
}

MainWindow::~MainWindow() {
    Shell_NotifyIconW(NIM_DELETE, &nid_);
    if (hTrayIcon_) DestroyIcon(hTrayIcon_);
    if (gdiplusToken_) GdiplusShutdown(gdiplusToken_);

    if (hFontMain_) DeleteObject(hFontMain_);
    if (hFontTitle_) DeleteObject(hFontTitle_);
    if (hFontBadge_) DeleteObject(hFontBadge_);
    if (hFontMetric_) DeleteObject(hFontMetric_);
    if (hFontSub_) DeleteObject(hFontSub_);

    if (hBgBrush_) DeleteObject(hBgBrush_);
    if (hCardBrush_) DeleteObject(hCardBrush_);
    if (hEditBrush_) DeleteObject(hEditBrush_);
}

void MainWindow::update_theme_colors() {
    int t = config_.get_theme();
    if (t == 1) { // Cappuccino Coffee
        theme_colors_ = { RGB(28, 25, 23), RGB(41, 37, 36), RGB(245, 158, 11), RGB(254, 243, 199), RGB(168, 162, 158), RGB(239, 68, 68) };
    } else if (t == 2) { // Sakura Pink
        theme_colors_ = { RGB(24, 24, 27), RGB(39, 39, 42), RGB(236, 72, 153), RGB(253, 242, 248), RGB(161, 161, 170), RGB(244, 63, 94) };
    } else if (t == 3) { // Cyberpunk Neon
        theme_colors_ = { RGB(9, 9, 11), RGB(24, 24, 27), RGB(250, 204, 21), RGB(254, 240, 138), RGB(161, 161, 170), RGB(244, 63, 94) };
    } else { // Dark Slate (Default)
        theme_colors_ = { RGB(15, 23, 42), RGB(30, 41, 59), RGB(56, 189, 248), RGB(248, 250, 252), RGB(148, 163, 184), RGB(244, 63, 94) };
    }

    if (hBgBrush_) DeleteObject(hBgBrush_);
    if (hCardBrush_) DeleteObject(hCardBrush_);
    if (hEditBrush_) DeleteObject(hEditBrush_);

    hBgBrush_ = CreateSolidBrush(theme_colors_.bg);
    hCardBrush_ = CreateSolidBrush(theme_colors_.card);
    hEditBrush_ = CreateSolidBrush(theme_colors_.card);
}

bool MainWindow::init(HINSTANCE hInstance, int nCmdShow) {
    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(WNDCLASSEXW);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = MainWindow::WndProc;
    wc.hInstance = hInstance;
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = hBgBrush_;
    wc.lpszClassName = L"AddictionK1llerWindow";

    if (!RegisterClassExW(&wc)) return false;

    hwnd_ = CreateWindowExW(
        0, L"AddictionK1llerWindow", L"Addiction K1ller - Desktop Dashboard",
        WS_OVERLAPPEDWINDOW & ~WS_MAXIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 760, 560,
        NULL, NULL, hInstance, NULL
    );

    if (!hwnd_) return false;

    setup_controls(hwnd_);
    setup_tray_icon(hwnd_);
    load_settings_to_ui();
    update_language_texts();
    refresh_app_list();
    refresh_stats();

    // 1-second timer for process scanning & time tracking
    SetTimer(hwnd_, 1, 1000, NULL);

    ShowWindow(hwnd_, nCmdShow);
    UpdateWindow(hwnd_);
    return true;
}

void MainWindow::setup_controls(HWND hwnd) {
    // Fonts with CLEARTYPE_QUALITY for 100% crisp anti-aliasing
    hFontMain_ = CreateFontW(15, 0, 0, 0, FW_MEDIUM, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                             OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                             DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontTitle_ = CreateFontW(20, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontBadge_ = CreateFontW(12, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontMetric_ = CreateFontW(18, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                               OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                               DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontSub_ = CreateFontW(13, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                            OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                            DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    // Header Title
    lbl_header_title_ = CreateWindowExW(0, L"STATIC", L"🛡️ Addiction K1ller Desktop",
                                  WS_CHILD | WS_VISIBLE, 18, 14, 380, 28, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_header_title_, WM_SETFONT, (WPARAM)hFontTitle_, TRUE);

    HWND hVerPill = CreateWindowExW(0, L"STATIC", L"V2.1.0",
                                   WS_CHILD | WS_VISIBLE, 400, 18, 60, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(hVerPill, WM_SETFONT, (WPARAM)hFontBadge_, TRUE);

    lbl_status_pill_ = CreateWindowExW(0, L"STATIC", L"🟢 Protection: ACTIVE",
                                       WS_CHILD | WS_VISIBLE | SS_RIGHT, 480, 18, 240, 22, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_status_pill_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // --- LEFT SIDEBAR NAVIGATION BUTTONS ---
    btn_tab0_ = CreateWindowExW(0, L"BUTTON", L"📊  Thống Kê",
                                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                18, 55, 175, 42, hwnd, (HMENU)ID_BTN_TAB0, NULL, NULL);

    btn_tab1_ = CreateWindowExW(0, L"BUTTON", L"🚫  Chặn App",
                                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                18, 105, 175, 42, hwnd, (HMENU)ID_BTN_TAB1, NULL, NULL);

    btn_tab2_ = CreateWindowExW(0, L"BUTTON", L"⚙️  Cài Đặt",
                                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                18, 155, 175, 42, hwnd, (HMENU)ID_BTN_TAB2, NULL, NULL);

    // --- TAB 0 CONTROLS (Stats Dashboard) ---
    lbl_stats_desc_ = CreateWindowExW(0, L"STATIC", L"📊 Phân Tích Thời Gian Hoạt Động Thiết Bị:",
                                      WS_CHILD | WS_VISIBLE, 210, 55, 510, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_stats_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // 3 Metric Cards Titles & Values
    lbl_metric1_title_ = CreateWindowExW(0, L"STATIC", L"⏱️ Tổng Time Device", WS_CHILD, 210, 82, 160, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric1_title_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);
    lbl_metric1_val_ = CreateWindowExW(0, L"STATIC", L"0s", WS_CHILD, 210, 100, 160, 24, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric1_val_, WM_SETFONT, (WPARAM)hFontMetric_, TRUE);

    lbl_metric2_title_ = CreateWindowExW(0, L"STATIC", L"💻 App Đã Theo Dõi", WS_CHILD, 380, 82, 160, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric2_title_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);
    lbl_metric2_val_ = CreateWindowExW(0, L"STATIC", L"0 apps", WS_CHILD, 380, 100, 160, 24, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric2_val_, WM_SETFONT, (WPARAM)hFontMetric_, TRUE);

    lbl_metric3_title_ = CreateWindowExW(0, L"STATIC", L"🏆 Top Active App", WS_CHILD, 550, 82, 170, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric3_title_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);
    lbl_metric3_val_ = CreateWindowExW(0, L"STATIC", L"--", WS_CHILD, 550, 100, 170, 24, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_metric3_val_, WM_SETFONT, (WPARAM)hFontMetric_, TRUE);

    list_stats_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"LISTBOX", L"",
                                  WS_CHILD | WS_VSCROLL | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                  210, 135, 510, 360, hwnd, (HMENU)ID_LIST_STATS, NULL, NULL);
    SendMessageW(list_stats_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // --- TAB 1 CONTROLS (App Blocker) ---
    lbl_input_desc_ = CreateWindowExW(0, L"STATIC", L"Thêm file phần mềm (.exe) muốn Tự động đóng & Phát cảnh báo:",
                                      WS_CHILD, 210, 55, 510, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_input_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    edit_input_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"",
                                  WS_CHILD | ES_AUTOHSCROLL,
                                  210, 80, 240, 32, hwnd, (HMENU)ID_EDIT_INPUT, NULL, NULL);
    SendMessageW(edit_input_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_browse_ = CreateWindowExW(0, L"BUTTON", L"📁 Browse",
                                 WS_CHILD | BS_OWNERDRAW,
                                 458, 80, 115, 32, hwnd, (HMENU)ID_BTN_BROWSE, NULL, NULL);

    btn_add_ = CreateWindowExW(0, L"BUTTON", L"➕ Thêm Chặn",
                               WS_CHILD | BS_OWNERDRAW,
                               580, 80, 140, 32, hwnd, (HMENU)ID_BTN_ADD, NULL, NULL);

    list_apps_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"LISTBOX", L"",
                                 WS_CHILD | WS_VSCROLL | LBS_NOTIFY | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                 210, 122, 510, 320, hwnd, (HMENU)ID_LIST_APPS, NULL, NULL);
    SendMessageW(list_apps_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_remove_ = CreateWindowExW(0, L"BUTTON", L"❌ Bỏ Chặn App Đã Chọn",
                                  WS_CHILD | BS_OWNERDRAW,
                                  210, 452, 220, 36, hwnd, (HMENU)ID_BTN_REMOVE, NULL, NULL);

    // --- TAB 2 CONTROLS (Desktop Settings) ---
    lbl_cfg_header_ = CreateWindowExW(0, L"STATIC", L"⚙️ Cài Đặt Ứng Dụng Desktop (Tùy Chỉnh Hệ Thống):",
                                      WS_CHILD, 210, 55, 510, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_cfg_header_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // Theme Selector
    lbl_theme_label_ = CreateWindowExW(0, L"STATIC", L"🎨 Theme Giao Diện:", WS_CHILD, 210, 82, 130, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_theme_label_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    cmb_theme_ = CreateWindowExW(0, L"COMBOBOX", L"", WS_CHILD | CBS_DROPDOWNLIST | WS_VSCROLL,
                                 345, 78, 170, 120, hwnd, (HMENU)ID_CMB_THEME, NULL, NULL);
    SendMessageW(cmb_theme_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    SendMessageW(cmb_theme_, CB_ADDSTRING, 0, (LPARAM)L"Dark Slate");
    SendMessageW(cmb_theme_, CB_ADDSTRING, 0, (LPARAM)L"Cappuccino Coffee");
    SendMessageW(cmb_theme_, CB_ADDSTRING, 0, (LPARAM)L"Sakura Pink");
    SendMessageW(cmb_theme_, CB_ADDSTRING, 0, (LPARAM)L"Cyberpunk Neon");

    // Language Selector
    lbl_lang_label_ = CreateWindowExW(0, L"STATIC", L"🌐 Ngôn Ngữ:", WS_CHILD, 530, 82, 80, 20, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_lang_label_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    cmb_lang_ = CreateWindowExW(0, L"COMBOBOX", L"", WS_CHILD | CBS_DROPDOWNLIST | WS_VSCROLL,
                                610, 78, 110, 100, hwnd, (HMENU)ID_CMB_LANG, NULL, NULL);
    SendMessageW(cmb_lang_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    SendMessageW(cmb_lang_, CB_ADDSTRING, 0, (LPARAM)L"🇻🇳 Tiếng Việt");
    SendMessageW(cmb_lang_, CB_ADDSTRING, 0, (LPARAM)L"🇬🇧 English");

    // Checkboxes
    chk_autostart_ = CreateWindowExW(0, L"BUTTON", L"Khởi động cùng Windows (Auto-start on Windows boot)",
                                     WS_CHILD | BS_AUTOCHECKBOX, 210, 125, 510, 22, hwnd, (HMENU)ID_CHK_AUTOSTART, NULL, NULL);
    SendMessageW(chk_autostart_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    lbl_autostart_desc_ = CreateWindowExW(0, L"STATIC", L"Tự chạy ngầm ứng dụng khi máy tính khởi động để bảo vệ liên tục.", WS_CHILD, 230, 148, 490, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_autostart_desc_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    chk_toast_ = CreateWindowExW(0, L"BUTTON", L"Hiển thị Thông Báo Khay Hệ Thống (Tray Toast Alerts)",
                                 WS_CHILD | BS_AUTOCHECKBOX, 210, 180, 510, 22, hwnd, (HMENU)ID_CHK_TOAST, NULL, NULL);
    SendMessageW(chk_toast_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    lbl_toast_desc_ = CreateWindowExW(0, L"STATIC", L"Hiện thông báo balloon ngầm khi một phần mềm bị tự động đóng.", WS_CHILD, 230, 203, 490, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_toast_desc_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    chk_strict_ = CreateWindowExW(0, L"BUTTON", L"Chế Độ Tập Trung Cao Độ (Strict Protection Mode)",
                                  WS_CHILD | BS_AUTOCHECKBOX, 210, 235, 510, 22, hwnd, (HMENU)ID_CHK_STRICT, NULL, NULL);
    SendMessageW(chk_strict_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    lbl_strict_desc_ = CreateWindowExW(0, L"STATIC", L"Khóa việc tự gỡ phần mềm khỏi danh sách chặn để chống tự phá rào.", WS_CHILD, 230, 258, 490, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_strict_desc_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    chk_antidouble_ = CreateWindowExW(0, L"BUTTON", L"Nhóm Trình Duyệt Chống X2 Time (Anti-Double-Counting)",
                                      WS_CHILD | BS_AUTOCHECKBOX, 210, 290, 510, 22, hwnd, (HMENU)ID_CHK_ANTIDOUBLE, NULL, NULL);
    SendMessageW(chk_antidouble_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);
    lbl_antidouble_desc_ = CreateWindowExW(0, L"STATIC", L"Tự động nhóm Chrome, Edge, Brave để tránh nhân đôi thời gian lướt web.", WS_CHILD, 230, 313, 490, 18, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_antidouble_desc_, WM_SETFONT, (WPARAM)hFontSub_, TRUE);

    update_layout_visibility();
}

void MainWindow::setup_tray_icon(HWND hwnd) {
    nid_.cbSize = sizeof(NOTIFYICONDATAW);
    nid_.hWnd = hwnd;
    nid_.uID = 1;
    nid_.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_INFO;
    nid_.uCallbackMessage = WM_TRAYICON;

    // Load icons/icon16.png using GDI+
    Bitmap bitmap(L"icons\\icon16.png");
    if (bitmap.GetLastStatus() == Ok) {
        bitmap.GetHICON(&hTrayIcon_);
    }

    if (hTrayIcon_) {
        nid_.hIcon = hTrayIcon_;
    } else {
        nid_.hIcon = LoadIcon(NULL, IDI_SHIELD);
    }

    nid_.dwInfoFlags = NIIF_INFO;
    lstrcpyW(nid_.szTip, L"Addiction K1ller Desktop");
    Shell_NotifyIconW(NIM_ADD, &nid_);
}

void MainWindow::show_toast(const std::wstring& title, const std::wstring& message) {
    if (!config_.get_toast_alerts()) return;
    lstrcpyW(nid_.szInfoTitle, title.c_str());
    lstrcpyW(nid_.szInfo, message.c_str());
    nid_.dwInfoFlags = NIIF_INFO;
    Shell_NotifyIconW(NIM_MODIFY, &nid_);
}

void MainWindow::update_language_texts() {
    bool is_en = (config_.get_lang() == 1);

    if (is_en) {
        SetWindowTextW(btn_tab0_, L"📊  Analytics");
        SetWindowTextW(btn_tab1_, L"🚫  Blocklist");
        SetWindowTextW(btn_tab2_, L"⚙️  Settings");

        SetWindowTextW(lbl_stats_desc_, L"📊 Device Time Usage Analytics:");
        SetWindowTextW(lbl_metric1_title_, L"⏱️ Total Device Time");
        SetWindowTextW(lbl_metric2_title_, L"💻 Monitored Apps");
        SetWindowTextW(lbl_metric3_title_, L"🏆 Top Active App");

        SetWindowTextW(lbl_input_desc_, L"Add executable file (.exe) to Auto-Kill & Alert:");
        SetWindowTextW(btn_browse_, L"📁 Browse");
        SetWindowTextW(btn_add_, L"➕ Add Block");
        SetWindowTextW(btn_remove_, L"❌ Remove Selected App");

        SetWindowTextW(lbl_cfg_header_, L"⚙️ Desktop Application System Settings:");
        SetWindowTextW(lbl_theme_label_, L"🎨 UI Theme:");
        SetWindowTextW(lbl_lang_label_, L"🌐 Language:");

        SetWindowTextW(chk_autostart_, L"Auto-start on Windows boot");
        SetWindowTextW(lbl_autostart_desc_, L"Launch in background at Windows boot for continuous protection.");

        SetWindowTextW(chk_toast_, L"Show System Tray Toast Alerts");
        SetWindowTextW(lbl_toast_desc_, L"Display balloon notification when a blocked app is auto-killed.");

        SetWindowTextW(chk_strict_, L"Strict Protection Mode");
        SetWindowTextW(lbl_strict_desc_, L"Lock removal of blocked apps to prevent self-sabotage.");

        SetWindowTextW(chk_antidouble_, L"Anti-Double-Counting Browser Grouping");
        SetWindowTextW(lbl_antidouble_desc_, L"Group Chrome, Edge, Brave to avoid double-counting web browsing time.");
    } else {
        SetWindowTextW(btn_tab0_, L"📊  Thống Kê");
        SetWindowTextW(btn_tab1_, L"🚫  Chặn App");
        SetWindowTextW(btn_tab2_, L"⚙️  Cài Đặt");

        SetWindowTextW(lbl_stats_desc_, L"📊 Phân Tích Thời Gian Hoạt Động Thiết Bị:");
        SetWindowTextW(lbl_metric1_title_, L"⏱️ Tổng Time Device");
        SetWindowTextW(lbl_metric2_title_, L"💻 App Đã Theo Dõi");
        SetWindowTextW(lbl_metric3_title_, L"🏆 Top Active App");

        SetWindowTextW(lbl_input_desc_, L"Thêm file phần mềm (.exe) muốn Tự động đóng & Phát cảnh báo:");
        SetWindowTextW(btn_browse_, L"📁 Browse");
        SetWindowTextW(btn_add_, L"➕ Thêm Chặn");
        SetWindowTextW(btn_remove_, L"❌ Bỏ Chặn App Đã Chọn");

        SetWindowTextW(lbl_cfg_header_, L"⚙️ Cài Đặt Ứng Dụng Desktop (Tùy Chỉnh Hệ Thống):");
        SetWindowTextW(lbl_theme_label_, L"🎨 Theme Giao Diện:");
        SetWindowTextW(lbl_lang_label_, L"🌐 Ngôn Ngữ:");

        SetWindowTextW(chk_autostart_, L"Khởi động cùng Windows (Auto-start on Windows boot)");
        SetWindowTextW(lbl_autostart_desc_, L"Tự chạy ngầm ứng dụng khi máy tính khởi động để bảo vệ liên tục.");

        SetWindowTextW(chk_toast_, L"Hiển thị Thông Báo Khay Hệ Thống (Tray Toast Alerts)");
        SetWindowTextW(lbl_toast_desc_, L"Hiện thông báo balloon ngầm khi một phần mềm bị tự động đóng.");

        SetWindowTextW(chk_strict_, L"Chế Độ Tập Trung Cao Độ (Strict Protection Mode)");
        SetWindowTextW(lbl_strict_desc_, L"Khóa việc tự gỡ phần mềm khỏi danh sách chặn để chống tự phá rào.");

        SetWindowTextW(chk_antidouble_, L"Nhóm Trình Duyệt Chống X2 Time (Anti-Double-Counting)");
        SetWindowTextW(lbl_antidouble_desc_, L"Tự động nhóm Chrome, Edge, Brave để tránh nhân đôi thời gian lướt web.");
    }
}

void MainWindow::load_settings_to_ui() {
    SendMessageW(chk_autostart_, BM_SETCHECK, config_.get_autostart() ? BST_CHECKED : BST_UNCHECKED, 0);
    SendMessageW(chk_toast_, BM_SETCHECK, config_.get_toast_alerts() ? BST_CHECKED : BST_UNCHECKED, 0);
    SendMessageW(chk_strict_, BM_SETCHECK, config_.get_strict_mode() ? BST_CHECKED : BST_UNCHECKED, 0);
    SendMessageW(chk_antidouble_, BM_SETCHECK, config_.get_anti_double_counting() ? BST_CHECKED : BST_UNCHECKED, 0);

    SendMessageW(cmb_theme_, CB_SETCURSEL, config_.get_theme(), 0);
    SendMessageW(cmb_lang_, CB_SETCURSEL, config_.get_lang(), 0);
}

void MainWindow::save_settings_from_ui() {
    bool auto_start = (SendMessageW(chk_autostart_, BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool toast = (SendMessageW(chk_toast_, BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool strict = (SendMessageW(chk_strict_, BM_GETCHECK, 0, 0) == BST_CHECKED);
    bool antidouble = (SendMessageW(chk_antidouble_, BM_GETCHECK, 0, 0) == BST_CHECKED);

    int theme = SendMessageW(cmb_theme_, CB_GETCURSEL, 0, 0);
    int lang = SendMessageW(cmb_lang_, CB_GETCURSEL, 0, 0);

    config_.set_autostart(auto_start);
    config_.set_toast_alerts(toast);
    config_.set_strict_mode(strict);
    config_.set_anti_double_counting(antidouble);

    if (theme != config_.get_theme()) {
        config_.set_theme(theme);
        update_theme_colors();
        InvalidateRect(hwnd_, NULL, TRUE);
    }

    if (lang != config_.get_lang()) {
        config_.set_lang(lang);
        update_language_texts();
        refresh_app_list();
        refresh_stats();
    }
}

void MainWindow::update_layout_visibility() {
    BOOL is_tab0 = (current_tab_ == 0);
    BOOL is_tab1 = (current_tab_ == 1);
    BOOL is_tab2 = (current_tab_ == 2);

    // Tab 0 (Stats)
    ShowWindow(lbl_stats_desc_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric1_title_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric1_val_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric2_title_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric2_val_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric3_title_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_metric3_val_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(list_stats_, is_tab0 ? SW_SHOW : SW_HIDE);

    // Tab 1 (App Blocker)
    ShowWindow(lbl_input_desc_, is_tab1 ? SW_SHOW : SW_HIDE);
    ShowWindow(edit_input_, is_tab1 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_browse_, is_tab1 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_add_, is_tab1 ? SW_SHOW : SW_HIDE);
    ShowWindow(list_apps_, is_tab1 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_remove_, is_tab1 ? SW_SHOW : SW_HIDE);

    // Tab 2 (Settings)
    ShowWindow(lbl_cfg_header_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_theme_label_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(cmb_theme_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_lang_label_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(cmb_lang_, is_tab2 ? SW_SHOW : SW_HIDE);

    ShowWindow(chk_autostart_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_autostart_desc_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(chk_toast_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_toast_desc_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(chk_strict_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_strict_desc_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(chk_antidouble_, is_tab2 ? SW_SHOW : SW_HIDE);
    ShowWindow(lbl_antidouble_desc_, is_tab2 ? SW_SHOW : SW_HIDE);

    InvalidateRect(hwnd_, NULL, TRUE);
}

void MainWindow::refresh_app_list() {
    SendMessageW(list_apps_, LB_RESETCONTENT, 0, 0);
    const auto& apps = config_.get_blocked_apps();
    for (const auto& app : apps) {
        std::wstring item = app + L"|🚫 AUTO-KILL";
        SendMessageW(list_apps_, LB_ADDSTRING, 0, (LPARAM)item.c_str());
    }
}

void MainWindow::refresh_stats() {
    SendMessageW(list_stats_, LB_RESETCONTENT, 0, 0);
    const auto& stats = tracker_.get_stats();

    uint64_t total_sec = 0;
    std::wstring top_app = L"--";
    uint64_t top_sec = 0;

    for (const auto& pair : stats) {
        total_sec += pair.second;
        if (pair.second > top_sec) {
            top_sec = pair.second;
            top_app = pair.first;
        }
    }

    uint64_t total_mins = total_sec / 60;
    std::wstring total_str = (total_mins > 0) ? (std::to_wstring(total_mins) + L"m " + std::to_wstring(total_sec % 60) + L"s")
                                              : (std::to_wstring(total_sec) + L"s");

    SetWindowTextW(lbl_metric1_val_, total_str.c_str());
    SetWindowTextW(lbl_metric2_val_, (std::to_wstring(stats.size()) + L" apps").c_str());
    SetWindowTextW(lbl_metric3_val_, top_app.c_str());

    bool is_en = (config_.get_lang() == 1);

    if (stats.empty()) {
        std::wstring placeholder = is_en ? L"Monitoring device app activity...|💻 MONITORING"
                                         : L"Đang ghi nhận dữ liệu sử dụng thiết bị...|💻 MONITORING";
        SendMessageW(list_stats_, LB_ADDSTRING, 0, (LPARAM)placeholder.c_str());
        return;
    }

    for (const auto& pair : stats) {
        uint64_t secs = pair.second;
        uint64_t mins = secs / 60;
        uint64_t s = secs % 60;
        std::wstring time_str = (mins > 0) ? (std::to_wstring(mins) + L"m " + std::to_wstring(s) + L"s")
                                           : (std::to_wstring(s) + L"s");
        std::wstring badge = (pair.first == L"Chrome (Web Browsing)") ? L"🌐 WEB BROWSING" : L"💻 DEVICE APP";
        std::wstring line = pair.first + L" -> " + time_str + L"|" + badge;
        SendMessageW(list_stats_, LB_ADDSTRING, 0, (LPARAM)line.c_str());
    }
}

void MainWindow::add_app() {
    wchar_t buf[256] = {0};
    GetWindowTextW(edit_input_, buf, sizeof(buf) / sizeof(wchar_t));
    std::wstring text(buf);
    if (text.empty()) return;

    if (text.length() < 4 || text.substr(text.length() - 4) != L".exe") {
        text += L".exe";
    }

    config_.add_blocked_app(text);
    SetWindowTextW(edit_input_, L"");
    refresh_app_list();
}

void MainWindow::remove_app() {
    if (config_.get_strict_mode()) {
        bool is_en = (config_.get_lang() == 1);
        std::wstring msg = is_en ? L"Strict Protection Mode is active! Cannot remove blocked apps."
                                 : L"Chế độ Tập Trung Cao Độ (Strict Protection) đang bật! Không thể tự ý gỡ ứng dụng.";
        MessageBoxW(hwnd_, msg.c_str(), L"Addiction K1ller Protection", MB_ICONWARNING | MB_OK);
        return;
    }

    int sel = SendMessageW(list_apps_, LB_GETCURSEL, 0, 0);
    if (sel == LB_ERR) return;

    wchar_t buf[256] = {0};
    SendMessageW(list_apps_, LB_GETTEXT, sel, (LPARAM)buf);
    std::wstring text(buf);
    size_t pos = text.find(L'|');
    if (pos != std::wstring::npos) {
        text = text.substr(0, pos);
    }
    config_.remove_blocked_app(text);
    refresh_app_list();
}

void MainWindow::browse_exe() {
    wchar_t file[MAX_PATH] = {0};
    OPENFILENAMEW ofn = {0};
    ofn.lStructSize = sizeof(OPENFILENAMEW);
    ofn.hwndOwner = hwnd_;
    ofn.lpstrFile = file;
    ofn.nMaxFile = sizeof(file) / sizeof(wchar_t);
    ofn.lpstrFilter = L"Executable Files (*.exe)\0*.exe\0All Files (*.*)\0*.*\0";
    ofn.nFilterIndex = 1;
    ofn.Flags = OFN_PATHMUSTEXIST | OFN_FILEMUSTEXIST;

    if (GetOpenFileNameW(&ofn)) {
        std::wstring full_path(file);
        size_t pos = full_path.find_last_of(L"\\/");
        std::wstring exe_name = (pos != std::wstring::npos) ? full_path.substr(pos + 1) : full_path;
        SetWindowTextW(edit_input_, exe_name.c_str());
    }
}

void MainWindow::on_timer() {
    std::vector<std::wstring> killed = killer_.scan_and_kill();
    bool is_en = (config_.get_lang() == 1);
    for (const auto& app : killed) {
        std::wstring title = is_en ? L"Addiction K1ller - Auto-Killed App" : L"Addiction K1ller - Đã Tự Đóng App";
        std::wstring msg = is_en ? (L"Auto-closed " + app + L" to keep your focus!") : (L"Đã tự động đóng " + app + L" để giữ sự tập trung!");
        show_toast(title, msg);
    }
    tracker_.tick(config_.get_anti_double_counting());
    if (current_tab_ == 0) {
        refresh_stats();
    }
}

void MainWindow::draw_custom_button(LPDRAWITEMSTRUCT lpDraw) {
    HDC hdc = lpDraw->hDC;
    RECT rect = lpDraw->rcItem;
    BOOL isPressed = (lpDraw->itemState & ODS_SELECTED);

    COLORREF bgColor = theme_colors_.primary;
    COLORREF textColor = theme_colors_.bg;

    if (lpDraw->CtlID == ID_BTN_TAB0) {
        BOOL isActive = (current_tab_ == 0);
        bgColor = isActive ? theme_colors_.primary : theme_colors_.card;
        textColor = isActive ? theme_colors_.bg : theme_colors_.text;
    } else if (lpDraw->CtlID == ID_BTN_TAB1) {
        BOOL isActive = (current_tab_ == 1);
        bgColor = isActive ? theme_colors_.primary : theme_colors_.card;
        textColor = isActive ? theme_colors_.bg : theme_colors_.text;
    } else if (lpDraw->CtlID == ID_BTN_TAB2) {
        BOOL isActive = (current_tab_ == 2);
        bgColor = isActive ? theme_colors_.primary : theme_colors_.card;
        textColor = isActive ? theme_colors_.bg : theme_colors_.text;
    } else if (lpDraw->CtlID == ID_BTN_BROWSE) {
        bgColor = theme_colors_.card;
        textColor = theme_colors_.text;
    } else if (lpDraw->CtlID == ID_BTN_REMOVE) {
        bgColor = theme_colors_.danger;
        textColor = RGB(255, 255, 255);
    }

    if (isPressed) {
        bgColor = RGB(2, 132, 199);
    }

    HBRUSH hBrush = CreateSolidBrush(bgColor);
    HPEN hPen = CreatePen(PS_SOLID, 1, bgColor);
    HGDIOBJ oldBrush = SelectObject(hdc, hBrush);
    HGDIOBJ oldPen = SelectObject(hdc, hPen);

    RoundRect(hdc, rect.left, rect.top, rect.right, rect.bottom, 10, 10);

    SetBkMode(hdc, TRANSPARENT);
    SetTextColor(hdc, textColor);
    SelectObject(hdc, hFontMain_);

    wchar_t caption[128] = {0};
    GetWindowTextW(lpDraw->hwndItem, caption, sizeof(caption) / sizeof(wchar_t));
    DrawTextW(hdc, caption, -1, &rect, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

    SelectObject(hdc, oldBrush);
    SelectObject(hdc, oldPen);
    DeleteObject(hBrush);
    DeleteObject(hPen);
}

void MainWindow::draw_custom_list_item(LPDRAWITEMSTRUCT lpDraw) {
    if (lpDraw->itemID == (UINT)-1) return;

    HDC hdc = lpDraw->hDC;
    RECT rect = lpDraw->rcItem;
    BOOL isSelected = (lpDraw->itemState & ODS_SELECTED);

    COLORREF cardBg = isSelected ? RGB(2, 132, 199) : theme_colors_.card;
    COLORREF textClr = theme_colors_.text;
    COLORREF badgeClr = theme_colors_.primary;

    HBRUSH hBrush = CreateSolidBrush(cardBg);
    FillRect(hdc, &rect, hBrush);
    DeleteObject(hBrush);

    wchar_t full_text[256] = {0};
    SendMessageW(lpDraw->hwndItem, LB_GETTEXT, lpDraw->itemID, (LPARAM)full_text);

    std::wstring raw(full_text);
    std::wstring name = raw;
    std::wstring badge = L"STATUS";

    size_t sep = raw.find(L'|');
    if (sep != std::wstring::npos) {
        name = raw.substr(0, sep);
        badge = raw.substr(sep + 1);
    }

    SetBkMode(hdc, TRANSPARENT);

    // Draw Main Title
    RECT textRect = rect;
    textRect.left += 14;
    textRect.right -= 160;
    SetTextColor(hdc, textClr);
    SelectObject(hdc, hFontMain_);
    DrawTextW(hdc, name.c_str(), -1, &textRect, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

    // Draw Badge Tag
    RECT badgeRect = rect;
    badgeRect.left = rect.right - 160;
    badgeRect.right -= 14;
    if (badge.find(L"AUTO-KILL") != std::wstring::npos) badgeClr = theme_colors_.danger;
    else if (badge.find(L"WEB") != std::wstring::npos) badgeClr = RGB(52, 211, 153);

    SetTextColor(hdc, badgeClr);
    SelectObject(hdc, hFontBadge_);
    DrawTextW(hdc, badge.c_str(), -1, &badgeRect, DT_RIGHT | DT_VCENTER | DT_SINGLELINE);

    // Bottom border separator
    HPEN hPen = CreatePen(PS_SOLID, 1, theme_colors_.bg);
    HGDIOBJ oldPen = SelectObject(hdc, hPen);
    MoveToEx(hdc, rect.left, rect.bottom - 1, NULL);
    LineTo(hdc, rect.right, rect.bottom - 1);
    SelectObject(hdc, oldPen);
    DeleteObject(hPen);
}

LRESULT CALLBACK MainWindow::WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (!g_app_window) return DefWindowProcW(hwnd, msg, wParam, lParam);

    switch (msg) {
        case WM_MEASUREITEM: {
            LPMEASUREITEMSTRUCT lpMeasure = (LPMEASUREITEMSTRUCT)lParam;
            if (lpMeasure->CtlID == ID_LIST_APPS || lpMeasure->CtlID == ID_LIST_STATS) {
                lpMeasure->itemHeight = 38;
            }
            return TRUE;
        }
        case WM_DRAWITEM: {
            LPDRAWITEMSTRUCT lpDraw = (LPDRAWITEMSTRUCT)lParam;
            if (lpDraw->CtlType == ODT_BUTTON) {
                g_app_window->draw_custom_button(lpDraw);
                return TRUE;
            } else if (lpDraw->CtlType == ODT_LISTBOX) {
                g_app_window->draw_custom_list_item(lpDraw);
                return TRUE;
            }
            break;
        }
        case WM_CTLCOLORSTATIC: {
            HDC hdcStatic = (HDC)wParam;
            HWND hCtl = (HWND)lParam;
            SetBkMode(hdcStatic, TRANSPARENT);

            if (hCtl == g_app_window->lbl_metric1_val_ ||
                hCtl == g_app_window->lbl_metric2_val_ ||
                hCtl == g_app_window->lbl_metric3_val_) {
                SetTextColor(hdcStatic, g_app_window->theme_colors_.primary);
            } else if (hCtl == g_app_window->lbl_autostart_desc_ ||
                       hCtl == g_app_window->lbl_toast_desc_ ||
                       hCtl == g_app_window->lbl_strict_desc_ ||
                       hCtl == g_app_window->lbl_antidouble_desc_ ||
                       hCtl == g_app_window->lbl_theme_label_ ||
                       hCtl == g_app_window->lbl_lang_label_) {
                SetTextColor(hdcStatic, g_app_window->theme_colors_.muted);
            } else {
                SetTextColor(hdcStatic, g_app_window->theme_colors_.text);
            }
            return (INT_PTR)g_app_window->hBgBrush_;
        }
        case WM_CTLCOLOREDIT: {
            HDC hdcEdit = (HDC)wParam;
            SetBkMode(hdcEdit, TRANSPARENT);
            SetTextColor(hdcEdit, g_app_window->theme_colors_.primary);
            return (INT_PTR)g_app_window->hEditBrush_;
        }
        case WM_COMMAND: {
            WORD id = LOWORD(wParam);
            WORD code = HIWORD(wParam);

            if (id == ID_BTN_TAB0) {
                g_app_window->current_tab_ = 0;
                g_app_window->update_layout_visibility();
                g_app_window->refresh_stats();
            } else if (id == ID_BTN_TAB1) {
                g_app_window->current_tab_ = 1;
                g_app_window->update_layout_visibility();
            } else if (id == ID_BTN_TAB2) {
                g_app_window->current_tab_ = 2;
                g_app_window->update_layout_visibility();
            } else if (id == ID_BTN_ADD) g_app_window->add_app();
            else if (id == ID_BTN_REMOVE) g_app_window->remove_app();
            else if (id == ID_BTN_BROWSE) g_app_window->browse_exe();
            else if (id == ID_CHK_AUTOSTART || id == ID_CHK_TOAST || id == ID_CHK_STRICT || id == ID_CHK_ANTIDOUBLE) {
                g_app_window->save_settings_from_ui();
            } else if ((id == ID_CMB_THEME || id == ID_CMB_LANG) && code == CBN_SELCHANGE) {
                g_app_window->save_settings_from_ui();
            }
            break;
        }
        case WM_TIMER:
            g_app_window->on_timer();
            break;
        case WM_TRAYICON:
            if (lParam == WM_RBUTTONUP || lParam == WM_LBUTTONDBLCLK) {
                HMENU hMenu = CreatePopupMenu();
                AppendMenuW(hMenu, MF_STRING, ID_TRAY_RESTORE, L"🖥️ Mở Bảng Điều Khiển");
                AppendMenuW(hMenu, MF_SEPARATOR, 0, NULL);
                AppendMenuW(hMenu, MF_STRING, ID_TRAY_EXIT, L"❌ Thoát App");

                POINT pt;
                GetCursorPos(&pt);
                SetForegroundWindow(hwnd);
                DWORD cmd = TrackPopupMenu(hMenu, TPM_RIGHTBUTTON | TPM_RETURNCMD, pt.x, pt.y, 0, hwnd, NULL);
                DestroyMenu(hMenu);

                if (cmd == ID_TRAY_RESTORE) {
                    ShowWindow(hwnd, SW_RESTORE);
                    SetForegroundWindow(hwnd);
                } else if (cmd == ID_TRAY_EXIT) {
                    DestroyWindow(hwnd);
                }
            }
            break;
        case WM_CLOSE:
            ShowWindow(hwnd, SW_HIDE);
            return 0;
        case WM_DESTROY:
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

int MainWindow::run() {
    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    return (int)msg.wParam;
}
