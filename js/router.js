import { renderRoute } from "./ui.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderTasks } from "./pages/tasks.js";
import { renderNotes } from "./pages/notes.js";
import { renderFinances } from "./pages/finances.js";
import { renderGoals } from "./pages/goals.js";
import { renderSettings } from "./pages/settings.js";
import { renderMiniGames } from "./pages/miniGames.js";
import { applyLifyTrackImport } from "./backup.js";

export const routes = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Een rustig overzicht van je dagelijkse planning.",
    symbol: "✦"
  },
  tasks: {
    title: "Taken",
    subtitle: "Plan en volg je taken.",
    symbol: "✓"
  },
  notes: {
    title: "Notities",
    subtitle: "Bewaar ideeën, belangrijke info en plannen op één plek.",
    symbol: "▤"
  },
  finances: {
    title: "Financiën",
    subtitle: "Volg je inkomsten, uitgaven en budgetten.",
    symbol: "€"
  },
  goals: {
    title: "Doelen & Voortgang",
    subtitle: "Stel je doelen, volg je voortgang en bereik je ambities.",
    symbol: "◎"
  },
  "mini-games": {
    title: "Mini Games",
    subtitle: "Neem een korte pauze, speel een spelletje en laad je focus weer op.",
    symbol: "♧"
  },
  settings: {
    title: "Instellingen",
    subtitle: "Pas LifyTrack aan en beheer je lokale gegevens.",
    symbol: "⚙"
  }
};

const pageRenderers = {
  dashboard: renderDashboard,
  tasks: renderTasks,
  notes: renderNotes,
  finances: renderFinances,
  goals: renderGoals,
  "mini-games": renderMiniGames
};

export function getRouteKey(hash = "") {
  const routeKey = hash.replace(/^#\/?/, "").split("?")[0];
  return Object.hasOwn(routes, routeKey) ? routeKey : "dashboard";
}

function updateNavigation(activeRoute) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    const isActive = link.dataset.route === activeRoute;
    link.classList.toggle("is-active", isActive);

    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function closeMobileNavigation({ focusToggle = false } = {}) {
  const panel = document.querySelector("#navigation-panel");
  const toggle = document.querySelector("#navigation-toggle");
  panel?.classList.remove("is-open");
  toggle?.setAttribute("aria-expanded", "false");
  if (focusToggle) toggle?.focus();
}

function renderCurrentRoute(state, persistState, options, gameStorage, shouldFocus = false) {
  const routeKey = getRouteKey(window.location.hash);
  const route = routes[routeKey];
  updateNavigation(routeKey);
  closeMobileNavigation();
  document.documentElement.dataset.density = state.settings.density;
  renderRoute(route);

  let cleanup = null;
  if (routeKey === "settings") {
    renderSettings(state, persistState, options);
  } else if (routeKey === "mini-games") {
    cleanup = pageRenderers[routeKey]?.(gameStorage);
  } else {
    const query = window.location.hash.split("?")[1] ?? "";
    const taskId = routeKey === "tasks" ? new URLSearchParams(query).get("edit") : null;
    pageRenderers[routeKey]?.(state, persistState, taskId);
  }

  if (shouldFocus) document.querySelector("#page-content")?.focus();
  return typeof cleanup === "function" ? cleanup : () => {};
}

export function initializeRouter({ state, saveState, parseImport, createBackup, clearData, gameStorage }) {
  let currentState = state;
  let cleanupCurrentPage = () => {};
  const persistState = (nextState) => {
    saveState(nextState);
    currentState = nextState;
  };
  const clearCurrentData = () => {
    const result = clearData();
    currentState = result.state;
    return result;
  };
  const settingsOptions = {
    parseImport,
    clearData: clearCurrentData,
    createBackup: () => createBackup(currentState),
    saveImport(imported) {
      const nextState = applyLifyTrackImport(imported, {
        saveProductivity: persistState,
        gameStorage
      });
      currentState = nextState;
      return nextState;
    }
  };
  const renderCurrent = (shouldFocus = false) => {
    cleanupCurrentPage();
    cleanupCurrentPage = renderCurrentRoute(
      currentState,
      persistState,
      settingsOptions,
      gameStorage,
      shouldFocus
    );
  };

  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/dashboard");
  }

  const toggle = document.querySelector("#navigation-toggle");
  const panel = document.querySelector("#navigation-panel");
  toggle?.addEventListener("click", () => {
    const isOpen = panel?.classList.toggle("is-open") ?? false;
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  panel?.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-route]");
    if (link?.hash === window.location.hash) {
      closeMobileNavigation();
      document.querySelector("#page-content")?.focus();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel?.classList.contains("is-open")) {
      closeMobileNavigation({ focusToggle: true });
    }
  });

  window.addEventListener("hashchange", () => renderCurrent(true));
  renderCurrent();
}
