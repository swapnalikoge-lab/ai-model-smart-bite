from typing import List
from pydantic import BaseModel, Field, field_validator


class Product(BaseModel):
    id: int
    name: str
    description: str
    price: float
    category: str
    vegetarian: bool
    spicy: bool
    available: bool
    image: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str):
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty")
        return cleaned


class RecommendedItem(BaseModel):
    id: int
    name: str
    price: float


class AIChatResponse(BaseModel):
    message: str
    recommended_items: List[RecommendedItem] = Field(default_factory=list)


class CartItem(BaseModel):
    id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=20)


class OrderRequest(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=20)
    address: str = Field(min_length=5, max_length=300)
    items: List[CartItem] = Field(min_length=1)

    @field_validator("customer_name", "phone", "address")
    @classmethod
    def strip_text(cls, value: str):
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Text fields cannot be empty")
        return cleaned
