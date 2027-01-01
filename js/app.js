import { createStorage } from "./storage.js";
import { createMemoryGameStorage } from "./memoryGameStorage.js";
import { createReactionChallengeStorage } from "./reactionChallengeStorage.js";
import { createDailyPuzzleStorage } from "./dailyPuzzleStorage.js";
import { createLifyTrackBackup, parseLifyTrackBackup } from "./backup.js";
import { initializeRouter } from "./router.js";
import { renderErrorState, renderLoadingState } from "./ui.js";

const content = document.querySelector("#page-content");
if (content) renderLoadingState(content);

try {
  const storage = createStorage();
  const gameStorage = {
    memory: createMemoryGameStorage(),
    reaction: createReactionChallengeStorage(),
    dailyPuzzle: createDailyPuzzleStorage()
  };
  const state = storage.load();
  initializeRouter({
    state,
    gameStorage,
    saveState(nextState) {
      storage.save(nextState);
    },
    parseImport(input) {
      return parseLifyTrackBackup(input, (productivity) => storage.parseImport(productivity));
    },
    createBackup(currentState) {
      const miniGames = Object.fromEntries(
        Object.entries(gameStorage).map(([key, gameRecords]) => [key, gameRecords.load()])
      );
      return createLifyTrackBackup(currentState, miniGames);
    },
    clearData() {
      const result = storage.clear();
      const cleanupMessages = [result.cleanupError?.message].filter(Boolean);
      for (const gameRecords of Object.values(gameStorage)) {
        try {
          gameRecords.clear();
        } catch (error) {
          cleanupMessages.push(error instanceof Error
            ? error.message
            : "Een of meer Mini Games-records konden niet worden verwijderd.");
        }
      }
      return cleanupMessages.length > 0
        ? { state: result.state, cleanupError: new Error(cleanupMessages.join(" ")) }
        : result;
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
