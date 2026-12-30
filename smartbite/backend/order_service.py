import uuid
from typing import Dict, List

from .menu_service import menu_service


def create_order(customer_name: str, phone: str, address: str, items: List[Dict]) -> Dict:
    order_items = []
    total = 0.0

    for item in items:
        menu_item = menu_service.validate_order_item(item["id"], item["quantity"])
        if menu_item is None:
            raise ValueError(f"Invalid or unavailable product ID: {item['id']}")
        line_total = round(float(menu_item["price"]) * item["quantity"], 2)
        total += line_total
        order_items.append({
            "id": menu_item["id"],
            "name": menu_item["name"],
            "price": menu_item["price"],
            "quantity": item["quantity"],
            "line_total": line_total,
        })

    total = round(total, 2)
    return {
        "order_id": f"SB-{uuid.uuid4().hex[:8].upper()}",
        "customer_name": customer_name,
        "phone": phone,
        "address": address,
        "items": order_items,
        "total": total,
        "status": "confirmed",
        "message": "Thank you! Your simulated order has been placed successfully.",
    }
