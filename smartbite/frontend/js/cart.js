const cartState = {
  items: new Map(),
  menu: [],
};

function formatPrice(price) {
  return `₹${Number(price).toLocaleString("en-IN")}`;
}

function openCart() {
  document.getElementById("cartSidebar").classList.add("open");
  document.getElementById("cartSidebar").setAttribute("aria-hidden", "false");
  document.getElementById("overlay").classList.add("show");
}

function closeCart() {
  document.getElementById("cartSidebar").classList.remove("open");
  document.getElementById("cartSidebar").setAttribute("aria-hidden", "true");
  document.getElementById("overlay").classList.remove("show");
}

function getCartTotal() {
  let total = 0;
  cartState.items.forEach((quantity, id) => {
    const product = cartState.menu.find((item) => item.id === id);
    if (product) total += product.price * quantity;
  });
  return Math.round(total * 100) / 100;
}

function addToCart(productId) {
  const quantity = cartState.items.get(productId) || 0;
  cartState.items.set(productId, quantity + 1);
  renderCart();
  openCart();
}

function changeQuantity(productId, change) {
  const quantity = (cartState.items.get(productId) || 0) + change;
  if (quantity <= 0) cartState.items.delete(productId);
  else cartState.items.set(productId, quantity);
  renderCart();
}

function removeCartItem(productId) {
  cartState.items.delete(productId);
  renderCart();
}

function renderCart() {
  const cartItems = document.getElementById("cartItems");
  const cartCount = document.getElementById("cartCount");
  let count = 0;
  cartItems.innerHTML = "";

  cartState.items.forEach((quantity, id) => {
    const product = cartState.menu.find((item) => item.id === id);
    if (!product) return;
    count += quantity;
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div class="cart-thumb">${getFoodEmoji(product.category)}</div>
      <div>
        <strong>${escapeHtml(product.name)}</strong>
        <small>${formatPrice(product.price)}</small>
      </div>
      <div class="quantity-controls">
        <button type="button" aria-label="Decrease ${escapeHtml(product.name)}">−</button>
        <span>${quantity}</span>
        <button type="button" aria-label="Increase ${escapeHtml(product.name)}">+</button>
      </div>
      <button class="remove-item" type="button">Remove</button>
    `;
    const buttons = row.querySelectorAll(".quantity-controls button");
    buttons[0].addEventListener("click", () => changeQuantity(id, -1));
    buttons[1].addEventListener("click", () => changeQuantity(id, 1));
    row.querySelector(".remove-item").addEventListener("click", () => removeCartItem(id));
    cartItems.appendChild(row);
  });

  if (count === 0) {
    cartItems.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
  }
  cartCount.textContent = count;
  const total = formatPrice(getCartTotal());
  document.getElementById("cartTotal").textContent = total;
  document.getElementById("checkoutTotal").textContent = total;
}

function openCheckout() {
  if (cartState.items.size === 0) {
    closeCart();
    alert("Please add at least one item to your cart.");
    return;
  }
  closeCart();
  document.getElementById("checkoutModal").classList.add("open");
  document.getElementById("overlay").classList.add("show");
}

function closeCheckout() {
  document.getElementById("checkoutModal").classList.remove("open");
  document.getElementById("overlay").classList.remove("show");
}
