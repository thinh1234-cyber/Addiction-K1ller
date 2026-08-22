import os
from PyQt6.QtWidgets import (
    QMainWindow, QWidget, QVBoxLayout, QHBoxLayout, QTabWidget,
    QLabel, QLineEdit, QPushButton, QListWidget, QFileDialog, QMessageBox
)
from PyQt6.QtCore import Qt, QTimer
from desktop.ui.theme import PASTEL_DARK_STYLESHEET

class MainWindow(QMainWindow):
    def __init__(self, config, process_killer, device_tracker):
        super().__init__()
        self.config = config
        self.process_killer = process_killer
        self.device_tracker = device_tracker

        self.setWindowTitle("Addiction K1ller - Desktop Dashboard")
        self.resize(700, 520)
        self.setStyleSheet(PASTEL_DARK_STYLESHEET)

        self.init_ui()

        # Update UI ticker every 2 seconds
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.refresh_stats)
        self.timer.start(2000)

    def init_ui(self):
        central_widget = QWidget(self)
        self.setCentralWidget(central_widget)

        main_layout = QVBoxLayout(central_widget)
        main_layout.setContentsMargins(16, 16, 16, 16)
        main_layout.setSpacing(12)

        # Header Title
        header_layout = QHBoxLayout()
        icon_label = QLabel("🛡️")
        icon_label.setStyleSheet("font-size: 28px;")
        header_layout.addWidget(icon_label)

        title_vbox = QVBoxLayout()
        title_label = QLabel("Addiction K1ller for Desktop")
        title_label.setStyleSheet("font-size: 20px; font-weight: bold; color: #38bdf8;")
        sub_title = QLabel("Quản lý ứng dụng chặn & Thống kê thời gian thiết bị (Chống trùng x2 time)")
        sub_title.setStyleSheet("font-size: 12px; color: #94a3b8;")
        title_vbox.addWidget(title_label)
        title_vbox.addWidget(sub_title)

        header_layout.addLayout(title_vbox)
        header_layout.addStretch()
        main_layout.addLayout(header_layout)

        # Tab Widget
        self.tabs = QTabWidget()
        main_layout.addWidget(self.tabs)

        # Tab 1: App Blocker Management
        self.tab_blocker = QWidget()
        self.setup_blocker_tab()
        self.tabs.addTab(self.tab_blocker, "🚫 Quản Lý App Chặn")

        # Tab 2: Anti-Double-Counting Device Usage Stats
        self.tab_stats = QWidget()
        self.setup_stats_tab()
        self.tabs.addTab(self.tab_stats, "📊 Thống Kê Thiết Bị")

    def setup_blocker_tab(self):
        layout = QVBoxLayout(self.tab_blocker)
        layout.setContentsMargins(12, 12, 12, 12)
        layout.setSpacing(10)

        desc = QLabel("Thêm tên file phần mềm (.exe) bạn muốn tự động đóng & phát Cảnh báo Pop-up khi khởi chạy:")
        desc.setStyleSheet("color: #cbd5e1; font-size: 13px;")
        layout.addWidget(desc)

        # Input & File Picker Row
        input_row = QHBoxLayout()
        self.exe_input = QLineEdit()
        self.exe_input.setPlaceholderText("Ví dụ: GenshinImpact.exe, TikTok.exe, Steam.exe...")
        input_row.addWidget(self.exe_input, stretch=3)

        self.browse_btn = QPushButton("📁 Chọn File .EXE")
        self.browse_btn.clicked.connect(self.browse_exe)
        input_row.addWidget(self.browse_btn, stretch=1)

        self.add_btn = QPushButton("➕ Thêm Chặn")
        self.add_btn.clicked.connect(self.add_app)
        input_row.addWidget(self.add_btn, stretch=1)
        layout.addLayout(input_row)

        # Active Blocked Apps List
        layout.addWidget(QLabel("Danh sách phần mềm đang bị Chặn 100%:"))
        self.app_list_widget = QListWidget()
        layout.addWidget(self.app_list_widget)

        # Action Buttons
        btn_row = QHBoxLayout()
        self.remove_btn = QPushButton("❌ Bỏ Chặn App Đã Chọn")
        self.remove_btn.setObjectName("danger-btn")
        self.remove_btn.clicked.connect(self.remove_app)
        btn_row.addWidget(self.remove_btn)
        btn_row.addStretch()

        layout.addLayout(btn_row)
        self.refresh_app_list()

    def setup_stats_tab(self):
        layout = QVBoxLayout(self.tab_stats)
        layout.setContentsMargins(12, 12, 12, 12)

        desc = QLabel("Thời gian sử dụng ứng dụng thiết bị (Browser được nhóm riêng để không bị trùng x2 time):")
        desc.setStyleSheet("color: #cbd5e1; font-size: 13px;")
        layout.addWidget(desc)

        self.stats_list_widget = QListWidget()
        layout.addWidget(self.stats_list_widget)

    def browse_exe(self):
        file_path, _ = QFileDialog.getOpenFileName(
            self, "Chọn File Khởi Chạy (.EXE)", "C:\\Program Files", "Executable Files (*.exe)"
        )
        if file_path:
            exe_name = os.path.basename(file_path)
            self.exe_input.setText(exe_name)

    def add_app(self):
        text = self.exe_input.text().strip()
        if not text:
            return
        if not text.lower().endswith(".exe"):
            text += ".exe"
        self.config.add_blocked_app(text)
        self.process_killer.update_blocked_apps(self.config.blocked_apps)
        self.exe_input.clear()
        self.refresh_app_list()

    def remove_app(self):
        selected = self.app_list_widget.currentItem()
        if not selected:
            return
        exe_name = selected.text().split(" ")[0].strip()
        self.config.remove_blocked_app(exe_name)
        self.process_killer.update_blocked_apps(self.config.blocked_apps)
        self.refresh_app_list()

    def refresh_app_list(self):
        self.app_list_widget.clear()
        for app in self.config.blocked_apps:
            self.app_list_widget.addItem(f"{app}  [🚫 Tự Động Đóng & Pop-up Alert]")

    def refresh_stats(self):
        self.stats_list_widget.clear()
        stats = self.device_tracker.get_stats()
        if not stats:
            self.stats_list_widget.addItem("Đang ghi nhận dữ liệu hoạt động thiết bị...")
            return

        sorted_stats = sorted(stats.items(), key=lambda x: x[1], reverse=True)
        for app_name, secs in sorted_stats:
            mins = secs // 60
            s = secs % 60
            time_str = f"{mins}m {s}s" if mins > 0 else f"{s}s"
            self.stats_list_widget.addItem(f"💻 {app_name} ➔ {time_str}")

    def closeEvent(self, event):
        # Hide window to tray instead of exiting
        event.ignore()
        self.hide()
