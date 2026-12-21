import { renderRoute } from "./ui.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderTasks } from "./pages/tasks.js";
import { renderNotes } from "./pages/notes.js";
import { renderFinances } from "./pages/finances.js";

export const routes = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Een rustig overzicht van je dagelijkse planning.",
    symbol: "✦"
  },
  tasks: {
    title: "Taken",
    subtitle: "Een plek voor je taken en planning.",
    symbol: "✓"
  },
  notes: {
    title: "Notities",
    subtitle: "Ruimte voor notities en ideeën.",
    symbol: "▤"
  },
  finances: {
    title: "Financiën",
    subtitle: "Een overzicht van je financiële planning.",
    symbol: "€"
  }
};

export function getRouteKey(hash = "") {
  const routeKey = hash.replace(/^#\/?/, "");
  return Object.hasOwn(routes, routeKey) ? routeKey : "dashboard";
}

function updateNavigation(activeRoute) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    const isActive = link.dataset.route === activeRoute;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function renderCurrentRoute(state, persistState) {
  const routeKey = getRouteKey(window.location.hash);
  updateNavigation(routeKey);
  if (routeKey === "dashboard") {
    renderRoute(routes.dashboard);
    renderDashboard(state, persistState);
  } else if (routeKey === "tasks") {
    renderRoute(routes.tasks);
    renderTasks(state, persistState);
  } else if (routeKey === "notes") {
    renderRoute(routes.notes);
    renderNotes(state, persistState);
  } else if (routeKey === "finances") {
    renderRoute(routes.finances);
    renderFinances(state, persistState);
  } else {
    renderRoute(routes[routeKey]);
  }
}

export function initializeRouter({ state, saveState }) {
  let currentState = state;
  const persistState = (nextState) => {
    saveState(nextState);
    currentState = nextState;
  };

  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/dashboard");
  }

  window.addEventListener("hashchange", () => renderCurrentRoute(currentState, persistState));
  renderCurrentRoute(currentState, persistState);
}
