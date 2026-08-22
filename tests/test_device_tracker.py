# tests/test_device_tracker.py
import unittest
from desktop.core.device_tracker import DeviceTimeTracker

class TestDeviceTracker(unittest.TestCase):
    def test_browser_detection(self):
        tracker = DeviceTimeTracker()
        self.assertTrue(tracker.is_browser_process("chrome.exe"))
        self.assertTrue(tracker.is_browser_process("msedge.exe"))
        self.assertFalse(tracker.is_browser_process("code.exe"))
        self.assertFalse(tracker.is_browser_process("proteus.exe"))

if __name__ == '__main__':
    unittest.main()
