import psutil
import subprocess
import os

class ProcessKiller:
    def __init__(self, blocked_apps=None):
        self.blocked_apps = set(a.lower().strip() for a in (blocked_apps or []))

    def update_blocked_apps(self, blocked_apps):
        self.blocked_apps = set(a.lower().strip() for a in blocked_apps)

    def should_block(self, exe_name):
        if not exe_name:
            return False
        return exe_name.lower().strip() in self.blocked_apps

    def format_popup_message(self, exe_name):
        return f"🛡️ Addiction K1ller Desktop\nỨng dụng {exe_name} đã bị tự động đóng để bảo vệ sự tập trung của bạn!"

    def show_native_popup(self, exe_name):
        msg = self.format_popup_message(exe_name)
        title = "Addiction K1ller - Đã Tự Động Đóng Ứng Dụng"
        # Windows msg command or Python desktop popup
        popup_script = os.path.join(r"C:\Users\DELL\.gemini\antigravity", "popup.py")
        if os.path.exists(popup_script):
            cmd = f'cmd.exe /c start pythonw "{popup_script}" "{msg}" "{title}"'
        else:
            cmd = f'cmd.exe /c start msg * "{msg}"'
        try:
            subprocess.Popen(cmd, shell=True)
        except Exception:
            pass

    def scan_and_kill(self):
        killed = []
        if not self.blocked_apps:
            return killed

        for proc in psutil.process_iter(['pid', 'name']):
            try:
                name = proc.info['name']
                if name and self.should_block(name):
                    proc.kill()  # Immediate force termination
                    self.show_native_popup(name)
                    killed.append(name)
            except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                pass
        return killed
