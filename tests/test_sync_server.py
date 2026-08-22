# tests/test_sync_server.py
import unittest
import asyncio
from desktop.core.sync_server import ExtensionSyncServer

class TestSyncServer(unittest.TestCase):
    def test_server_init(self):
        server = ExtensionSyncServer(port=9876)
        self.assertEqual(server.port, 9876)
        self.assertEqual(len(server.clients), 0)

if __name__ == '__main__':
    unittest.main()
