const categories = ["All", "Pizza", "Burger", "Indian Food", "Beverages", "Desserts", "Healthy Food"];
let selectedCategory = "All";

function escapeHtml(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function getFoodEmoji(category) {
  const emoji = {
    "Pizza": "🍕",
    "Burger": "🍔",
    "Indian Food": "🍛",
    "Beverages": "🥤",
    "Desserts": "🍰",
    "Healthy Food": "🥗",
  };
  return emoji[category] || "🍽️";
}

async function loadMenu() {
  try {
    const response = await fetch("/api/menu");
    if (!response.ok) throw new Error("Menu unavailable");
    cartState.menu = await response.json();
    renderCategories();
    renderMenu();
  } catch (error) {
    document.getElementById("foodGrid").innerHTML =
      '<p class="empty-state">The menu could not be loaded. Please refresh the page.</p>';
  }
}

function renderCategories() {
  const container = document.getElementById("categories");
  container.innerHTML = "";
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `category-button ${category === selectedCategory ? "active" : ""}`;
    button.textContent = category;
    button.addEventListener("click", () => {
      selectedCategory = category;
      renderCategories();
      renderMenu();
    });
    container.appendChild(button);
  });
}

function renderMenu() {
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const filtered = cartState.menu.filter((item) => {
    const inCategory = selectedCategory === "All" || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search);
    return inCategory && matchesSearch;
  });

  const grid = document.getElementById("foodGrid");
  grid.innerHTML = "";
  document.getElementById("emptyState").hidden = filtered.length !== 0;

  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "food-card";
    card.innerHTML = `
      <div class="food-image-wrap">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}"
             onerror="this.style.display='none';this.parentElement.textContent='${getFoodEmoji(item.category)}';this.parentElement.style.fontSize='82px'">
      </div>
      <div class="food-card-body">
        <div class="food-card-top">
          <h3>${escapeHtml(item.name)}</h3>
          <span class="food-price">${formatPrice(item.price)}</span>
        </div>
        <p class="food-description">${escapeHtml(item.description)}</p>
        <div class="food-meta">
          <span class="category-label">${escapeHtml(item.category)}</span>
          <button class="add-button" type="button" aria-label="Add ${escapeHtml(item.name)} to cart">+</button>
        </div>
      </div>
    `;
    card.querySelector(".add-button").addEventListener("click", () => addToCart(item.id));
    grid.appendChild(card);
  });
}

document.getElementById("searchInput").addEventListener("input", renderMenu);
document.getElementById("cartButton").addEventListener("click", openCart);
document.getElementById("closeCart").addEventListener("click", closeCart);
document.getElementById("checkoutButton").addEventListener("click", openCheckout);
document.getElementById("closeCheckout").addEventListener("click", closeCheckout);
document.getElementById("overlay").addEventListener("click", () => {
  closeCart();
  closeCheckout();
});
document.getElementById("chatFab").addEventListener("click", openChat);
document.getElementById("heroAiButton").addEventListener("click", openChat);
document.getElementById("closeChat").addEventListener("click", closeChat);
document.getElementById("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("chatInput");
  sendChatMessage(input.value);
  input.value = "";
});
document.querySelectorAll(".quick-prompts button").forEach((button) => {
  button.addEventListener("click", () => sendChatMessage(button.dataset.prompt));
});

document.getElementById("checkoutForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const items = [];
  cartState.items.forEach((quantity, id) => items.push({ id, quantity }));

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: formData.get("customer_name"),
        phone: formData.get("phone"),
        address: formData.get("address"),
        items,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not place your order.");

    const modal = document.getElementById("checkoutModal");
    modal.innerHTML = `
      <div class="checkout-header">
        <h2>Order confirmed</h2>
      </div>
      <div style="padding:28px;text-align:center">
        <div style="font-size:44px">✓</div>
        <h3>${escapeHtml(data.message)}</h3>
        <p>Order ID: <strong>${escapeHtml(data.order_id)}</strong></p>
        <p>Total: <strong>${formatPrice(data.total)}</strong></p>
        <button class="primary-button" id="finishOrder" type="button">Continue</button>
      </div>
    `;
    cartState.items.clear();
    renderCart();
    document.getElementById("finishOrder").addEventListener("click", () => {
      closeCheckout();
      window.location.reload();
    });
  } catch (error) {
    alert(error.message);
  }
});

loadMenu();
