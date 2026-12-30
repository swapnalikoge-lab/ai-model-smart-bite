# SmartBite

SmartBite is a complete beginner-friendly food ordering website built with HTML, CSS, vanilla JavaScript, FastAPI and Google's Gen AI SDK. It includes a responsive menu, shopping cart, simulated checkout and a Gemini-powered menu assistant.

## Features

- Responsive food menu with category filters and search
- Shopping cart with quantity controls and removal
- Backend-calculated checkout totals
- Structured Gemini 3.1 Flash-Lite assistant
- Menu-only AI recommendations with backend validation
- Input and output limits
- Per-IP one-minute and daily AI rate limits
- Safe fallback messages for missing credentials or provider failures

## Project structure

```text
smartbite/
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── ai_service.py
│   ├── rate_limiter.py
│   ├── schemas.py
│   ├── menu_service.py
│   └── order_service.py
├── data/menu.json
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   ├── js/cart.js
│   └── js/ai-chat.js
├── tests/test_api.py
├── .env.example
└── README.md
```

## Setup

1. Create a virtual environment:

```bash
cd smartbite
python -m venv .venv
.venv\Scripts\activate
pip install -r backend\requirements.txt
```

2. Copy `.env.example` to `.env`.

3. Obtain a Gemini API key from Google AI Studio, then set:

```env
GEMINI_API_KEY=your_real_api_key
GEMINI_MODEL=gemini-3.1-flash-lite-preview
```

`GEMINI_MODEL` remains configurable. You may update it if Google changes model availability. Do not commit `.env`.

## Run

Start the FastAPI server:

```bash
cd smartbite
uvicorn backend.main:app --reload
```

Open `http://127.0.0.1:8000` in a browser.

API documentation is available at `http://127.0.0.1:8000/docs`.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health status |
| GET | `/api/menu` | Available menu products |
| GET | `/api/menu/{item_id}` | One menu product |
| POST | `/api/ai/chat` | Menu-based Gemini assistant |
| POST | `/api/orders` | Validate and simulate an order |

Example AI request:

```json
{"message":"Suggest vegetarian food under ₹200"}
```

Example order request:

```json
{
  "customer_name": "Asha Patel",
  "phone": "9876543210",
  "address": "42 Market Road",
  "items": [{"id": 1, "quantity": 2}, {"id": 12, "quantity": 1}]
}
```

## AI safety and limits

- User messages are limited to 500 characters.
- Gemini output is limited to 300 tokens by default.
- The backend sends only a compact available-menu context.
- The AI must return structured JSON.
- Every recommendation ID, name and price is checked against `data/menu.json`.
- Product details are replaced with trusted backend menu data.
- Invalid or unknown recommendations are rejected safely.
- API credentials never enter frontend code.
- The AI assistant uses an in-memory limit of 10 requests per minute and 100 per day per IP.

The in-memory limiter resets whenever the server restarts and is not suitable for multi-worker or distributed production deployments. Use Redis or another shared store for production.

## Tests

Run all tests from the project parent:

```bash
pytest -q smartbite/tests
```

The tests cover the menu, item lookup, AI missing-key fallback, empty and oversized messages, rate limiting, invalid orders and backend total calculations.
