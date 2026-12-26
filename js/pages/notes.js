import { createNote, deleteNote, updateNote } from "../domain/notes.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setFeedback(feedback, message = "") {
  feedback.textContent = message;
  feedback.hidden = !message;
}

function createNoteForm(state, saveState, editingId, onChange, feedback) {
  const section = createElement("section", "note-panel");
  section.setAttribute("aria-labelledby", "note-form-heading");
  const heading = createElement("h2", "task-panel-title", editingId ? "Notitie aanpassen" : "Nieuwe notitie");
  heading.id = "note-form-heading";

  const form = createElement("form", "note-form");
  form.noValidate = true;
  const titleField = createElement("div", "note-form-field");
  const titleLabel = createElement("label", "", "Titel");
  titleLabel.htmlFor = "note-title";
  const titleInput = createElement("input", "note-input");
  titleInput.id = "note-title";
  titleInput.name = "title";
  titleInput.type = "text";
  titleInput.autocomplete = "off";
  titleInput.required = true;
  titleInput.value = editingId ? state.notes.find((note) => note.id === editingId)?.title ?? "" : "";
  titleField.append(titleLabel, titleInput);

  const bodyField = createElement("div", "note-form-field");
  const bodyLabel = createElement("label", "", "Notitie");
  bodyLabel.htmlFor = "note-body";
  const bodyInput = createElement("textarea", "note-input note-body-input");
  bodyInput.id = "note-body";
  bodyInput.name = "body";
  bodyInput.required = true;
  bodyInput.value = editingId ? state.notes.find((note) => note.id === editingId)?.body ?? "" : "";
  bodyField.append(bodyLabel, bodyInput);

  const actions = createElement("div", "note-form-actions");
  const submitButton = createElement("button", "task-button task-button-primary", editingId ? "Bewaren" : "Notitie toevoegen");
  submitButton.type = "submit";
  actions.append(submitButton);

  if (editingId) {
    const cancelButton = createElement("button", "task-button task-button-secondary", "Annuleren");
    cancelButton.type = "button";
    cancelButton.addEventListener("click", () => {
      onChange(null);
      setFeedback(feedback);
    });
    actions.append(cancelButton);
  }

  form.append(titleField, bodyField, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = { title: titleInput.value, body: bodyInput.value };
    try {
      const notes = editingId
        ? updateNote(state.notes, editingId, values)
        : createNote(state.notes, values);
      const nextState = { ...state, notes };
      saveState(nextState);
      onChange(null, nextState);
    } catch (error) {
      setFeedback(feedback, error.message || "De notitie kon niet worden opgeslagen.");
    }
  });

  section.append(heading, form);
  return section;
}

function createNoteList(state, saveState, onChange) {
  const section = createElement("section", "note-panel");
  section.setAttribute("aria-labelledby", "note-list-heading");
  const heading = createElement("h2", "task-panel-title", "Alle notities");
  heading.id = "note-list-heading";
  section.append(heading);

  const notes = [...state.notes].sort((first, second) => first.title.localeCompare(second.title, "nl"));
  if (notes.length === 0) {
    section.append(createEmptyState("Je hebt nog geen notities. Voeg hierboven je eerste notitie toe.", "note-empty-state"));
    return section;
  }

  const list = createElement("ul", "note-list");
  for (const note of notes) {
    const item = createElement("li", "note-record");
    const content = createElement("div", "note-record-content");
    content.append(createElement("h3", "note-record-title", note.title));
    content.append(createElement("p", "note-text", note.body));

    const actions = createElement("div", "note-actions");
    const editButton = createElement("button", "task-button task-button-secondary", "Bewerken");
    editButton.type = "button";
    editButton.setAttribute("aria-label", "Notitie bewerken: " + note.title);
    editButton.addEventListener("click", () => {
      onChange(note.id);
      document.querySelector("#note-title")?.focus();
    });

    const deleteButton = createElement("button", "task-button task-button-danger", "Verwijderen");
    deleteButton.type = "button";
    deleteButton.setAttribute("aria-label", "Notitie verwijderen: " + note.title);
    deleteButton.addEventListener("click", async () => {
      const confirmed = await requestConfirmation({
        title: "Notitie verwijderen?",
        message: "Deze notitie wordt definitief verwijderd.",
        confirmLabel: "Notitie verwijderen"
      });
      if (!confirmed) return;
      try {
        const nextState = { ...state, notes: deleteNote(state.notes, note.id) };
        saveState(nextState);
        onChange(null, nextState);
      } catch (error) {
        onChange(null, state, error.message || "De notitie kon niet worden verwijderd.");
      }
    });
    actions.append(editButton, deleteButton);
    item.append(content, actions);
    list.append(item);
  }
  section.append(list);
  return section;
}

export function renderNotes(state, saveState) {
  const content = document.querySelector("#page-content");
  if (!content) return;

  state = { ...state, notes: state.notes ?? [] };
  let editingId = null;
  const view = createElement("div", "notes-view");
  const feedback = createElement("p", "note-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const render = (nextState = state, message = "") => {
    state = nextState;
    const editor = createNoteForm(state, saveState, editingId, (nextEditingId, savedState) => {
      editingId = nextEditingId;
      render(savedState ?? state);
    }, feedback);
    const list = createNoteList(state, saveState, (nextEditingId, savedState, errorMessage) => {
      editingId = nextEditingId;
      render(savedState ?? state, errorMessage ?? "");
    });
    view.replaceChildren(feedback, editor, list);
    setFeedback(feedback, message);
  };

  render();
  content.replaceChildren(view);
}
