#include "gui.hpp"
#include <commdlg.h>
#include <algorithm>
#include <sstream>
#include <iostream>

static MainWindow* g_app_window = nullptr;

MainWindow::MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker)
    : config_(config), killer_(killer), tracker_(tracker), hwnd_(NULL), current_tab_(0) {
    g_app_window = this;
    ZeroMemory(&nid_, sizeof(NOTIFYICONDATAW));

    // Custom Brushes for VS Code Dark Slate Theme
    hBgBrush_ = CreateSolidBrush(RGB(15, 23, 42));     // #0f172a
    hCardBrush_ = CreateSolidBrush(RGB(30, 41, 59));   // #1e293b
    hEditBrush_ = CreateSolidBrush(RGB(30, 41, 59));   // #1e293b
}

MainWindow::~MainWindow() {
    Shell_NotifyIconW(NIM_DELETE, &nid_);
    if (hFontMain_) DeleteObject(hFontMain_);
    if (hFontTitle_) DeleteObject(hFontTitle_);
    if (hFontBadge_) DeleteObject(hFontBadge_);
    if (hBgBrush_) DeleteObject(hBgBrush_);
    if (hCardBrush_) DeleteObject(hCardBrush_);
    if (hEditBrush_) DeleteObject(hEditBrush_);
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
        0, L"AddictionK1llerWindow", L"Addiction K1ller - Modern Desktop Dashboard",
        WS_OVERLAPPEDWINDOW & ~WS_MAXIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 720, 560,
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
    hFontMain_ = CreateFontW(16, 0, 0, 0, FW_MEDIUM, FALSE, FALSE, FALSE, ANSI_CHARSET,
                             OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                             DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontTitle_ = CreateFontW(22, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, ANSI_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    hFontBadge_ = CreateFontW(13, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, ANSI_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");

    // Header Title
    HWND hTitle = CreateWindowExW(0, L"STATIC", L"🛡️ Addiction K1ller Desktop (Native C++)",
                                  WS_CHILD | WS_VISIBLE, 20, 16, 450, 30, hwnd, NULL, NULL, NULL);
    SendMessageW(hTitle, WM_SETFONT, (WPARAM)hFontTitle_, TRUE);

    HWND hStatusPill = CreateWindowExW(0, L"STATIC", L"🟢 Protection: ACTIVE",
                                       WS_CHILD | WS_VISIBLE | SS_RIGHT, 480, 20, 210, 24, hwnd, NULL, NULL, NULL);
    SendMessageW(hStatusPill, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    // Custom Segmented Nav Tab Buttons (Replaces clunky WC_TABCONTROL box)
    btn_tab0_ = CreateWindowExW(0, L"BUTTON", L"🚫 Quản Lý App Chặn",
                                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                20, 58, 220, 36, hwnd, (HMENU)ID_BTN_TAB0, NULL, NULL);

    btn_tab1_ = CreateWindowExW(0, L"BUTTON", L"📊 Thống Kê Sử Dụng Thiết Bị",
                                WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                248, 58, 260, 36, hwnd, (HMENU)ID_BTN_TAB1, NULL, NULL);

    // --- Tab 1 Controls (App Blocker) ---
    lbl_input_desc_ = CreateWindowExW(0, L"STATIC", L"Thêm tên file phần mềm (.exe) muốn Tự động đóng & Phát cảnh báo:",
                                      WS_CHILD | WS_VISIBLE, 20, 110, 670, 22, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_input_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    edit_input_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"",
                                  WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                                  20, 138, 380, 34, hwnd, (HMENU)ID_EDIT_INPUT, NULL, NULL);
    SendMessageW(edit_input_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_browse_ = CreateWindowExW(0, L"BUTTON", L"📁 Browse .EXE",
                                 WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                 412, 138, 128, 34, hwnd, (HMENU)ID_BTN_BROWSE, NULL, NULL);

    btn_add_ = CreateWindowExW(0, L"BUTTON", L"➕ Thêm Chặn",
                               WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                               548, 138, 142, 34, hwnd, (HMENU)ID_BTN_ADD, NULL, NULL);

    list_apps_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"LISTBOX", L"",
                                 WS_CHILD | WS_VISIBLE | WS_VSCROLL | LBS_NOTIFY | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                 20, 185, 670, 250, hwnd, (HMENU)ID_LIST_APPS, NULL, NULL);
    SendMessageW(list_apps_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    btn_remove_ = CreateWindowExW(0, L"BUTTON", L"❌ Bỏ Chặn App Đã Chọn",
                                  WS_CHILD | WS_VISIBLE | BS_OWNERDRAW,
                                  20, 450, 230, 36, hwnd, (HMENU)ID_BTN_REMOVE, NULL, NULL);

    // --- Tab 2 Controls (Device Stats) ---
    lbl_stats_desc_ = CreateWindowExW(0, L"STATIC", L"Thời gian sử dụng thiết bị (Chrome được nhóm riêng chống x2 time):",
                                      WS_CHILD, 20, 110, 670, 22, hwnd, NULL, NULL, NULL);
    SendMessageW(lbl_stats_desc_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    list_stats_ = CreateWindowExW(WS_EX_CLIENTEDGE, L"LISTBOX", L"",
                                  WS_CHILD | WS_VSCROLL | LBS_OWNERDRAWFIXED | LBS_HASSTRINGS,
                                  20, 140, 670, 346, hwnd, (HMENU)ID_LIST_STATS, NULL, NULL);
    SendMessageW(list_stats_, WM_SETFONT, (WPARAM)hFontMain_, TRUE);

    update_layout_visibility();
}

void MainWindow::setup_tray_icon(HWND hwnd) {
    nid_.cbSize = sizeof(NOTIFYICONDATAW);
    nid_.hWnd = hwnd;
    nid_.uID = 1;
    nid_.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_INFO;
    nid_.uCallbackMessage = WM_TRAYICON;
    nid_.hIcon = LoadIcon(NULL, IDI_SHIELD);
    nid_.dwInfoFlags = NIIF_INFO;
    lstrcpyW(nid_.szTip, L"Addiction K1ller Desktop");
    Shell_NotifyIconW(NIM_ADD, &nid_);
}

void MainWindow::show_toast(const std::wstring& title, const std::wstring& message) {
    lstrcpyW(nid_.szInfoTitle, title.c_str());
    lstrcpyW(nid_.szInfo, message.c_str());
    nid_.dwInfoFlags = NIIF_INFO;
    Shell_NotifyIconW(NIM_MODIFY, &nid_);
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
    if (stats.empty()) {
        SendMessageW(list_stats_, LB_ADDSTRING, 0, (LPARAM)L"Đang ghi nhận dữ liệu sử dụng thiết bị...|💻 MONITORING");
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
    for (const auto& app : killed) {
        show_toast(L"Addiction K1ller - Đã Tự Đóng App", L"Đã tự động đóng " + app + L" để giữ sự tập trung!");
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

    if (lpDraw->CtlID == ID_BTN_TAB0) {
        BOOL isActive = (current_tab_ == 0);
        bgColor = isActive ? RGB(56, 189, 248) : RGB(30, 41, 59);
        textColor = isActive ? RGB(15, 23, 42) : RGB(148, 163, 184);
    } else if (lpDraw->CtlID == ID_BTN_TAB1) {
        BOOL isActive = (current_tab_ == 1);
        bgColor = isActive ? RGB(56, 189, 248) : RGB(30, 41, 59);
        textColor = isActive ? RGB(15, 23, 42) : RGB(148, 163, 184);
    } else if (lpDraw->CtlID == ID_BTN_BROWSE) {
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

    RoundRect(hdc, rect.left, rect.top, rect.right, rect.bottom, 10, 10);

    SetBkMode(hdc, TRANSPARENT);
    SetTextColor(hdc, textColor);
    SelectObject(hdc, hFontMain_);

    wchar_t caption[128] = {0};
    GetWindowTextW(lpDraw->hwndItem, caption, sizeof(caption) / sizeof(wchar_t));
    DrawTextW(hdc, caption, -1, &rect, DT_CENTER | DT_VCENTER | DT_SINGLELINE);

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
    if (badge.find(L"AUTO-KILL") != std::wstring::npos) badgeClr = RGB(244, 63, 94);
    else if (badge.find(L"WEB") != std::wstring::npos) badgeClr = RGB(52, 211, 153);

    SetTextColor(hdc, badgeClr);
    SelectObject(hdc, hFontBadge_);
    DrawTextW(hdc, badge.c_str(), -1, &badgeRect, DT_RIGHT | DT_VCENTER | DT_SINGLELINE);

    // Bottom border separator
    HPEN hPen = CreatePen(PS_SOLID, 1, RGB(15, 23, 42));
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
                lpMeasure->itemHeight = 40;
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
            SetBkMode(hdcStatic, TRANSPARENT);
            SetTextColor(hdcStatic, RGB(248, 250, 252));
            return (INT_PTR)g_app_window->hBgBrush_;
        }
        case WM_CTLCOLOREDIT: {
            HDC hdcEdit = (HDC)wParam;
            SetBkMode(hdcEdit, TRANSPARENT);
            SetTextColor(hdcEdit, RGB(56, 189, 248));
            return (INT_PTR)g_app_window->hEditBrush_;
        }
        case WM_COMMAND: {
            WORD id = LOWORD(wParam);
            if (id == ID_BTN_TAB0) {
                g_app_window->current_tab_ = 0;
                g_app_window->update_layout_visibility();
            } else if (id == ID_BTN_TAB1) {
                g_app_window->current_tab_ = 1;
                g_app_window->update_layout_visibility();
                g_app_window->refresh_stats();
            } else if (id == ID_BTN_ADD) g_app_window->add_app();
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
