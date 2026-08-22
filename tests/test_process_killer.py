# tests/test_process_killer.py
import unittest
from desktop.core.process_killer import ProcessKiller

class TestProcessKiller(unittest.TestCase):
    def test_process_matching_and_notification(self):
        killer = ProcessKiller(["league of legends.exe", "tiktok.exe"])
        self.assertTrue(killer.should_block("League of Legends.exe"))
        self.assertTrue(killer.should_block("tiktok.exe"))
        self.assertFalse(killer.should_block("chrome.exe"))

        msg = killer.format_popup_message("TikTok.exe")
        self.assertIn("TikTok.exe", msg)
        self.assertIn("Addiction K1ller", msg)

if __name__ == '__main__':
    unittest.main()
