import json
import os
import threading
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DATA_FILE = DATA_DIR / "phantomtrace.json"
_lock = threading.Lock()

def _read() -> dict:
    if not DATA_FILE.exists():
        return {"investigations": [], "evidence": [], "events": [], "custody": [], "logs": []}
    try:
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"investigations": [], "evidence": [], "events": [], "custody": [], "logs": []}

def _write(data: dict) -> None:
    DATA_FILE.write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")

class Store:
    def __init__(self):
        self.mongo = None
        uri = os.getenv("MONGODB_URI", "").strip()
        if uri:
            try:
                from pymongo import MongoClient
                client = MongoClient(uri, serverSelectionTimeoutMS=1200)
                client.admin.command("ping")
                self.mongo = client[os.getenv("MONGODB_DATABASE", "phantomtrace")]
            except Exception as exc:
                print(f"[PHANTOMTRACE] MongoDB unavailable; using local JSON persistence: {exc}")

    def all(self, collection: str) -> list[dict]:
        if self.mongo is not None:
            return list(self.mongo[collection].find({}, {"_id": 0}))
        with _lock:
            return list(_read().get(collection, []))

    def get(self, collection: str, item_id: str) -> dict | None:
        for item in self.all(collection):
            if item.get("id") == item_id:
                return item
        return None

    def insert(self, collection: str, item: dict) -> dict:
        if self.mongo is not None:
            self.mongo[collection].insert_one(item.copy())
        else:
            with _lock:
                data = _read()
                data.setdefault(collection, []).append(item)
                _write(data)
        return item

    def replace(self, collection: str, item_id: str, item: dict) -> dict | None:
        if self.mongo is not None:
            result = self.mongo[collection].replace_one({"id": item_id}, item.copy())
            return item if result.matched_count else None
        with _lock:
            data = _read()
            rows = data.setdefault(collection, [])
            for i, row in enumerate(rows):
                if row.get("id") == item_id:
                    rows[i] = item
                    _write(data)
                    return item
        return None

    def delete(self, collection: str, item_id: str) -> bool:
        if self.mongo is not None:
            return self.mongo[collection].delete_one({"id": item_id}).deleted_count > 0
        with _lock:
            data = _read()
            rows = data.setdefault(collection, [])
            new_rows = [r for r in rows if r.get("id") != item_id]
            changed = len(new_rows) != len(rows)
            data[collection] = new_rows
            _write(data)
            return changed

store = Store()
