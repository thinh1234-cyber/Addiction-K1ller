# tests/test_config.py
import unittest
import tempfile
from pathlib import Path
from desktop.config import AppConfig

class TestAppConfig(unittest.TestCase):
    def test_user_app_management(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            cfg_file = Path(tmp_dir) / "config.json"
            config = AppConfig(config_file=cfg_file)
            self.assertEqual(config.blocked_apps, [])

            config.add_blocked_app("GenshinImpact.exe")
            self.assertIn("genshinimpact.exe", config.blocked_apps)
            self.assertTrue(cfg_file.exists())

if __name__ == '__main__':
    unittest.main()
