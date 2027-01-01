import { createStorage } from "./storage.js";
import { createMemoryGameStorage } from "./memoryGameStorage.js";
import { initializeRouter } from "./router.js";
import { renderErrorState, renderLoadingState } from "./ui.js";

const content = document.querySelector("#page-content");
if (content) renderLoadingState(content);

try {
  const storage = createStorage();
  const memoryGameStorage = createMemoryGameStorage();
  const state = storage.load();
  initializeRouter({
    state,
    memoryGameStorage,
    saveState(nextState) {
      storage.save(nextState);
    },
    parseImport(input) {
      return storage.parseImport(input);
    },
    clearData() {
      const result = storage.clear();
      try {
        memoryGameStorage.clear();
      } catch (error) {
        const cleanupMessages = [
          result.cleanupError?.message,
          error instanceof Error ? error.message : "De spelrecords konden niet worden verwijderd."
        ].filter(Boolean);
        return {
          state: result.state,
          cleanupError: new Error(cleanupMessages.join(" "))
        };
      }
      return result;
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
