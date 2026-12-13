// Saves the meal calendar and ingredient checklists in this browser.
const storageKey = 'meal-planner.v1';

export function readPlanner() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.entries) && saved.checked && typeof saved.checked === 'object') {
      return { ...saved, ingredientNumbers: saved.ingredientNumbers ?? {} };
    }
  } catch {
    // Start with an empty plan if stored data cannot be read.
  }
  return { entries: [], checked: {}, ingredientNumbers: {} };
}

export function savePlanner(planner) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(planner));
  } catch {
    // The current plan can still be used if browser storage is unavailable.
  }
}
