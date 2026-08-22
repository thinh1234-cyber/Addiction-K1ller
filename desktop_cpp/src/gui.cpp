#include "gui.hpp"
#include <commdlg.h>
#include <algorithm>
#include <sstream>

static MainWindow* g_app_window = nullptr;

MainWindow::MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker)
    : config_(config), killer_(killer), tracker_(tracker), hwnd_(NULL) {
    g_app_window = this;
    ZeroMemory(&nid_, sizeof(NOTIFYICONDATAA));
}

MainWindow::~MainWindow() {
    Shell_NotifyIconA(NIM_DELETE, &nid_);
}

bool MainWindow::init(HINSTANCE hInstance, int nCmdShow) {
    WNDCLASSEXA wc = {0};
    wc.cbSize = sizeof(WNDCLASSEXA);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = MainWindow::WndProc;
    wc.hInstance = hInstance;
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = CreateSolidBrush(RGB(15, 23, 42)); // VS Code Dark Slate #0f172a
    wc.lpszClassName = "AddictionK1llerWindow";

    if (!RegisterClassExA(&wc)) return false;

    hwnd_ = CreateWindowExA(
        0, "AddictionK1llerWindow", "Addiction K1ller - Desktop Dashboard",
        WS_OVERLAPPEDWINDOW & ~WS_MAXIMIZEBOX,
        CW_USEDEFAULT, CW_USEDEFAULT, 680, 500,
        NULL, NULL, hInstance, NULL
    );

    if (!hwnd_) return false;

    setup_controls(hwnd_);
    setup_tray_icon(hwnd_);
    refresh_app_list();

    // 1-second timer for process scanning & time tracking
    SetTimer(hwnd_, 1, 1000, NULL);

    ShowWindow(hwnd_, nCmdShow);
    UpdateWindow(hwnd_);
    return true;
}

void MainWindow::setup_controls(HWND hwnd) {
    HFONT hFont = CreateFontA(16, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE, ANSI_CHARSET,
                              OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, DEFAULT_QUALITY,
                              DEFAULT_PITCH | FF_DONTCARE, "Segoe UI");

    // Title label
    HWND hTitle = CreateWindowExA(0, "STATIC", "🛡️ Addiction K1ller for Desktop (Native C++)",
                                 WS_CHILD | WS_VISIBLE, 20, 15, 620, 25, hwnd, NULL, NULL, NULL);

    // Section 1: Blocked App Manager
    CreateWindowExA(0, "STATIC", "Thêm tên file (.exe) muốn Tự động đóng & Pop-up cảnh báo:",
                    WS_CHILD | WS_VISIBLE, 20, 45, 620, 20, hwnd, NULL, NULL, NULL);

    edit_input_ = CreateWindowExA(WS_EX_CLIENTEDGE, "EDIT", "",
                                 WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                                 20, 70, 340, 28, hwnd, (HMENU)ID_EDIT_INPUT, NULL, NULL);

    CreateWindowExA(0, "BUTTON", "📁 Browse .EXE", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                    370, 70, 120, 28, hwnd, (HMENU)ID_BTN_BROWSE, NULL, NULL);

    CreateWindowExA(0, "BUTTON", "➕ Thêm Chặn", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                    500, 70, 140, 28, hwnd, (HMENU)ID_BTN_ADD, NULL, NULL);

    list_apps_ = CreateWindowExA(WS_EX_CLIENTEDGE, "LISTBOX", "",
                                WS_CHILD | WS_VISIBLE | WS_VSCROLL | LBS_NOTIFY,
                                20, 110, 620, 140, hwnd, (HMENU)ID_LIST_APPS, NULL, NULL);

    CreateWindowExA(0, "BUTTON", "❌ Bỏ Chặn App Đã Chọn", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON,
                    20, 260, 200, 30, hwnd, (HMENU)ID_BTN_REMOVE, NULL, NULL);

    // Section 2: Device Stats
    CreateWindowExA(0, "STATIC", "📊 Thống kê thời gian hoạt động thiết bị (Chrome được nhóm riêng chống x2 time):",
                    WS_CHILD | WS_VISIBLE, 20, 305, 620, 20, hwnd, NULL, NULL, NULL);

    list_stats_ = CreateWindowExA(WS_EX_CLIENTEDGE, "LISTBOX", "",
                                 WS_CHILD | WS_VISIBLE | WS_VSCROLL,
                                 20, 330, 620, 110, hwnd, (HMENU)ID_LIST_STATS, NULL, NULL);
}

void MainWindow::setup_tray_icon(HWND hwnd) {
    nid_.cbSize = sizeof(NOTIFYICONDATAA);
    nid_.hWnd = hwnd;
    nid_.uID = 1;
    nid_.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    nid_.uCallbackMessage = WM_TRAYICON;
    nid_.hIcon = LoadIcon(NULL, IDI_SHIELD);
    lstrcpyA(nid_.szTip, "Addiction K1ller Desktop");
    Shell_NotifyIconA(NIM_ADD, &nid_);
}

void MainWindow::refresh_app_list() {
    SendMessage(list_apps_, LB_RESETCONTENT, 0, 0);
    const auto& apps = config_.get_blocked_apps();
    for (const auto& app : apps) {
        std::string item = app + "  [🚫 Auto Kill & Pop-up Alert]";
        SendMessageA(list_apps_, LB_ADDSTRING, 0, (LPARAM)item.c_str());
    }
}

void MainWindow::refresh_stats() {
    SendMessage(list_stats_, LB_RESETCONTENT, 0, 0);
    const auto& stats = tracker_.get_stats();
    if (stats.empty()) {
        SendMessageA(list_stats_, LB_ADDSTRING, 0, (LPARAM)"Dang ghi nhan du lieu thiet bi...");
        return;
    }

    for (const auto& pair : stats) {
        uint64_t secs = pair.second;
        uint64_t mins = secs / 60;
        uint64_t s = secs % 60;
        std::string time_str = (mins > 0) ? (std::to_string(mins) + "m " + std::to_string(s) + "s")
                                          : (std::to_string(s) + "s");
        std::string line = "💻 " + pair.first + " -> " + time_str;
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
    size_t pos = text.find(' ');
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
    killer_.scan_and_kill();
    tracker_.tick();
    refresh_stats();
}

LRESULT CALLBACK MainWindow::WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (!g_app_window) return DefWindowProc(hwnd, msg, wParam, lParam);

    switch (msg) {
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
                AppendMenuA(hMenu, MF_STRING, ID_TRAY_RESTORE, "🖥️ Mo Bang Dieu Khien");
                AppendMenuA(hMenu, MF_SEPARATOR, 0, NULL);
                AppendMenuA(hMenu, MF_STRING, ID_TRAY_EXIT, "❌ Thoat App");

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
