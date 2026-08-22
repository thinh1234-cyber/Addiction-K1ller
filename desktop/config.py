import os
import json
from pathlib import Path

class AppConfig:
    APP_NAME = "Addiction K1ller Desktop"
    EXE_NAME = "Addiction K1ller.exe"
    VERSION = "1.0.0"
    WS_PORT = 9876

    def __init__(self, config_file=None):
        if config_file:
            self.CONFIG_FILE = Path(config_file)
        else:
            appdata = Path(os.environ.get("APPDATA", ".")) / "AddictionK1ller"
            appdata.mkdir(parents=True, exist_ok=True)
            self.CONFIG_FILE = appdata / "config.json"

        self.blocked_apps = []  # Dynamic user-added executable list (e.g. genshinimpact.exe)
        self.strict_focus_until = 0
        self.load()

    def load(self):
        if self.CONFIG_FILE.exists():
            try:
                with open(self.CONFIG_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self.blocked_apps = [a.lower().strip() for a in data.get("blocked_apps", [])]
                    self.strict_focus_until = data.get("strict_focus_until", 0)
            except Exception:
                pass

    def save(self):
        data = {
            "blocked_apps": self.blocked_apps,
            "strict_focus_until": self.strict_focus_until
        }
        with open(self.CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def add_blocked_app(self, exe_name):
        clean = exe_name.lower().strip()
        if clean and clean not in self.blocked_apps:
            self.blocked_apps.append(clean)
            self.save()

    def remove_blocked_app(self, exe_name):
        clean = exe_name.lower().strip()
        if clean in self.blocked_apps:
            self.blocked_apps.remove(clean)
            self.save()
