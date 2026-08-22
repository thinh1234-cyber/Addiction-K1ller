# Theme stylesheet matching the Chrome Extension VS Code Dark Slate Theme

PASTEL_DARK_STYLESHEET = """
QMainWindow {
    background-color: #0f172a;
    color: #f8fafc;
}
QWidget {
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #f8fafc;
}
QTabWidget::pane {
    border: 1px solid #1e293b;
    background: #0f172a;
    border-radius: 8px;
}
QTabBar::tab {
    background: #1e293b;
    color: #94a3b8;
    padding: 10px 20px;
    border-top-left-radius: 8px;
    border-top-right-radius: 8px;
    font-weight: bold;
    margin-right: 4px;
}
QTabBar::tab:selected {
    background: #38bdf8;
    color: #0f172a;
}
QListWidget {
    background-color: #1e293b;
    border: 1px solid #334155;
    border-radius: 8px;
    padding: 6px;
    font-size: 13px;
}
QListWidget::item {
    padding: 8px;
    border-radius: 4px;
    margin-bottom: 4px;
    background-color: #0f172a;
}
QListWidget::item:selected {
    background-color: #38bdf8;
    color: #0f172a;
}
QPushButton {
    background-color: #38bdf8;
    color: #0f172a;
    border: none;
    border-radius: 6px;
    padding: 10px 16px;
    font-weight: bold;
    font-size: 13px;
}
QPushButton:hover {
    background-color: #7dd3fc;
}
QPushButton:pressed {
    background-color: #0284c7;
}
QPushButton#danger-btn {
    background-color: #f43f5e;
    color: #ffffff;
}
QPushButton#danger-btn:hover {
    background-color: #fb7185;
}
QLineEdit {
    background-color: #1e293b;
    border: 1px solid #334155;
    border-radius: 6px;
    padding: 8px 12px;
    color: #f8fafc;
    font-size: 13px;
}
QLineEdit:focus {
    border: 1px solid #38bdf8;
}
QLabel {
    font-size: 13px;
}
"""
