import { createStorage } from "./storage.js";
import { initializeRouter } from "./router.js";
import { renderErrorState, renderLoadingState } from "./ui.js";

const content = document.querySelector("#page-content");
if (content) renderLoadingState(content);

try {
  const storage = createStorage();
  const state = storage.load();
  initializeRouter({
    state,
    saveState(nextState) {
      storage.save(nextState);
    },
    parseImport(input) {
      return storage.parseImport(input);
    },
    clearData() {
      return storage.clear();
    }
  });
} catch (error) {
  if (content) {
    const message = error instanceof Error
      ? error.message
      : "LifyTrack kan de lokale gegevens niet laden. Controleer de browseropslag en laad de pagina opnieuw.";
    renderErrorState(content, message);
  }
}
