from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from .ai_service import chat_with_gemini
from .config import settings
from .menu_service import menu_service
from .order_service import create_order
from .rate_limiter import InMemoryRateLimiter
from .schemas import AIChatResponse, ChatRequest, OrderRequest, Product


app = FastAPI(title="SmartBite API", version="1.0.0")
ai_limiter = InMemoryRateLimiter(
    settings.AI_RATE_LIMIT_PER_MINUTE,
    settings.AI_RATE_LIMIT_PER_DAY,
)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "SmartBite"}


@app.get("/api/menu", response_model=list[Product])
def get_menu():
    return menu_service.get_all()


@app.get("/api/menu/{item_id}", response_model=Product)
def get_menu_item(item_id: int):
    item = menu_service.get_by_id(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return item


@app.post("/api/ai/chat", response_model=AIChatResponse)
async def ai_chat(request: Request, payload: ChatRequest):
    if len(payload.message) > settings.MAX_INPUT_CHARACTERS:
        raise HTTPException(
            status_code=422,
            detail=f"Message exceeds {settings.MAX_INPUT_CHARACTERS} characters",
        )

    client_ip = request.client.host if request.client else "unknown"
    if not ai_limiter.check(client_ip):
        raise HTTPException(
            status_code=429,
            detail="AI request limit exceeded. Please wait before trying again.",
        )

    return chat_with_gemini(payload.message)


@app.post("/api/orders", status_code=status.HTTP_201_CREATED)
def place_order(payload: OrderRequest):
    try:
        return create_order(
            payload.customer_name,
            payload.phone,
            payload.address,
            [item.model_dump() for item in payload.items],
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


base_dir = Path(__file__).resolve().parent.parent
frontend_dir = base_dir / "frontend"
if frontend_dir.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
