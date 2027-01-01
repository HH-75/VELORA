function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createEmptyState(message, className = "") {
  const state = createElement("p", ["state-message", "state-empty", className].filter(Boolean).join(" "), message);
  state.setAttribute("role", "status");
  return state;
}

export function createErrorState(message, className = "") {
  const state = createElement("p", ["state-message", "state-error", className].filter(Boolean).join(" "), message);
  state.setAttribute("role", "alert");
  return state;
}

export function renderLoadingState(content, message = "LifyTrack wordt geladen.") {
  content.setAttribute("aria-busy", "true");
  const state = createElement("p", "state-message state-loading", message);
  state.setAttribute("role", "status");
  state.setAttribute("aria-live", "polite");
  content.replaceChildren(state);
}

export function renderErrorState(content, message) {
  content.setAttribute("aria-busy", "false");
  content.replaceChildren(createErrorState(message));
}

export function requestConfirmation({ title, message, confirmLabel = "Bevestigen", cancelLabel = "Annuleren" }) {
  const dialog = document.createElement("dialog");
  dialog.className = "confirmation-dialog";
  dialog.setAttribute("aria-labelledby", "confirmation-title");
  dialog.setAttribute("aria-describedby", "confirmation-message");

  const form = document.createElement("form");
  form.method = "dialog";
  const heading = createElement("h2", "confirmation-title", title);
  heading.id = "confirmation-title";
  const copy = createElement("p", "confirmation-message", message);
  copy.id = "confirmation-message";
  const actions = createElement("div", "confirmation-actions");
  const cancel = createElement("button", "task-button task-button-secondary", cancelLabel);
  cancel.type = "submit";
  cancel.value = "cancel";
  const confirm = createElement("button", "task-button task-button-danger", confirmLabel);
  confirm.type = "submit";
  confirm.value = "confirm";
  actions.append(cancel, confirm);
  form.append(heading, copy, actions);
  dialog.append(form);

  if (typeof dialog.showModal !== "function") {
    return Promise.resolve(window.confirm(title + "\n\n" + message));
  }

  return new Promise((resolve) => {
    dialog.addEventListener("close", () => {
      const accepted = dialog.returnValue === "confirm";
      dialog.remove();
      resolve(accepted);
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
}

function createPlaceholder(route) {
  const section = document.createElement("section");
  section.className = "placeholder-card";
  section.setAttribute("aria-labelledby", "placeholder-title");

  const symbol = createElement("div", "placeholder-symbol", route.symbol);
  symbol.setAttribute("aria-hidden", "true");

  const copy = createElement("div");
  const eyebrow = createElement("p", "eyebrow", "BINNENKORT BESCHIKBAAR");
  const heading = createElement("h2", "", `${route.title} wordt voorbereid`);
  heading.id = "placeholder-title";
  const message = createElement("p", "placeholder-copy", "Deze sectie is nog niet beschikbaar. Je bestaande gegevens blijven behouden.");

  copy.append(eyebrow, heading, message);
  section.append(symbol, copy);
  return section;
}

export function renderRoute(route) {
  document.querySelector(".finance-header-toolbar")?.remove();
  document.querySelector(".notes-header-toolbar")?.remove();
  document.querySelector(".goals-header-toolbar")?.remove();
  const title = document.querySelector("#page-title");
  const subtitle = document.querySelector("#page-subtitle");
  const content = document.querySelector("#page-content");

  if (!title || !subtitle || !content) {
    return;
  }

  title.textContent = route.title;
  subtitle.textContent = route.subtitle;
  content.setAttribute("aria-busy", "false");
  content.replaceChildren(createPlaceholder(route));
}
