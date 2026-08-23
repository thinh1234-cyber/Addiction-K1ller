#include "gui.hpp"
#include <commdlg.h>
#include <iostream>
#include <sstream>
#include <algorithm>
#include <functional>

using namespace Gdiplus;

// --- Pure COM Handlers for MinGW ---
class EnvCompletedHandler : public ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler {
public:
    EnvCompletedHandler(std::function<HRESULT(HRESULT, ICoreWebView2Environment*)> fn) : fn_(fn), ref_(1) {}
    virtual ~EnvCompletedHandler() {}

    STDMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        if (!ppv) return E_POINTER;
        if (riid == IID_IUnknown || riid == IID_ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler) {
            *ppv = static_cast<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler*>(this);
            AddRef();
            return S_OK;
        }
        *ppv = NULL;
        return E_NOINTERFACE;
    }
    STDMETHODIMP_(ULONG) AddRef() override { return InterlockedIncrement(&ref_); }
    STDMETHODIMP_(ULONG) Release() override {
        ULONG count = InterlockedDecrement(&ref_);
        if (count == 0) delete this;
        return count;
    }
    STDMETHODIMP Invoke(HRESULT res, ICoreWebView2Environment* env) override {
        return fn_(res, env);
    }
private:
    std::function<HRESULT(HRESULT, ICoreWebView2Environment*)> fn_;
    LONG ref_;
};

class ControllerCompletedHandler : public ICoreWebView2CreateCoreWebView2ControllerCompletedHandler {
public:
    ControllerCompletedHandler(std::function<HRESULT(HRESULT, ICoreWebView2Controller*)> fn) : fn_(fn), ref_(1) {}
    virtual ~ControllerCompletedHandler() {}

    STDMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        if (!ppv) return E_POINTER;
        if (riid == IID_IUnknown || riid == IID_ICoreWebView2CreateCoreWebView2ControllerCompletedHandler) {
            *ppv = static_cast<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler*>(this);
            AddRef();
            return S_OK;
        }
        *ppv = NULL;
        return E_NOINTERFACE;
    }
    STDMETHODIMP_(ULONG) AddRef() override { return InterlockedIncrement(&ref_); }
    STDMETHODIMP_(ULONG) Release() override {
        ULONG count = InterlockedDecrement(&ref_);
        if (count == 0) delete this;
        return count;
    }
    STDMETHODIMP Invoke(HRESULT res, ICoreWebView2Controller* ctrl) override {
        return fn_(res, ctrl);
    }
private:
    std::function<HRESULT(HRESULT, ICoreWebView2Controller*)> fn_;
    LONG ref_;
};

class WebMessageReceivedHandler : public ICoreWebView2WebMessageReceivedEventHandler {
public:
    WebMessageReceivedHandler(std::function<HRESULT(ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs*)> fn) : fn_(fn), ref_(1) {}
    virtual ~WebMessageReceivedHandler() {}

    STDMETHODIMP QueryInterface(REFIID riid, void** ppv) override {
        if (!ppv) return E_POINTER;
        if (riid == IID_IUnknown || riid == IID_ICoreWebView2WebMessageReceivedEventHandler) {
            *ppv = static_cast<ICoreWebView2WebMessageReceivedEventHandler*>(this);
            AddRef();
            return S_OK;
        }
        *ppv = NULL;
        return E_NOINTERFACE;
    }
    STDMETHODIMP_(ULONG) AddRef() override { return InterlockedIncrement(&ref_); }
    STDMETHODIMP_(ULONG) Release() override {
        ULONG count = InterlockedDecrement(&ref_);
        if (count == 0) delete this;
        return count;
    }
    STDMETHODIMP Invoke(ICoreWebView2* sender, ICoreWebView2WebMessageReceivedEventArgs* args) override {
        return fn_(sender, args);
    }
private:
    std::function<HRESULT(ICoreWebView2*, ICoreWebView2WebMessageReceivedEventArgs*)> fn_;
    LONG ref_;
};

static MainWindow* g_app_window = nullptr;

MainWindow::MainWindow(ConfigManager& config, ProcessKiller& killer, DeviceTracker& tracker)
    : config_(config), killer_(killer), tracker_(tracker), hwnd_(NULL),
      gdiplusToken_(0), hTrayIcon_(NULL), webviewController_(nullptr), webview_(nullptr) {
    g_app_window = this;
    ZeroMemory(&nid_, sizeof(NOTIFYICONDATAW));

    // Initialize GDI+ for icon loading
    GdiplusStartupInput gdiplusStartupInput;
    GdiplusStartup(&gdiplusToken_, &gdiplusStartupInput, NULL);
}

MainWindow::~MainWindow() {
    Shell_NotifyIconW(NIM_DELETE, &nid_);
    if (hTrayIcon_) DestroyIcon(hTrayIcon_);
    if (webviewController_) webviewController_->Release();
    if (webview_) webview_->Release();
    if (gdiplusToken_) GdiplusShutdown(gdiplusToken_);
}

bool MainWindow::init(HINSTANCE hInstance, int nCmdShow) {
    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(WNDCLASSEXW);
    wc.style = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc = MainWindow::WndProc;
    wc.hInstance = hInstance;
    wc.hCursor = LoadCursor(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
    wc.lpszClassName = L"AddictionK1llerWindow";

    if (!RegisterClassExW(&wc)) return false;

    hwnd_ = CreateWindowExW(
        0, L"AddictionK1llerWindow", L"Addiction K1ller - Desktop Dashboard",
        WS_OVERLAPPEDWINDOW,
        CW_USEDEFAULT, CW_USEDEFAULT, 840, 620,
        NULL, NULL, hInstance, NULL
    );

    if (!hwnd_) return false;

    setup_tray_icon(hwnd_);
    setup_webview();

    // 1-second timer for process scanning & time tracking
    SetTimer(hwnd_, 1, 1000, NULL);

    ShowWindow(hwnd_, nCmdShow);
    UpdateWindow(hwnd_);
    return true;
}

void MainWindow::setup_webview() {
    auto env_handler = new EnvCompletedHandler([this](HRESULT result, ICoreWebView2Environment* env) -> HRESULT {
        if (FAILED(result) || !env) return result;

        auto ctrl_handler = new ControllerCompletedHandler([this](HRESULT result, ICoreWebView2Controller* controller) -> HRESULT {
            if (FAILED(result) || !controller) return result;

            this->webviewController_ = controller;
            this->webviewController_->AddRef();
            this->webviewController_->get_CoreWebView2(&this->webview_);
            if (this->webview_) this->webview_->AddRef();

            // Resize WebView to match window bounds
            RECT bounds;
            GetClientRect(this->hwnd_, &bounds);
            this->webviewController_->put_Bounds(bounds);

            // Disable default context menu & status bar for desktop native feel
            ICoreWebView2Settings* settings = nullptr;
            if (SUCCEEDED(this->webview_->get_Settings(&settings)) && settings) {
                settings->put_AreDefaultContextMenusEnabled(FALSE);
                settings->put_IsStatusBarEnabled(FALSE);
                settings->Release();
            }

            // Register WebMessageReceived Handler
            auto msg_handler = new WebMessageReceivedHandler([this](ICoreWebView2* sender, ICoreWebView2WebMessageReceivedEventArgs* args) -> HRESULT {
                LPWSTR json = nullptr;
                if (SUCCEEDED(args->get_WebMessageAsJson(&json)) && json) {
                    this->handle_web_message(json);
                    CoTaskMemFree(json);
                }
                return S_OK;
            });

            EventRegistrationToken token;
            this->webview_->add_WebMessageReceived(msg_handler, &token);
            msg_handler->Release();

            // Navigate to desktop_ui/index.html with canonical path resolution
            wchar_t exe_path[MAX_PATH];
            GetModuleFileNameW(NULL, exe_path, MAX_PATH);
            std::wstring dir = exe_path;
            size_t pos = dir.find_last_of(L"\\/");
            if (pos != std::wstring::npos) dir = dir.substr(0, pos);

            std::wstring ui_dir = dir + L"\\desktop_ui";
            if (GetFileAttributesW((ui_dir + L"\\index.html").c_str()) == INVALID_FILE_ATTRIBUTES) {
                ui_dir = dir + L"\\..\\desktop_ui";
                if (GetFileAttributesW((ui_dir + L"\\index.html").c_str()) == INVALID_FILE_ATTRIBUTES) {
                    ui_dir = dir + L"\\..\\..\\desktop_ui";
                }
            }

            wchar_t full_ui_dir[MAX_PATH];
            GetFullPathNameW(ui_dir.c_str(), MAX_PATH, full_ui_dir, NULL);

            ICoreWebView2_3* webview3 = nullptr;
            if (SUCCEEDED(this->webview_->QueryInterface(IID_ICoreWebView2_3, (void**)&webview3)) && webview3) {
                webview3->SetVirtualHostNameToFolderMapping(
                    L"addictionk1ller.desktop",
                    full_ui_dir,
                    COREWEBVIEW2_HOST_RESOURCE_ACCESS_KIND_ALLOW
                );
                webview3->Release();
                this->webview_->Navigate(L"https://addictionk1ller.desktop/index.html");
            } else {
                std::wstring file_url = L"file:///" + std::wstring(full_ui_dir) + L"\\index.html";
                std::replace(file_url.begin(), file_url.end(), L'\\', L'/');
                this->webview_->Navigate(file_url.c_str());
            }
            return S_OK;
        });

        env->CreateCoreWebView2Controller(this->hwnd_, ctrl_handler);
        ctrl_handler->Release();
        return S_OK;
    });

    CreateCoreWebView2EnvironmentWithOptions(nullptr, nullptr, nullptr, env_handler);
    env_handler->Release();
}

void MainWindow::setup_tray_icon(HWND hwnd) {
    nid_.cbSize = sizeof(NOTIFYICONDATAW);
    nid_.hWnd = hwnd;
    nid_.uID = 1;
    nid_.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP | NIF_INFO;
    nid_.uCallbackMessage = WM_TRAYICON;

    // Load icons/icon16.png via GDI+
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

void MainWindow::send_to_js(const std::wstring& json_str) {
    if (webview_) {
        webview_->PostWebMessageAsJson(json_str.c_str());
    }
}

void MainWindow::send_init_data() {
    std::wstring theme_str = L"dark";
    int t = config_.get_theme();
    if (t == 1) theme_str = L"cappuccino";
    else if (t == 2) theme_str = L"pink";
    else if (t == 3) theme_str = L"cyberpunk";
    else if (t == 4) theme_str = L"dracula";
    else if (t == 5) theme_str = L"one-dark-pro";
    else if (t == 6) theme_str = L"monokai";

    std::wstring lang_str = (config_.get_lang() == 1) ? L"en" : L"vi";

    std::wstringstream ss;
    ss << L"{"
       << L"\"type\":\"init\","
       << L"\"theme\":\"" << theme_str << L"\","
       << L"\"lang\":\"" << lang_str << L"\","
       << L"\"settings\":{"
       << L"\"autostart\":" << (config_.get_autostart() ? L"true" : L"false") << L","
       << L"\"toast\":" << (config_.get_toast_alerts() ? L"true" : L"false") << L","
       << L"\"strict\":" << (config_.get_strict_mode() ? L"true" : L"false") << L","
       << L"\"antidouble\":" << (config_.get_anti_double_counting() ? L"true" : L"false")
       << L"},"
       << L"\"blocked_apps\":[";

    const auto& apps = config_.get_blocked_apps();
    for (size_t i = 0; i < apps.size(); ++i) {
        ss << L"\"" << apps[i] << L"\"" << (i + 1 < apps.size() ? L"," : L"");
    }
    ss << L"],\"stats\":{";

    const auto& stats = tracker_.get_stats();
    size_t count = 0;
    for (const auto& pair : stats) {
        ss << L"\"" << pair.first << L"\":" << pair.second << (count + 1 < stats.size() ? L"," : L"");
        count++;
    }
    ss << L"}}";

    send_to_js(ss.str());
}

void MainWindow::send_blocked_apps_data() {
    std::wstringstream ss;
    ss << L"{\"type\":\"update_blocked_apps\",\"blocked_apps\":[";
    const auto& apps = config_.get_blocked_apps();
    for (size_t i = 0; i < apps.size(); ++i) {
        ss << L"\"" << apps[i] << L"\"" << (i + 1 < apps.size() ? L"," : L"");
    }
    ss << L"]}";
    send_to_js(ss.str());
}

void MainWindow::send_stats_data() {
    std::wstringstream ss;
    ss << L"{\"type\":\"update_stats\",\"stats\":{";
    const auto& stats = tracker_.get_stats();
    size_t count = 0;
    for (const auto& pair : stats) {
        ss << L"\"" << pair.first << L"\":" << pair.second << (count + 1 < stats.size() ? L"," : L"");
        count++;
    }
    ss << L"}}";
    send_to_js(ss.str());
}

void MainWindow::handle_web_message(const std::wstring& json) {
    if (json.find(L"ui_ready") != std::wstring::npos) {
        send_init_data();
    } else if (json.find(L"add_app") != std::wstring::npos) {
        size_t pos = json.find(L"\"exe_name\":\"");
        if (pos != std::wstring::npos) {
            size_t start = pos + 12;
            size_t end = json.find(L"\"", start);
            if (end != std::wstring::npos) {
                std::wstring exe = json.substr(start, end - start);
                config_.add_blocked_app(exe);
                send_blocked_apps_data();
            }
        }
    } else if (json.find(L"remove_app") != std::wstring::npos) {
        if (config_.get_strict_mode()) {
            bool is_en = (config_.get_lang() == 1);
            std::wstring msg = is_en ? L"Strict Protection Mode is active! Cannot remove blocked apps."
                                     : L"Chế độ Tập Trung Cao Độ (Strict Protection) đang bật! Không thể tự ý gỡ ứng dụng.";
            MessageBoxW(hwnd_, msg.c_str(), L"Addiction K1ller Protection", MB_ICONWARNING | MB_OK);
            return;
        }
        size_t pos = json.find(L"\"exe_name\":\"");
        if (pos != std::wstring::npos) {
            size_t start = pos + 12;
            size_t end = json.find(L"\"", start);
            if (end != std::wstring::npos) {
                std::wstring exe = json.substr(start, end - start);
                config_.remove_blocked_app(exe);
                send_blocked_apps_data();
            }
        }
    } else if (json.find(L"browse_exe") != std::wstring::npos) {
        browse_exe();
    } else if (json.find(L"set_theme") != std::wstring::npos) {
        int theme = 0;
        if (json.find(L"cappuccino") != std::wstring::npos) theme = 1;
        else if (json.find(L"pink") != std::wstring::npos) theme = 2;
        else if (json.find(L"cyberpunk") != std::wstring::npos) theme = 3;
        else if (json.find(L"dracula") != std::wstring::npos) theme = 4;
        else if (json.find(L"one-dark-pro") != std::wstring::npos) theme = 5;
        else if (json.find(L"monokai") != std::wstring::npos) theme = 6;

        config_.set_theme(theme);
    } else if (json.find(L"set_lang") != std::wstring::npos) {
        int lang = (json.find(L"\"en\"") != std::wstring::npos) ? 1 : 0;
        config_.set_lang(lang);
    } else if (json.find(L"set_config") != std::wstring::npos) {
        bool val = (json.find(L"\"value\":true") != std::wstring::npos);
        if (json.find(L"\"key\":\"autostart\"") != std::wstring::npos) config_.set_autostart(val);
        else if (json.find(L"\"key\":\"toast\"") != std::wstring::npos) config_.set_toast_alerts(val);
        else if (json.find(L"\"key\":\"strict\"") != std::wstring::npos) config_.set_strict_mode(val);
        else if (json.find(L"\"key\":\"antidouble\"") != std::wstring::npos) config_.set_anti_double_counting(val);
    }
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

        std::wstringstream ss;
        ss << L"{\"type\":\"set_input_path\",\"path\":\"" << exe_name << L"\"}";
        send_to_js(ss.str());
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
    send_stats_data();
}

LRESULT CALLBACK MainWindow::WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    if (!g_app_window) return DefWindowProcW(hwnd, msg, wParam, lParam);

    switch (msg) {
        case WM_SIZE:
            if (g_app_window->webviewController_) {
                RECT bounds;
                GetClientRect(hwnd, &bounds);
                g_app_window->webviewController_->put_Bounds(bounds);
            }
            break;
        case WM_TIMER:
            g_app_window->on_timer();
            break;
        case WM_TRAYICON:
            if (lParam == WM_RBUTTONUP || lParam == WM_LBUTTONDBLCLK) {
                HMENU hMenu = CreatePopupMenu();
                bool is_en = (g_app_window->config_.get_lang() == 1);
                std::wstring open_txt = is_en ? L"Open" : L"Mở";
                std::wstring exit_txt = is_en ? L"Exit" : L"Thoát";

                AppendMenuW(hMenu, MF_STRING, ID_TRAY_RESTORE, open_txt.c_str());
                AppendMenuW(hMenu, MF_SEPARATOR, 0, NULL);
                AppendMenuW(hMenu, MF_STRING, ID_TRAY_EXIT, exit_txt.c_str());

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
