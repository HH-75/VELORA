export function getGoalProgress(goal) {
  if (goal.targetValue === 0) return { percentage: null, label: "Niet ingesteld" };
  const percentage = Math.min(100, (goal.currentValue / goal.targetValue) * 100);
  return { percentage, label: Math.round(percentage) + "%" };
}
