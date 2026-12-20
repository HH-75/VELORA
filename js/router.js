import { renderRoute } from "./ui.js";

const routes = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Een rustig overzicht van je dagelijkse planning.",
    symbol: "✦"
  },
  tasks: {
    title: "Taken & Planning",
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
  },
  goals: {
    title: "Doelen & Voortgang",
    subtitle: "Je doelen en voortgang op één plek.",
    symbol: "◎"
  },
  calendar: {
    title: "Kalender",
    subtitle: "Je planning overzichtelijk op de kalender.",
    symbol: "▦"
  },
  statistics: {
    title: "Statistieken",
    subtitle: "Een overzicht van je voortgang.",
    symbol: "▥"
  },
  settings: {
    title: "Instellingen",
    subtitle: "Voorkeuren voor Velora.",
    symbol: "⚙"
  }
};

function getRouteKey() {
  const routeKey = window.location.hash.replace(/^#\/?/, "");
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

function renderCurrentRoute() {
  const routeKey = getRouteKey();
  updateNavigation(routeKey);
  renderRoute(routes[routeKey]);
}

export function initializeRouter() {
  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/dashboard");
  }

  window.addEventListener("hashchange", renderCurrentRoute);
  renderCurrentRoute();
}
