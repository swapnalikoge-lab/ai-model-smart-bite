import json
from types import SimpleNamespace

from fastapi.testclient import TestClient

from smartbite.backend.main import app


client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_menu_returns_available_products():
    response = client.get("/api/menu")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 15
    assert all(item["available"] for item in data)


def test_individual_menu_item():
    response = client.get("/api/menu/1")
    assert response.status_code == 200
    assert response.json()["name"] == "Veg Burger"


def test_missing_menu_item():
    assert client.get("/api/menu/999").status_code == 404


def test_empty_ai_message_is_rejected():
    response = client.post("/api/ai/chat", json={"message": "   "})
    assert response.status_code == 422


def test_ai_message_over_limit_is_rejected():
    response = client.post("/api/ai/chat", json={"message": "x" * 501})
    assert response.status_code == 422


def test_invalid_order_product_is_rejected():
    response = client.post("/api/orders", json={
        "customer_name": "Test Customer",
        "phone": "9876543210",
        "address": "123 Test Street",
        "items": [{"id": 999, "quantity": 1}],
    })
    assert response.status_code == 400


def test_order_total_is_calculated_backend():
    response = client.post("/api/orders", json={
        "customer_name": "Test Customer",
        "phone": "9876543210",
        "address": "123 Test Street",
        "items": [{"id": 1, "quantity": 2}, {"id": 12, "quantity": 1}],
    })
    assert response.status_code == 201
    data = response.json()
    assert data["total"] == 330
    assert data["order_id"].startswith("SB-")


def test_ai_missing_key_returns_safe_fallback(monkeypatch):
    monkeypatch.setattr("smartbite.backend.ai_service.settings.GEMINI_API_KEY", "")
    response = client.post("/api/ai/chat", json={"message": "Recommend a burger"})
    assert response.status_code == 200
    data = response.json()
    assert data["recommended_items"] == []
    assert "temporarily unavailable" in data["message"]


def test_ai_rate_limit(monkeypatch):
    monkeypatch.setattr(
        "smartbite.backend.main.ai_limiter",
        __import__(
            "smartbite.backend.rate_limiter",
            fromlist=["InMemoryRateLimiter"],
        ).InMemoryRateLimiter(1, 100),
    )
    first = client.post("/api/ai/chat", json={"message": "Pizza"})
    second = client.post("/api/ai/chat", json={"message": "Burger"})
    assert first.status_code in (200, 429)
    assert second.status_code == 429


def test_ai_limits_recommendations_to_avoid_truncated_json(monkeypatch):
    captured = {}
    fake_response = SimpleNamespace(text=json.dumps({
        "message": "Here are some vegetarian choices.",
        "recommended_items": [
            {"id": 1, "name": "Veg Burger", "price": 120},
            {"id": 3, "name": "Spicy Paneer Burger", "price": 165},
        ],
    }))

    class FakeModels:
        def generate_content(self, **kwargs):
            captured["prompt"] = kwargs["contents"]
            return fake_response

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr("smartbite.backend.ai_service.settings.GEMINI_API_KEY", "test-key")
    monkeypatch.setattr("smartbite.backend.ai_service.genai.Client", FakeClient)
    from smartbite.backend.ai_service import chat_with_gemini

    result = chat_with_gemini("Suggest vegetarian food")

    assert "at most 3 products" in captured["prompt"]
    assert [item["id"] for item in result["recommended_items"]] == [1, 3]
