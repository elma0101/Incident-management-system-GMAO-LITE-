from typing import List, Dict, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime


class NotificationManager:
    """Manages WebSocket connections and broadcasts notifications."""
    def __init__(self) -> None:
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def send_to(self, websocket: WebSocket, message: Dict[str, Any]) -> None:
        await websocket.send_json(message)

    async def broadcast(self, message: Dict[str, Any]) -> None:
        stale: List[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                stale.append(connection)
        for s in stale:
            self.disconnect(s)


manager = NotificationManager()


def build_task_notification(
    *,
    event: str,
    task: Dict[str, Any]
) -> Dict[str, Any]:
    """Create a normalized notification payload for tasks."""
    return {
        "event": event,  # e.g., task.urgent.created, task.urgent.updated
        "timestamp": datetime.utcnow().isoformat(),
        "data": {
            "id": task.get("id"),
            "title": task.get("title"),
            "equipment_name": task.get("equipment_name"),
            "priority": task.get("priority"),
            "status": task.get("status"),
            "is_urgent": task.get("is_urgent", False),
            "scheduled_date": task.get("scheduled_date"),
        }
    }



