import { renderRoute } from "./ui.js";
import { renderDashboard } from "./pages/dashboard.js";
import { renderTasks } from "./pages/tasks.js";
import { renderNotes } from "./pages/notes.js";
import { renderFinances } from "./pages/finances.js";
import { renderCalendar } from "./pages/calendar.js";
import { renderSettings } from "./pages/settings.js";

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
  calendar: {
    title: "Kalender",
    subtitle: "Bekijk je planning op datum.",
    symbol: "▦"
  },
  notes: {
    title: "Notities",
    subtitle: "Bewaar je notities en ideeën.",
    symbol: "▤"
  },
  finances: {
    title: "Financiën",
    subtitle: "Volg je inkomsten en uitgaven.",
    symbol: "€"
  },
  budgets: {
    title: "Budgetten",
    subtitle: "Houd overzicht over je maandbudgetten.",
    symbol: "◫"
  },
  goals: {
    title: "Doelen",
    subtitle: "Volg je doelen en voortgang.",
    symbol: "◎"
  },
  statistics: {
    title: "Statistieken",
    subtitle: "Bekijk inzichten uit je eigen gegevens.",
    symbol: "▥"
  },
  settings: {
    title: "Instellingen",
    subtitle: "Pas Velora aan en beheer je lokale gegevens.",
    symbol: "⚙"
  }
};

const pageRenderers = {
  dashboard: renderDashboard,
  tasks: renderTasks,
  calendar: renderCalendar,
  notes: renderNotes,
  finances: renderFinances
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

function renderCurrentRoute(state, persistState, options, shouldFocus = false) {
  const routeKey = getRouteKey(window.location.hash);
  const route = routes[routeKey];
  updateNavigation(routeKey);
  closeMobileNavigation();
  document.documentElement.dataset.density = state.settings.density;
  renderRoute(route);

  if (routeKey === "settings") {
    renderSettings(state, persistState, options);
  } else {
    const query = window.location.hash.split("?")[1] ?? "";
    const taskId = routeKey === "tasks" ? new URLSearchParams(query).get("edit") : null;
    pageRenderers[routeKey]?.(state, persistState, taskId);
  }

  if (shouldFocus) document.querySelector("#page-content")?.focus();
}

export function initializeRouter({ state, saveState, parseImport, clearData }) {
  let currentState = state;
  const persistState = (nextState) => {
    saveState(nextState);
    currentState = nextState;
  };
  const clearCurrentData = () => {
    const result = clearData();
    currentState = result.state;
    return result;
  };
  const settingsOptions = { parseImport, clearData: clearCurrentData };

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

  window.addEventListener("hashchange", () => renderCurrentRoute(currentState, persistState, settingsOptions, true));
  renderCurrentRoute(currentState, persistState, settingsOptions);
}
