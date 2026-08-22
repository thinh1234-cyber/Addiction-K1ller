import asyncio
import json
import websockets

class ExtensionSyncServer:
    def __init__(self, host="127.0.0.1", port=9876, on_message_cb=None):
        self.host = host
        self.port = port
        self.on_message_cb = on_message_cb
        self.clients = set()
        self.server = None

    async def register(self, websocket):
        self.clients.add(websocket)

    async def unregister(self, websocket):
        self.clients.discard(websocket)

    async def handler(self, websocket, path=None):
        await self.register(websocket)
        try:
            async for message in websocket:
                try:
                    data = json.loads(message)
                    if self.on_message_cb:
                        self.on_message_cb(data)
                except Exception:
                    pass
        except Exception:
            pass
        finally:
            await self.unregister(websocket)

    async def start(self):
        self.server = await websockets.serve(self.handler, self.host, self.port)
        print(f"[Addiction K1ller Sync] WebSocket Server listening on ws://{self.host}:{self.port}")

    async def broadcast(self, message_dict):
        if not self.clients:
            return
        payload = json.dumps(message_dict)
        await asyncio.gather(*[client.send(payload) for client in self.clients], return_exceptions=True)
