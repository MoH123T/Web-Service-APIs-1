// Reads ingredient names, meal summaries, and recipes from TheMealDB.
const { VITE_MEALDB_URL, VITE_MEALDB_KEY } = import.meta.env;

async function getMeals(path, params, signal) {
  if (!VITE_MEALDB_URL || !VITE_MEALDB_KEY) {
    throw new Error('Copy .env.example to .env.local and restart Vite.');
  }

  const url = new URL(encodeURIComponent(VITE_MEALDB_KEY) + '/' + path, VITE_MEALDB_URL);
  url.search = new URLSearchParams(params);
  const timeout = AbortSignal.timeout(12000);
  const response = await fetch(url, { signal: AbortSignal.any([signal, timeout]) });

  if (!response.ok) throw new Error('TheMealDB could not load this request. Try again.');

  const data = await response.json();
  if (data?.meals === null) return [];
  if (!Array.isArray(data?.meals)) throw new Error('TheMealDB returned an unexpected response.');
  return data.meals;
}

function mealSummary(meal) {
  return { id: meal.idMeal, name: meal.strMeal, image: meal.strMealThumb };
}

export async function getIngredients(signal) {
  const ingredients = await getMeals('list.php', { i: 'list' }, signal);
  const names = ingredients.map((item) => item.strIngredient).filter(Boolean);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}

export async function searchRecipes(ingredient, signal) {
  const key = ingredient.trim().toLowerCase().replace(/\s+/g, '_');
  const meals = await getMeals('filter.php', { i: key }, signal);
  return meals.map(mealSummary);
}

export async function getRecipe(id, signal) {
  const [meal] = await getMeals('lookup.php', { i: id }, signal);
  if (!meal) throw new Error('This recipe is no longer available.');

  // Ingredient and measurement fields share the same number.
  const ingredients = [];
  for (let number = 1; number <= 20; number += 1) {
    const name = meal['strIngredient' + number]?.trim();
    if (name) ingredients.push({ number, name, amount: meal['strMeasure' + number]?.trim() ?? '' });
  }

  return {
    ...mealSummary(meal),
    category: meal.strCategory,
    area: meal.strArea,
    ingredients,
    instructions: meal.strInstructions?.trim(),
  };
}
