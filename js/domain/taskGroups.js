const DEFAULT_GROUPS = [
  { id: "default-gym", name: "Gym" },
  { id: "default-study", name: "Studie" },
  { id: "default-work", name: "Werk" },
  { id: "default-private", name: "Privé" },
  { id: "default-finances", name: "Financiën" }
];

export const DEFAULT_TASK_GROUPS = Object.freeze(
  DEFAULT_GROUPS.map((group) => Object.freeze(group))
);

export const UNGROUPED_TASK_GROUP = Object.freeze({ id: "ungrouped", name: "Niet ingedeeld" });

export function getTaskGroups(state) {
  const groups = state.taskGroups ?? DEFAULT_TASK_GROUPS;
  return state.tasks.some((task) => !task.groupId)
    ? [...groups, UNGROUPED_TASK_GROUP]
    : [...groups];
}

export function getInitialTaskGroupId(state) {
  const groups = getTaskGroups(state);
  const tasks = state.tasks ?? [];
  if (tasks.some((task) => !task.groupId)) return UNGROUPED_TASK_GROUP.id;
  return groups.find((group) => tasks.some((task) => task.groupId === group.id))?.id ??
    groups[0]?.id ??
    UNGROUPED_TASK_GROUP.id;
}

function normalizeName(input, groups, excludedId = null) {
  const name = String(input ?? "").trim();
  if (!name) throw new Error("Geef de taakgroep een naam.");
  if (name.length > 40) throw new Error("Een taakgroepnaam mag maximaal 40 tekens bevatten.");
  if (groups.some((group) => group.id !== excludedId && group.name.toLocaleLowerCase("nl") === name.toLocaleLowerCase("nl"))) {
    throw new Error("Er bestaat al een taakgroep met deze naam.");
  }
  return name;
}

function createGroupId(now) {
  return globalThis.crypto?.randomUUID?.() ??
    "task-group-" + now.getTime() + "-" + Math.random().toString(36).slice(2);
}

export function createTaskGroup(groups, input, now = new Date()) {
  const name = normalizeName(input, groups);
  return [...groups, { id: createGroupId(now), name }];
}

export function updateTaskGroup(groups, groupId, input) {
  if (!groups.some((group) => group.id === groupId)) {
    throw new Error("Deze taakgroep kan niet worden gevonden.");
  }
  const name = normalizeName(input, groups, groupId);
  return groups.map((group) => group.id === groupId ? { ...group, name } : group);
}

export function deleteTaskGroup(state, groupId) {
  if (!Array.isArray(state.taskGroups) || !state.taskGroups.some((group) => group.id === groupId)) {
    throw new Error("Deze taakgroep kan niet worden gevonden.");
  }
  return {
    ...state,
    taskGroups: state.taskGroups.filter((group) => group.id !== groupId),
    tasks: state.tasks.map((task) => task.groupId === groupId ? { ...task, groupId: null } : task)
  };
}
