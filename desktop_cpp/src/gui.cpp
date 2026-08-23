#include "gui.hpp"
#include <commdlg.h>
#include <algorithm>
#include <sstream>
#include <iostream>

static MainWindow* g_app_window = nullptr;

MainWindow::MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker)
    : config_(config), killer_(killer), tracker_(tracker), hwnd_(NULL), current_tab_(0) {
    g_app_window = this;
    ZeroMemory(&nid_, sizeof(NOTIFYICONDATAA));

    // Custom Brushes for VS Code Dark Slate Theme
    hBgBrush_ = CreateSolidBrush(RGB(15, 23, 42));     // #0f172a
    hCardBrush_ = CreateSolidBrush(RGB(30, 41, 59));   // #1e293b
    hEditBrush_ = CreateSolidBrush(RGB(30, 41, 59));   // #1e293b
}

MainWindow::~MainWindow() {
    Shell_NotifyIconA(NIM_DELETE, &nid_);
    if (hFontMain_) DeleteObject(hFontMain_);
    if (hFontTitle_) DeleteObject(hFontTitle_);
    if (hFontBadge_) DeleteObject(hFontBadge_);
    if (hBgBrush_) DeleteObject(hBgBrush_);
    if (hCardBrush_) DeleteObject(hCardBrush_);
    if (hEditBrush_) DeleteObject(hEditBrush_);
}

bool MainWindow::init(HINSTANCE hInstance, int nCmdShow) {
    INITCOMMONCONTROLSEX icex;
    icex.dwSize = sizeof(INITCOMMONCONTROLSEX);
    icex.dwICC = ICC_TAB_CLASSES;
    InitCommonControlsEx(&icex);

    WNDCLASSEXA wc = {0};
    wc.cbSize = sizeof(WNDCLASSEXA);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = MainWindow::WndProc;
    wc.hInstance = hInstance;
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = hBgBrush_;
    wc.lpszClassName = "AddictionK1llerWindow";

    if (!RegisterClassExA(&wc)) return false;

    hwnd_ = CreateWindowExA(
        0, "AddictionK1llerWindow", "Addiction K1ller - Modern Desktop Dashboard",
        WS_OVERLAPPEDWINDOW & ~WS_MAXIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 720, 540,
        NULL, NULL, hInstance, NULL
    );

    if (!hwnd_) return false;

    setup_controls(hwnd_);
    setup_tray_icon(hwnd_);
    refresh_app_list();
    refresh_stats();

    // 1-second timer for process scanning & time tracking
    SetTimer(hwnd_, 1, 1000, NULL);

    ShowWindow(hwnd_, nCmdShow);
    UpdateWindow(hwnd_);
    return true;
}

void MainWindow::setup_controls(HWND hwnd) {
    hFontMain_ = CreateFontA(15, 0, 0, 0, FW_MEDIUM, FALSE, FALSE, FALSE, ANSI_CHARSET,
                             OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                             DEFAULT_PITCH | FF_DONTCARE, "Segoe UI");

    hFontTitle_ = CreateFontA(20, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, ANSI_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, "Segoe UI");

    hFontBadge_ = CreateFontA(12, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, ANSI_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, "Segoe UI");

    // Title Banner
    HWND hTitle = CreateWindowExA(0, "STATIC", "🛡️ Addiction K1ller Desktop (Native C++)",
                                  WS_CHILD | WS_VISIBLE, 20, 15, 450, 28, hwnd, NULL, NULL, NULL);
    SendMessage(hTitle, WM_SETFONT, (WPARAM)hFontTitle_, TRUE);

    HWND hStatusPill = CreateWindowExA(0, "STATIC", "🟢 Protection: ACTIVE",
                                       WS_CHILD | WS_VISIBLE | SS_RIGHT, 480, 18, 210, 22, hwnd, NULL, NULL, NULL);
    SendMessage(hStatusPill, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // Tab Navigation
    tab_nav_ = CreateWindowExA(0, WC_TABCONTROLA, "",
                              WS_CHILD | WS_VISIBLE | WS_CLIPSIBLINGS,
                              20, 50, 670, 430, hwnd, (HMENU)ID_TAB_NAV, NULL, NULL);
    SendMessage(tab_nav_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    TCITEMA tie;
    tie.mask = TCIF_TEXT;
    tie.pszText = (LPSTR)"🚫 Quản Lý App Chặn";
    TabCtrl_InsertItem(tab_nav_, 0, &tie);
    tie.pszText = (LPSTR)"📊 Thống Kê Sử Dụng Thiết Bị";
    TabCtrl_InsertItem(tab_nav_, 1, &tie);

    // --- Tab 1 Controls (App Blocker) ---
    lbl_input_desc_ = CreateWindowExA(0, "STATIC", "Nhập tên file phần mềm (.exe) bạn muốn Tự động đóng & Phát cảnh báo:",
                                     WS_CHILD | WS_VISIBLE, 35, 90, 640, 20, hwnd, NULL, NULL, NULL);
    SendMessage(lbl_input_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    edit_input_ = CreateWindowExA(WS_EX_CLIENTEDGE, "EDIT", "",
                                  WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                                  35, 115, 360, 32, hwnd, (HMENU)ID_EDIT_INPUT, NULL, NULL);
    SendMessage(edit_input_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_browse_ = CreateWindowExA(0, "BUTTON", "📁 Browse .EXE",
                                 WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                 405, 115, 125, 32, hwnd, (HMENU)ID_BTN_BROWSE, NULL, NULL);

    btn_add_ = CreateWindowExA(0, "BUTTON", "➕ Thêm Chặn",
                               WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                               540, 115, 135, 32, hwnd, (HMENU)ID_BTN_ADD, NULL, NULL);

    list_apps_ = CreateWindowExA(WS_EX_CLIENTEDGE, "LISTBOX", "",
                                 WS_CHILD | WS_VISIBLE | WS_VSCROLL | LBS_NOTIFY | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                 35, 160, 640, 250, hwnd, (HMENU)ID_LIST_APPS, NULL, NULL);
    SendMessage(list_apps_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_remove_ = CreateWindowExA(0, "BUTTON", "❌ Bỏ Chặn App Đã Chọn",
                                  WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                  35, 420, 220, 34, hwnd, (HMENU)ID_BTN_REMOVE, NULL, NULL);

    // --- Tab 2 Controls (Device Stats) ---
    lbl_stats_desc_ = CreateWindowExA(0, "STATIC", "Thời gian sử dụng thiết bị (Chrome được nhóm riêng chống x2 time):",
                                      WS_CHILD, 35, 90, 640, 20, hwnd, NULL, NULL, NULL);
    SendMessage(lbl_stats_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    list_stats_ = CreateWindowExA(WS_EX_CLIENTEDGE, "LISTBOX", "",
                                  WS_CHILD | WS_VSCROLL | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                  35, 120, 640, 330, hwnd, (HMENU)ID_LIST_STATS, NULL, NULL);
    SendMessage(list_stats_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    update_layout_visibility();
}

void MainWindow::setup_tray_icon(HWND hwnd) {
    nid_.cbSize = sizeof(NOTIFYICONDATAA);
    nid_.hWnd = hwnd;
    nid_.uID = 1;
    nid_.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_INFO;
    nid_.uCallbackMessage = WM_TRAYICON;
    nid_.hIcon = LoadIcon(NULL, IDI_SHIELD);
    nid_.dwInfoFlags = NIIF_INFO;
    lstrcpyA(nid_.szTip, "Addiction K1ller Desktop");
    Shell_NotifyIconA(NIM_ADD, &nid_);
}

void MainWindow::show_toast(const std::string& title, const std::string& message) {
    lstrcpyA(nid_.szInfoTitle, title.c_str());
    lstrcpyA(nid_.szInfo, message.c_str());
    nid_.dwInfoFlags = NIIF_INFO;
    Shell_NotifyIconA(NIM_MODIFY, &nid_);
}

void MainWindow::update_layout_visibility() {
    BOOL is_tab0 = (current_tab_ == 0);
    ShowWindow(lbl_input_desc_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(edit_input_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_browse_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_add_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(list_apps_, is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(btn_remove_, is_tab0 ? SW_SHOW : SW_HIDE);

    ShowWindow(lbl_stats_desc_, !is_tab0 ? SW_SHOW : SW_HIDE);
    ShowWindow(list_stats_, !is_tab0 ? SW_SHOW : SW_HIDE);
}

void MainWindow::refresh_app_list() {
    SendMessage(list_apps_, LB_RESETCONTENT, 0, 0);
    const auto& apps = config_.get_blocked_apps();
    for (const auto& app : apps) {
        std::string item = app + "|🚫 AUTO-KILL";
        SendMessageA(list_apps_, LB_ADDSTRING, 0, (LPARAM)item.c_str());
    }
}

void MainWindow::refresh_stats() {
    SendMessage(list_stats_, LB_RESETCONTENT, 0, 0);
    const auto& stats = tracker_.get_stats();
    if (stats.empty()) {
        SendMessageA(list_stats_, LB_ADDSTRING, 0, (LPARAM)"Đang ghi nhận dữ liệu sử dụng thiết bị...|💻 MONITORING");
        return;
    }

    for (const auto& pair : stats) {
        uint64_t secs = pair.second;
        uint64_t mins = secs / 60;
        uint64_t s = secs % 60;
        std::string time_str = (mins > 0) ? (std::to_string(mins) + "m " + std::to_string(s) + "s")
                                          : (std::to_string(s) + "s");
        std::string badge = (pair.first == "Chrome (Web Browsing)") ? "🌐 WEB BROWSING" : "💻 DEVICE APP";
        std::string line = pair.first + " -> " + time_str + "|" + badge;
        SendMessageA(list_stats_, LB_ADDSTRING, 0, (LPARAM)line.c_str());
    }
}

void MainWindow::add_app() {
    char buf[256] = {0};
    GetWindowTextA(edit_input_, buf, sizeof(buf));
    std::string text(buf);
    if (text.empty()) return;

    if (text.length() < 4 || text.substr(text.length() - 4) != ".exe") {
        text += ".exe";
    }

    config_.add_blocked_app(text);
    SetWindowTextA(edit_input_, "");
    refresh_app_list();
}

void MainWindow::remove_app() {
    int sel = SendMessage(list_apps_, LB_GETCURSEL, 0, 0);
    if (sel == LB_ERR) return;

    char buf[256] = {0};
    SendMessageA(list_apps_, LB_GETTEXT, sel, (LPARAM)buf);
    std::string text(buf);
    size_t pos = text.find('|');
    if (pos != std::string::npos) {
        text = text.substr(0, pos);
    }
    config_.remove_blocked_app(text);
    refresh_app_list();
}

void MainWindow::browse_exe() {
    char file[MAX_PATH] = {0};
    OPENFILENAMEA ofn = {0};
    ofn.lStructSize = sizeof(OPENFILENAMEA);
    ofn.hwndOwner = hwnd_;
    ofn.lpstrFile = file;
    ofn.nMaxFile = sizeof(file);
    ofn.lpstrFilter = "Executable Files (*.exe)\0*.exe\0All Files (*.*)\0*.*\0";
    ofn.nFilterIndex = 1;
    ofn.Flags = OFN_PATHMUSTEXIST | OFN_FILEMUSTEXIST;

    if (GetOpenFileNameA(&ofn)) {
        std::string full_path(file);
        size_t pos = full_path.find_last_of("\\/");
        std::string exe_name = (pos != std::string::npos) ? full_path.substr(pos + 1) : full_path;
        SetWindowTextA(edit_input_, exe_name.c_str());
    }
}

void MainWindow::on_timer() {
    std::vector<std::string> killed = killer_.scan_and_kill();
    for (const auto& app : killed) {
        show_toast("Addiction K1ller - Đã Tự Đóng App", "Đã tự động đóng " + app + " để giữ sự tập trung!");
    }
    tracker_.tick();
    if (current_tab_ == 1) {
        refresh_stats();
    }
}

void MainWindow::draw_custom_button(LPDRAWITEMSTRUCT lpDraw) {
    HDC hdc = lpDraw->hDC;
    RECT rect = lpDraw->rcItem;
    BOOL isPressed = (lpDraw->itemState & ODS_SELECTED);

    COLORREF bgColor = RGB(56, 189, 248);   // Cyan #38bdf8
    COLORREF textColor = RGB(15, 23, 42);  // Dark #0f172a

    if (lpDraw->CtlID == ID_BTN_BROWSE) {
        bgColor = RGB(51, 65, 85);         // Secondary Dark #334155
        textColor = RGB(248, 250, 252);    // White #f8fafc
    } else if (lpDraw->CtlID == ID_BTN_REMOVE) {
        bgColor = RGB(244, 63, 94);        // Danger Coral #f43f5e
        textColor = RGB(255, 255, 255);    // White
    }

    if (isPressed) {
        bgColor = RGB(2, 132, 199);
    }

    HBRUSH hBrush = CreateSolidBrush(bgColor);
    HPEN hPen = CreatePen(PS_SOLID, 1, bgColor);
    HGDIOBJ oldBrush = SelectObject(hdc, hBrush);
    HGDIOBJ oldPen = SelectObject(hdc, hPen);

    RoundRect(hdc, rect.left, rect.top, rect.right, rect.bottom, 8, 8);

    SetBkMode(hdc, TRANSPARENT);
    SetTextColor(hdc, textColor);
    SelectObject(hdc, hFontMain_);

    char caption[128] = {0};
    GetWindowTextA(lpDraw->hwndItem, caption, sizeof(caption));
    DrawTextA(hdc, caption, -1, &rect, DT_CENTER | DT_VCENTER | DT_SINGLELINE);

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

    COLORREF cardBg = isSelected ? RGB(2, 132, 199) : RGB(30, 41, 59);
    COLORREF textClr = RGB(248, 250, 252);
    COLORREF badgeClr = RGB(56, 189, 248);

    HBRUSH hBrush = CreateSolidBrush(cardBg);
    FillRect(hdc, &rect, hBrush);
    DeleteObject(hBrush);

    char full_text[256] = {0};
    SendMessageA(lpDraw->hwndItem, LB_GETTEXT, lpDraw->itemID, (LPARAM)full_text);

    std::string raw(full_text);
    std::string name = raw;
    std::string badge = "STATUS";

    size_t sep = raw.find('|');
    if (sep != std::string::npos) {
        name = raw.substr(0, sep);
        badge = raw.substr(sep + 1);
    }

    SetBkMode(hdc, TRANSPARENT);

    // Draw Main Title
    RECT textRect = rect;
    textRect.left += 12;
    textRect.right -= 140;
    SetTextColor(hdc, textClr);
    SelectObject(hdc, hFontMain_);
    DrawTextA(hdc, name.c_str(), -1, &textRect, DT_LEFT | DT_VCENTER | DT_SINGLELINE);

    // Draw Badge Tag
    RECT badgeRect = rect;
    badgeRect.left = rect.right - 140;
    badgeRect.right -= 12;
    if (badge.find("AUTO-KILL") != std::string::npos) badgeClr = RGB(244, 63, 94);
    else if (badge.find("WEB") != std::string::npos) badgeClr = RGB(52, 211, 153);

    SetTextColor(hdc, badgeClr);
    SelectObject(hdc, hFontBadge_);
    DrawTextA(hdc, badge.c_str(), -1, &badgeRect, DT_RIGHT | DT_VCENTER | DT_SINGLELINE);

    // Bottom border separator
    HPEN hPen = CreatePen(PS_SOLID, 1, RGB(15, 23, 42));
    HGDIOBJ oldPen = SelectObject(hdc, hPen);
    MoveToEx(hdc, rect.left, rect.bottom - 1, NULL);
    LineTo(hdc, rect.right, rect.bottom - 1);
    SelectObject(hdc, oldPen);
    DeleteObject(hPen);
}

LRESULT CALLBACK MainWindow::WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (!g_app_window) return DefWindowProc(hwnd, msg, wParam, lParam);

    switch (msg) {
        case WM_MEASUREITEM: {
            LPMEASUREITEMSTRUCT lpMeasure = (LPMEASUREITEMSTRUCT)lParam;
            if (lpMeasure->CtlID == ID_LIST_APPS || lpMeasure->CtlID == ID_LIST_STATS) {
                lpMeasure->itemHeight = 36;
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
            SetTextColor(hdcStatic, RGB(248, 250, 252));
            SetBkColor(hdcStatic, RGB(15, 23, 42));
            return (INT_PTR)g_app_window->hBgBrush_;
        }
        case WM_CTLCOLOREDIT: {
            HDC hdcEdit = (HDC)wParam;
            SetTextColor(hdcEdit, RGB(56, 189, 248));
            SetBkColor(hdcEdit, RGB(30, 41, 59));
            return (INT_PTR)g_app_window->hEditBrush_;
        }
        case WM_NOTIFY: {
            LPNMHDR pnmh = (LPNMHDR)lParam;
            if (pnmh->idFrom == ID_TAB_NAV && pnmh->code == TCN_SELCHANGE) {
                g_app_window->current_tab_ = TabCtrl_GetCurSel(g_app_window->tab_nav_);
                g_app_window->update_layout_visibility();
                if (g_app_window->current_tab_ == 1) {
                    g_app_window->refresh_stats();
                }
            }
            break;
        }
        case WM_COMMAND: {
            WORD id = LOWORD(wParam);
            if (id == ID_BTN_ADD) g_app_window->add_app();
            else if (id == ID_BTN_REMOVE) g_app_window->remove_app();
            else if (id == ID_BTN_BROWSE) g_app_window->browse_exe();
            break;
        }
        case WM_TIMER:
            g_app_window->on_timer();
            break;
        case WM_TRAYICON:
            if (lParam == WM_RBUTTONUP || lParam == WM_LBUTTONDBLCLK) {
                HMENU hMenu = CreatePopupMenu();
                AppendMenuA(hMenu, MF_STRING, ID_TRAY_RESTORE, "🖥️ Mở Bảng Điều Khiển");
                AppendMenuA(hMenu, MF_SEPARATOR, 0, NULL);
                AppendMenuA(hMenu, MF_STRING, ID_TRAY_EXIT, "❌ Thoát App");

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
    return DefWindowProc(hwnd, msg, wParam, lParam);
}

int MainWindow::run() {
    MSG msg;
    while (GetMessage(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessage(&msg);
    }
    return (int)msg.wParam;
}
