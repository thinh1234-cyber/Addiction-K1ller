import time
import psutil

try:
    import win32gui
    import win32process
    HAS_WIN32 = True
except ImportError:
    HAS_WIN32 = False

class DeviceTimeTracker:
    BROWSER_PROCESSES = {
        "chrome.exe", "msedge.exe", "brave.exe", "opera.exe", "firefox.exe",
        "vivaldi.exe", "arc.exe", "sidekick.exe"
    }

    def __init__(self):
        self.app_seconds = {}
        self.last_tick = time.time()

    def is_browser_process(self, exe_name):
        if not exe_name:
            return False
        return exe_name.lower().strip() in self.BROWSER_PROCESSES

    def get_active_window_process(self):
        if not HAS_WIN32:
            return None, None
        hwnd = win32gui.GetForegroundWindow()
        if not hwnd:
            return None, None
        try:
            _, pid = win32process.GetWindowThreadProcessId(hwnd)
            proc = psutil.Process(pid)
            title = win32gui.GetWindowText(hwnd)
            return proc.name().lower(), title
        except Exception:
            return None, None

    def tick(self):
        now = time.time()
        elapsed = int(now - self.last_tick)
        self.last_tick = now

        # Anti-jump protection: if system hibernated/slept, ignore long sleep gap
        if elapsed <= 0 or elapsed > 30:
            return

        exe_name, title = self.get_active_window_process()
        if not exe_name:
            return

        # Anti-Double-Counting Rule:
        # If active window is a browser (Chrome/Edge/Brave), Desktop Tracker
        # labels it as "Chrome (Web Browsing)" and delegates detailed site time
        # tracking to the Chrome Extension over WebSocket.
        if self.is_browser_process(exe_name):
            app_key = "Chrome (Web Browsing)"
        else:
            app_key = exe_name

        self.app_seconds[app_key] = self.app_seconds.get(app_key, 0) + elapsed

    def get_stats(self):
        return dict(self.app_seconds)
