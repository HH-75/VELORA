import { createStorage } from "./storage.js";
import { initializeRouter } from "./router.js";

try {
  const storage = createStorage();
  const state = storage.load();
  initializeRouter({
    state,
    saveState(nextState) {
      storage.save(nextState);
    }
  });
} catch {
  const content = document.querySelector("#page-content");
  if (content) {
    const message = document.createElement("p");
    message.className = "dashboard-error";
    message.setAttribute("role", "alert");
    message.textContent = "Velora kan de lokale gegevens niet laden. Controleer de browseropslag en laad de pagina opnieuw.";
    content.replaceChildren(message);
  }
}
