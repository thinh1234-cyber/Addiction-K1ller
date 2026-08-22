# Build script for packaging Addiction K1ller Desktop into Addiction K1ller.exe
import subprocess
import sys
from pathlib import Path

def build():
    print("[BUILD] Building Addiction K1ller.exe using PyInstaller...")
    cmd = [
        sys.executable, "-m", "PyInstaller",
        "--noconfirm",
        "--onedir",
        "--windowed",
        "--name=Addiction K1ller",
        "--add-data=desktop;desktop",
        "desktop/app.py"
    ]
    subprocess.check_call(cmd)
    print("[SUCCESS] Build complete! Executable located at: dist/Addiction K1ller/Addiction K1ller.exe")

if __name__ == "__main__":
    build()
