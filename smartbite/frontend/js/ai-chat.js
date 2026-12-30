const chatWindow = () => document.getElementById("chatWindow");

function openChat() {
  chatWindow().classList.add("open");
  document.getElementById("chatFab").style.display = "none";
  document.getElementById("chatInput").focus();
}

function closeChat() {
  chatWindow().classList.remove("open");
  document.getElementById("chatFab").style.display = "grid";
}

function appendChatMessage(text, isUser = false) {
  const messages = document.getElementById("chatMessages");
  const message = document.createElement("div");
  message.className = `chat-message ${isUser ? "user-message" : "ai-message"}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
  return message;
}

async function sendChatMessage(message) {
  const cleaned = message.trim();
  if (!cleaned) return;
  appendChatMessage(cleaned, true);

  const loading = document.createElement("div");
  loading.className = "chat-message ai-message chat-loading";
  loading.textContent = "SmartBite AI is thinking...";
  const messages = document.getElementById("chatMessages");
  messages.appendChild(loading);
  messages.scrollTop = messages.scrollHeight;

  try {
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: cleaned }),
    });
    const data = await response.json();
    loading.remove();
    if (!response.ok) {
      appendChatMessage(data.detail || "Sorry, I could not process that request.");
      return;
    }
    appendChatMessage(data.message);

    if (data.recommended_items && data.recommended_items.length) {
      const names = data.recommended_items
        .map((item) => `${item.name} — ${formatPrice(item.price)}`)
        .join("\n");
      appendChatMessage(names);
    }
  } catch (error) {
    loading.remove();
    appendChatMessage("Sorry, our AI food assistant is temporarily unavailable. Please browse our menu to choose your food.");
  }
}
