import {
  createNote,
  createNoteFolder,
  deleteNote,
  deleteNoteFolder,
  getFilteredNotes,
  toggleNotePinned,
  updateNote,
  updateNoteFolder
} from "../domain/notes.js";
import { createEmptyState, requestConfirmation } from "../ui.js";

function createElement(tagName, className = "", text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setFeedback(feedback, message = "") {
  feedback.textContent = message;
  feedback.hidden = !message;
}

function createButton(label, className, action) {
  const button = createElement("button", className, label);
  button.type = "button";
  if (action) button.dataset.action = action;
  return button;
}

function labelIconButton(button, label) {
  button.setAttribute("aria-label", label);
  button.title = label;
}

function createNotesHeaderToolbar(search, onSearch) {
  const toolbar = createElement("div", "notes-header-toolbar");
  const field = createElement("label", "notes-search-field");
  const icon = createElement("span", "notes-search-icon", "⌕");
  icon.setAttribute("aria-hidden", "true");
  const input = createElement("input", "notes-search-input");
  input.type = "search";
  input.id = "notes-search";
  input.name = "search";
  input.placeholder = "Zoeken in notities...";
  input.setAttribute("aria-label", "Zoeken in notities");
  input.value = search;
  input.addEventListener("input", () => onSearch(input.value));
  field.append(icon, input);
  toolbar.append(field);
  return toolbar;
}

function appendInlineMarkdown(parent, text) {
  const expression = /(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let offset = 0;
  for (const match of text.matchAll(expression)) {
    const index = match.index ?? 0;
    if (index > offset) parent.append(document.createTextNode(text.slice(offset, index)));
    const token = match[0];
    let node;
    if (token.startsWith("**")) {
      node = createElement("strong", "", token.slice(2, -2));
    } else if (token.startsWith("__")) {
      node = createElement("u", "", token.slice(2, -2));
    } else if (token.startsWith("*") || token.startsWith("_")) {
      node = createElement("em", "", token.slice(1, -1));
    } else if (token.startsWith("`")) {
      node = createElement("code", "", token.slice(1, -1));
    } else if (/^(?:https?:|mailto:)/i.test(match[3])) {
      node = createElement("a", "", match[2]);
      node.href = match[3];
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    } else {
      node = document.createTextNode(token);
    }
    parent.append(node);
    offset = index + token.length;
  }
  if (offset < text.length) parent.append(document.createTextNode(text.slice(offset)));
}

function renderFormattedContent(container, source, onChecklistChange) {
  container.replaceChildren();
  const lines = source.split(/\r?\n/);
  let activeList = null;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) {
      activeList = null;
      continue;
    }
    const heading = /^(#{1,2})\s+(.+)$/.exec(line);
    const checklist = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    const ordered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (heading) {
      activeList = null;
      const element = createElement(heading[1].length === 1 ? "h3" : "h4", "notes-preview-heading");
      appendInlineMarkdown(element, heading[2]);
      container.append(element);
    } else if (checklist) {
      if (activeList?.tagName !== "UL" || !activeList.classList.contains("notes-checklist")) {
        activeList = createElement("ul", "notes-checklist");
        container.append(activeList);
      }
      const item = createElement("li", "notes-checklist-item");
      const label = createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = checklist[1].toLowerCase() === "x";
      checkbox.disabled = !onChecklistChange;
      checkbox.setAttribute("aria-label", checklist[2] || "Checklistitem");
      checkbox.addEventListener("change", () => onChecklistChange?.(index, checkbox.checked));
      const text = createElement("span");
      appendInlineMarkdown(text, checklist[2]);
      label.append(checkbox, text);
      item.append(label);
      activeList.append(item);
    } else if (bullet || ordered) {
      const listClass = bullet ? "notes-bullet-list" : "notes-ordered-list";
      const tagName = bullet ? "ul" : "ol";
      if (!activeList || activeList.tagName.toLowerCase() !== tagName || activeList.className !== listClass) {
        activeList = createElement(tagName, listClass);
        container.append(activeList);
      }
      const item = createElement("li");
      appendInlineMarkdown(item, (bullet ?? ordered)[1]);
      activeList.append(item);
    } else {
      activeList = null;
      const paragraph = createElement("p");
      appendInlineMarkdown(paragraph, line);
      container.append(paragraph);
    }
  }
  if (!container.childElementCount) container.append(createElement("p", "notes-preview-empty", "Je opgemaakte notitie verschijnt hier."));
}

function insertAtSelection(input, before, after = "", fallback = "tekst") {
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const selected = input.value.slice(start, end) || fallback;
  input.setRangeText(before + selected + after, start, end, "select");
  input.focus();
}

function insertLinkAtSelection(input) {
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const label = input.value.slice(start, end) || "linktekst";
  input.setRangeText(`[${label}](https://voorbeeld.nl)`, start, end, "end");
  const urlStart = start + label.length + 3;
  input.setSelectionRange(urlStart, urlStart + "https://voorbeeld.nl".length);
  input.focus();
}

function prefixCurrentLine(input, prefix) {
  const start = input.selectionStart;
  const lineStart = input.value.lastIndexOf("\n", start - 1) + 1;
  input.setRangeText(prefix, lineStart, lineStart, "end");
  input.focus();
}

function createFormattingToolbar(input, onInput) {
  const toolbar = createElement("div", "notes-format-toolbar");
  toolbar.setAttribute("role", "toolbar");
  toolbar.setAttribute("aria-label", "Tekstopmaak");
  const groups = [
    {
      label: "Tekenopmaak",
      actions: [
        ["Vet", () => insertAtSelection(input, "**", "**")],
        ["Cursief", () => insertAtSelection(input, "*", "*")],
        ["Onderstrepen", () => insertAtSelection(input, "__", "__")]
      ]
    },
    {
      label: "Koppen en lijsten",
      actions: [
        ["Kop 1", () => prefixCurrentLine(input, "# ")],
        ["Kop 2", () => prefixCurrentLine(input, "## ")],
        ["Opsomming", () => prefixCurrentLine(input, "- ")],
        ["Checklist", () => prefixCurrentLine(input, "- [ ] ")]
      ]
    },
    {
      label: "Links",
      actions: [["Link invoegen", () => insertLinkAtSelection(input)]]
    }
  ];
  for (const group of groups) {
    const groupElement = createElement("div", "notes-format-group");
    groupElement.setAttribute("role", "group");
    groupElement.setAttribute("aria-label", group.label);
    for (const [label, insert] of group.actions) {
      const button = createButton(label, "notes-format-button");
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        insert();
        onInput();
      });
      groupElement.append(button);
    }
    toolbar.append(groupElement);
  }
  return toolbar;
}

function createFolderEditor(folder, onSave, onCancel, feedback) {
  const form = createElement("form", "notes-folder-form");
  form.noValidate = true;
  const input = createElement("input", "notes-input");
  input.type = "text";
  input.maxLength = 40;
  input.required = true;
  input.value = folder?.name ?? "";
  input.placeholder = "Naam van de map";
  input.setAttribute("aria-label", "Naam van de map");
  const actions = createElement("div", "notes-folder-form-actions");
  const save = createButton(folder ? "Naam bewaren" : "Map maken", "notes-small-button notes-small-button-primary");
  save.type = "submit";
  actions.append(save, createButton("Annuleren", "notes-small-button", "cancel-folder"));
  actions.lastChild.addEventListener("click", onCancel);
  form.append(input, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    onSave(input.value);
  });
  input.addEventListener("input", () => setFeedback(feedback));
  return form;
}

function createFolderPanel(state, activeFolder, editingFolderId, onFolderSelect, onFolderForm, onFolderSave, onFolderEdit, onFolderDelete, feedback) {
  const panel = createElement("section", "note-panel notes-folders-panel");
  panel.setAttribute("aria-labelledby", "notes-folders-heading");
  const heading = createElement("div", "notes-panel-heading");
  const title = createElement("h2", "task-panel-title", "Mappen");
  title.id = "notes-folders-heading";
  const addFolder = createButton("+", "notes-add-folder", "add-folder");
  labelIconButton(addFolder, "Map toevoegen");
  addFolder.addEventListener("click", () => onFolderForm("new"));
  heading.append(title, addFolder);
  panel.append(heading);
  if (editingFolderId === "new") {
    panel.append(createFolderEditor(null, onFolderSave, () => onFolderForm(null), feedback));
  }
  const list = createElement("ul", "notes-folder-list");
  const entries = [
    { id: "all", name: "Alle notities", symbol: "▤" },
    { id: "pinned", name: "Gepind", symbol: "⌑" },
    ...state.noteFolders.map((folder) => ({ ...folder, symbol: "▰" }))
  ];
  for (const folder of entries) {
    const item = createElement("li", "notes-folder-item");
    const row = createElement("div", "notes-folder-row");
    const select = createButton("", "notes-folder-select");
    select.classList.toggle("is-active", activeFolder === folder.id);
    if (activeFolder === folder.id) select.setAttribute("aria-current", "page");
    select.setAttribute("aria-label", "Toon map: " + folder.name);
    const symbol = createElement("span", "notes-folder-symbol", folder.symbol);
    const label = createElement("span", "notes-folder-name", folder.name);
    const count = folder.id === "pinned"
      ? state.notes.filter((note) => note.isPinned).length
      : folder.id === "all" ? state.notes.length : state.notes.filter((note) => note.folderId === folder.id).length;
    select.append(symbol, label, createElement("span", "notes-folder-count", String(count)));
    select.addEventListener("click", () => onFolderSelect(folder.id));
    row.append(select);
    const storedFolder = state.noteFolders.find((candidate) => candidate.id === folder.id);
    if (storedFolder) {
      const actions = createElement("div", "notes-folder-actions");
      const edit = createButton("⋯", "notes-folder-action");
      labelIconButton(edit, "Map hernoemen: " + folder.name);
      edit.addEventListener("click", () => onFolderEdit(folder.id));
      const remove = createButton("×", "notes-folder-action");
      labelIconButton(remove, "Map verwijderen: " + folder.name);
      remove.addEventListener("click", () => onFolderDelete(folder.id));
      actions.append(edit, remove);
      row.append(actions);
      if (editingFolderId === folder.id) {
        item.append(row, createFolderEditor(storedFolder, onFolderSave, () => onFolderForm(null), feedback));
      } else {
        item.append(row);
      }
    } else {
      item.append(row);
    }
    list.append(item);
  }
  panel.append(list);
  return panel;
}

function createNoteCard(note, folderName, selected, viewMode, onSelect, onPin, onDelete) {
  const card = createElement("article", "note-card");
  card.classList.toggle("is-selected", selected);
  card.classList.toggle("is-pinned", note.isPinned === true);
  const header = createElement("div", "note-card-header");
  const open = createButton("", "note-card-open");
  labelIconButton(open, "Notitie openen: " + note.title);
  open.setAttribute("aria-pressed", String(selected));
  open.append(createElement("h3", "note-record-title", note.title));
  const pin = createButton(note.isPinned ? "◆" : "◇", "note-card-pin");
  labelIconButton(pin, note.isPinned ? "Notitie losmaken: " + note.title : "Notitie vastzetten: " + note.title);
  pin.setAttribute("aria-pressed", String(note.isPinned === true));
  pin.addEventListener("click", (event) => { event.stopPropagation(); onPin(note.id); });
  header.append(open, pin);
  const excerpt = createElement("div", "note-card-excerpt");
  renderFormattedContent(excerpt, note.body);
  open.addEventListener("click", () => onSelect(note.id));
  const remove = createButton("×", "note-card-delete");
  labelIconButton(remove, "Notitie verwijderen: " + note.title);
  remove.addEventListener("click", (event) => { event.stopPropagation(); onDelete(note.id); });
  const metadata = createElement("div", "note-card-metadata");
  if (folderName) metadata.append(createElement("span", "note-card-meta note-card-folder", folderName));
  if (note.isSample === true) metadata.append(createElement("span", "note-card-meta note-card-sample", "Voorbeeld"));
  card.append(header, excerpt);
  if (metadata.childElementCount) card.append(metadata);
  card.append(remove);
  card.dataset.view = viewMode;
  return card;
}

function createNotesOverview(state, visibleCount) {
  const summary = createElement("section", "notes-collection-summary");
  summary.setAttribute("aria-label", "Notitieoverzicht");
  summary.append(createElement("h3", "notes-collection-title", "Overzicht"));
  const metrics = createElement("div", "notes-collection-metrics");
  const values = [
    ["In beeld", visibleCount],
    ["Mappen", state.noteFolders.length],
    ["Gepind", state.notes.filter((note) => note.isPinned === true).length]
  ];
  for (const [label, value] of values) {
    const metric = createElement("div", "notes-collection-metric");
    metric.append(
      createElement("span", "notes-collection-value", String(value)),
      createElement("span", "notes-collection-label", label)
    );
    metrics.append(metric);
  }
  summary.append(metrics);
  return summary;
}

function createNotesListPanel(state, activeFolder, search, viewMode, selectedId, onViewMode, onSelect, onCreate, onPin, onDelete) {
  const panel = createElement("section", "note-panel notes-list-panel");
  panel.setAttribute("aria-labelledby", "notes-list-heading");
  const heading = createElement("div", "notes-panel-heading");
  const notes = getFilteredNotes(state.notes, { folderId: activeFolder, search });
  const folderName = activeFolder === "all" ? "Alle notities" :
    activeFolder === "pinned" ? "Gepinde notities" :
      state.noteFolders.find((folder) => folder.id === activeFolder)?.name ?? "Alle notities";
  const title = createElement("h2", "task-panel-title", folderName);
  title.id = "notes-list-heading";
  const count = createElement("span", "notes-list-count", ` (${notes.length})`);
  title.append(count);
  const controls = createElement("div", "notes-list-controls");
  const create = createButton("+ Notitie", "notes-create-button");
  create.addEventListener("click", onCreate);
  controls.append(create);
  const viewSwitch = createElement("div", "notes-view-switch");
  for (const [mode, label, symbol] of [["grid", "Rasterweergave", "▦"], ["list", "Lijstweergave", "☷"]]) {
    const button = createButton(symbol, "notes-view-button");
    labelIconButton(button, label);
    button.setAttribute("aria-pressed", String(viewMode === mode));
    button.addEventListener("click", () => onViewMode(mode));
    viewSwitch.append(button);
  }
  controls.append(viewSwitch);
  heading.append(title, controls);
  panel.append(heading);
  if (!notes.length) {
    const message = search
      ? "Geen notities gevonden. Pas je zoekterm aan."
      : activeFolder === "pinned"
        ? "Je hebt nog geen notities vastgezet."
        : "Deze map is nog leeg. Maak een notitie of kies een andere map.";
    panel.append(createEmptyState(message, "note-empty-state"));
  } else {
    const list = createElement("div", "notes-card-list");
    list.classList.toggle("is-list-view", viewMode === "list");
    for (const note of notes) {
      const folderName = state.noteFolders.find((folder) => folder.id === note.folderId)?.name;
      list.append(createNoteCard(note, folderName, note.id === selectedId, viewMode, onSelect, onPin, onDelete));
    }
    panel.append(list);
  }
  if (notes.length <= 3) panel.append(createNotesOverview(state, notes.length));
  return panel;
}

function createNoteEditor(state, selectedId, creating, defaultFolder, draft, onDraftChange, onSave, onPin, onDelete, onCancel, feedback) {
  const panel = createElement("section", "note-panel notes-editor-panel");
  const current = state.notes.find((note) => note.id === selectedId);
  const savedDraft = draft?.noteId === selectedId ? draft : null;
  panel.setAttribute("aria-labelledby", "notes-editor-heading");
  const heading = createElement("div", "notes-editor-heading");
  const title = createElement("h2", "task-panel-title", current ? "Notitie bewerken" : "Nieuwe notitie");
  title.id = "notes-editor-heading";
  const headingActions = createElement("div", "notes-editor-actions");
  if (current) {
    const pin = createButton(current.isPinned ? "◆" : "◇", "notes-editor-icon-button");
    labelIconButton(pin, current.isPinned ? "Notitie losmaken" : "Notitie vastzetten");
    pin.setAttribute("aria-pressed", String(current.isPinned === true));
    pin.addEventListener("click", () => onPin(current.id));
    const remove = createButton("⌫", "notes-editor-icon-button");
    labelIconButton(remove, "Notitie verwijderen");
    remove.addEventListener("click", () => onDelete(current.id));
    headingActions.append(pin, remove);
  }
  heading.append(title, headingActions);
  if (!current && !creating) {
    panel.append(heading, createEmptyState("Selecteer een notitie of maak een nieuwe.", "note-empty-state"));
    return panel;
  }
  const form = createElement("form", "notes-editor-form");
  form.noValidate = true;
  const titleField = createElement("input", "notes-title-input");
  titleField.id = "notes-title";
  titleField.type = "text";
  titleField.required = true;
  titleField.name = "title";
  titleField.placeholder = "Titel van je notitie";
  titleField.setAttribute("aria-label", "Titel");
  titleField.value = savedDraft?.title ?? current?.title ?? "";
  const folderSelect = document.createElement("select");
  folderSelect.className = "notes-folder-select-input";
  folderSelect.name = "folderId";
  folderSelect.setAttribute("aria-label", "Map");
  const noFolder = createElement("option", "", "Geen map");
  noFolder.value = "";
  folderSelect.append(noFolder);
  for (const folder of state.noteFolders) {
    const option = createElement("option", "", folder.name);
    option.value = folder.id;
    folderSelect.append(option);
  }
  folderSelect.value = savedDraft?.folderId ?? current?.folderId ?? defaultFolder ?? "";
  const bodyInput = createElement("textarea", "notes-body-input");
  bodyInput.name = "body";
  bodyInput.id = "notes-body";
  bodyInput.required = true;
  bodyInput.setAttribute("aria-label", "Notitie-inhoud");
  bodyInput.placeholder = "Schrijf je notitie... Gebruik de knoppen voor opmaak en checklists.";
  bodyInput.value = savedDraft?.body ?? current?.body ?? "";
  const sourceField = createElement("div", "notes-source-field");
  const sourceLabel = createElement("label", "notes-field-label", "Bewerkbare inhoud");
  sourceLabel.htmlFor = bodyInput.id;
  sourceField.append(
    sourceLabel,
    createElement("p", "notes-field-hint", "Je bewerkt deze tekst; de opgemaakte weergave staat hieronder."),
    bodyInput
  );
  const preview = createElement("div", "notes-preview");
  preview.setAttribute("role", "region");
  preview.setAttribute("aria-labelledby", "notes-preview-title");
  const previewField = createElement("section", "notes-preview-field");
  const previewHeader = createElement("div", "notes-preview-header");
  const previewTitle = createElement("h3", "notes-preview-section-title", "Opmaakvoorbeeld");
  previewTitle.id = "notes-preview-title";
  previewHeader.append(previewTitle, createElement("span", "notes-preview-readonly", "Alleen lezen"));
  previewField.append(
    previewHeader,
    createElement("p", "notes-field-hint", "Pas de bron hierboven aan om dit voorbeeld te wijzigen."),
    preview
  );
  const updatePreview = () => renderFormattedContent(preview, bodyInput.value, (lineIndex, checked) => {
    const lines = bodyInput.value.split(/\r?\n/);
    const match = /^(\s*[-*]\s+\[)([ xX])(\]\s+.*)$/.exec(lines[lineIndex] ?? "");
    if (!match) return;
    lines[lineIndex] = match[1] + (checked ? "x" : " ") + match[3];
    bodyInput.value = lines.join("\n");
    onDraftChange({ title: titleField.value, body: bodyInput.value, folderId: folderSelect.value });
    updatePreview();
  });
  const updateDraftAndPreview = () => {
    onDraftChange({ title: titleField.value, body: bodyInput.value, folderId: folderSelect.value });
    updatePreview();
  };
  const toolbar = createFormattingToolbar(bodyInput, updateDraftAndPreview);
  titleField.addEventListener("input", updateDraftAndPreview);
  folderSelect.addEventListener("change", updateDraftAndPreview);
  bodyInput.addEventListener("input", updateDraftAndPreview);
  updatePreview();
  const actions = createElement("div", "notes-editor-form-actions");
  const save = createButton(current ? "Opslaan" : "Notitie toevoegen", "task-button task-button-primary");
  save.type = "submit";
  actions.append(save);
  if (!current) {
    const cancel = createButton("Annuleren", "task-button task-button-secondary");
    cancel.addEventListener("click", onCancel);
    actions.append(cancel);
  }
  form.append(titleField, folderSelect, toolbar, sourceField, previewField, actions);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    onSave(current?.id ?? null, {
      title: titleField.value,
      body: bodyInput.value,
      folderId: folderSelect.value || null
    });
  });
  panel.append(heading, form);
  return panel;
}

export function renderNotes(initialState, saveState) {
  const content = document.querySelector("#page-content");
  if (!content) return;
  let state = { ...initialState, notes: initialState.notes ?? [], noteFolders: initialState.noteFolders ?? [] };
  let activeFolder = "all";
  let selectedId = state.notes[0]?.id ?? null;
  let search = "";
  let viewMode = "grid";
  let folderFormId = null;
  let isCreating = selectedId === null;
  let editorDraft = null;
  const view = createElement("div", "notes-view");
  const feedback = createElement("p", "note-feedback");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;

  const render = (nextState = state, message = "", restoreSearch = false, selection = 0) => {
    state = nextState;
    const header = document.querySelector(".page-header");
    header?.querySelector(".notes-header-toolbar")?.remove();
    header?.append(createNotesHeaderToolbar(search, (value) => {
      search = value;
      const position = document.querySelector("#notes-search")?.selectionStart ?? search.length;
      render(state, "", true, position);
    }));

    const folders = createFolderPanel(state, activeFolder, folderFormId, (folderId) => {
      activeFolder = folderId;
      const filtered = getFilteredNotes(state.notes, { folderId, search });
      selectedId = filtered.some((note) => note.id === selectedId) ? selectedId : filtered[0]?.id ?? null;
      isCreating = false;
      render();
    }, (folderId) => { folderFormId = folderId; render(); },
    (name) => {
      try {
        const noteFolders = folderFormId === "new"
          ? createNoteFolder(state.noteFolders, { name })
          : updateNoteFolder(state.noteFolders, folderFormId, { name });
        const nextState = { ...state, noteFolders };
        saveState(nextState);
        folderFormId = null;
        render(nextState);
      } catch (error) {
        setFeedback(feedback, error.message || "De map kon niet worden opgeslagen.");
      }
    }, (folderId) => { folderFormId = folderId; render(); }, async (folderId) => {
      const confirmed = await requestConfirmation({
        title: "Map verwijderen?",
        message: "De notities in deze map blijven bewaard en worden niet ingedeeld.",
        confirmLabel: "Map verwijderen"
      });
      if (!confirmed) return;
      try {
        const result = deleteNoteFolder(state.noteFolders, state.notes, folderId);
        const nextState = { ...state, ...result };
        saveState(nextState);
        if (activeFolder === folderId) activeFolder = "all";
        if (state.notes.find((note) => note.id === selectedId)?.folderId === folderId) {
          if (editorDraft?.noteId === selectedId) editorDraft = { ...editorDraft, folderId: null };
        }
        if (editorDraft?.folderId === folderId) editorDraft = { ...editorDraft, folderId: null };
        folderFormId = null;
        render(nextState);
      } catch (error) {
        setFeedback(feedback, error.message || "De map kon niet worden verwijderd.");
      }
    }, feedback);

    const list = createNotesListPanel(state, activeFolder, search, viewMode, selectedId, (mode) => {
      viewMode = mode;
      render();
    }, (noteId) => {
      selectedId = noteId;
      editorDraft = null;
      isCreating = false;
      render();
    }, () => {
      selectedId = null;
      editorDraft = null;
      isCreating = true;
      render();
      document.querySelector("#notes-title")?.focus();
    }, (noteId) => {
      try {
        const nextState = { ...state, notes: toggleNotePinned(state.notes, noteId) };
        saveState(nextState);
        render(nextState);
      } catch (error) {
        setFeedback(feedback, error.message || "De notitie kon niet worden vastgezet.");
      }
    }, async (noteId) => {
      const confirmed = await requestConfirmation({
        title: "Notitie verwijderen?",
        message: "Deze notitie wordt definitief verwijderd.",
        confirmLabel: "Notitie verwijderen"
      });
      if (!confirmed) return;
      try {
        const nextState = { ...state, notes: deleteNote(state.notes, noteId) };
        saveState(nextState);
        if (selectedId === noteId) {
          selectedId = null;
          editorDraft = null;
          isCreating = false;
        }
        render(nextState);
      } catch (error) {
        setFeedback(feedback, error.message || "De notitie kon niet worden verwijderd.");
      }
    });

    const editor = createNoteEditor(state, selectedId, isCreating,
      activeFolder === "all" || activeFolder === "pinned" ? null : activeFolder,
      editorDraft,
      (values) => { editorDraft = { ...values, noteId: selectedId }; },
      (noteId, values) => {
        try {
          const notes = noteId
            ? updateNote(state.notes, noteId, values)
            : createNote(state.notes, values);
          const savedNote = noteId
            ? notes.find((note) => note.id === noteId)
            : notes.at(-1);
          const nextState = { ...state, notes };
          saveState(nextState);
          selectedId = savedNote.id;
          editorDraft = null;
          isCreating = false;
          if (savedNote.folderId && activeFolder !== "all" && activeFolder !== "pinned") activeFolder = savedNote.folderId;
          render(nextState);
        } catch (error) {
          setFeedback(feedback, error.message || "De notitie kon niet worden opgeslagen.");
        }
      }, (noteId) => {
        try {
          const nextState = { ...state, notes: toggleNotePinned(state.notes, noteId) };
          saveState(nextState);
          render(nextState);
        } catch (error) {
          setFeedback(feedback, error.message || "De notitie kon niet worden vastgezet.");
        }
      }, async (noteId) => {
        const confirmed = await requestConfirmation({
          title: "Notitie verwijderen?",
          message: "Deze notitie wordt definitief verwijderd.",
          confirmLabel: "Notitie verwijderen"
        });
        if (!confirmed) return;
        try {
          const nextState = { ...state, notes: deleteNote(state.notes, noteId) };
          saveState(nextState);
          selectedId = null;
          editorDraft = null;
          isCreating = false;
          render(nextState);
        } catch (error) {
          setFeedback(feedback, error.message || "De notitie kon niet worden verwijderd.");
        }
      }, () => { editorDraft = null; isCreating = false; selectedId = null; render(); }, feedback);

    view.replaceChildren(feedback, folders, list, editor);
    setFeedback(feedback, message);
    content.replaceChildren(view);
    if (restoreSearch) {
      const input = document.querySelector("#notes-search");
      input?.focus();
      input?.setSelectionRange(selection, selection);
    }
    if (folderFormId) document.querySelector(".notes-folder-form input")?.focus();
  };

  render();
}
