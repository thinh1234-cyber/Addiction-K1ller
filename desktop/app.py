import sys
import os
import asyncio
from PyQt6.QtWidgets import QApplication, QSystemTrayIcon, QMenu
from PyQt6.QtGui import QIcon, QAction, QPixmap, QPainter, QColor
from PyQt6.QtCore import QTimer, Qt

from desktop.config import AppConfig
from desktop.core.process_killer import ProcessKiller
from desktop.core.device_tracker import DeviceTimeTracker
from desktop.core.sync_server import ExtensionSyncServer
from desktop.ui.main_window import MainWindow

def create_default_tray_icon():
    # Create a clean 32x32 shield icon dynamically
    pixmap = QPixmap(32, 32)
    pixmap.fill(QColor(0, 0, 0, 0))
    painter = QPainter(pixmap)
    painter.setRenderHint(QPainter.RenderHint.Antialiasing)
    painter.setBrush(QColor('#38bdf8'))
    painter.setPen(Qt.PenStyle.NoPen)
    painter.drawEllipse(2, 2, 28, 28)
    painter.end()
    return QIcon(pixmap)

def main():
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)

    config = AppConfig()
    process_killer = ProcessKiller(config.blocked_apps)
    device_tracker = DeviceTimeTracker()
    sync_server = ExtensionSyncServer(port=config.WS_PORT)

    window = MainWindow(config, process_killer, device_tracker)

    # System Tray setup
    tray_icon = QSystemTrayIcon(create_default_tray_icon(), app)
    tray_icon.setToolTip("Addiction K1ller Desktop - Protecting Focus")

    tray_menu = QMenu()
    show_action = QAction("🖥️ Mở Bảng Điều Khiển", app)
    show_action.triggered.connect(window.showNormal)
    tray_menu.addAction(show_action)

    tray_menu.addSeparator()
    quit_action = QAction("❌ Thoát App", app)
    quit_action.triggered.connect(app.quit)
    tray_menu.addAction(quit_action)

    tray_icon.setContextMenu(tray_menu)
    tray_icon.activated.connect(lambda reason: window.showNormal() if reason == QSystemTrayIcon.ActivationReason.Trigger else None)
    tray_icon.show()

    # Background Scanner & Time Tracker Timer (1 second interval)
    scan_timer = QTimer()
    def background_tick():
        process_killer.scan_and_kill()
        device_tracker.tick()

    scan_timer.timeout.connect(background_tick)
    scan_timer.start(1000)

    window.show()
    sys.exit(app.exec())

if __name__ == '__main__':
    main()
