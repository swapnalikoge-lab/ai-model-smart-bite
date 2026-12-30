import json
from threading import RLock
from typing import Optional

from .config import settings


class MenuService:
    def __init__(self, menu_path: Optional[str] = None):
        self.menu_path = str(menu_path) if menu_path else str(settings.MENU_PATH)
        self._lock = RLock()
        self._menu = self._load_menu()
        self._by_id = {int(item["id"]): item for item in self._menu}

    def _load_menu(self):
        with open(self.menu_path, "r", encoding="utf-8") as file:
            menu = json.load(file)
        if not isinstance(menu, list):
            raise ValueError("Menu JSON must contain a list")
        return menu

    def get_all(self):
        with self._lock:
            return [dict(item) for item in self._menu if item.get("available", False)]

    def get_by_id(self, item_id: int):
        with self._lock:
            item = self._by_id.get(item_id)
            return dict(item) if item and item.get("available", False) else None

    def validate_order_item(self, item_id: int, quantity: int):
        item = self.get_by_id(item_id)
        if item is None:
            return None
        return item


menu_service = MenuService()
