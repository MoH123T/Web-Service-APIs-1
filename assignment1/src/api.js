// Reads ingredient names, meal summaries, and recipes from TheMealDB.
import { useEffect, useState } from 'react';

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
  const text = ingredient.trim();
  const english = arabicScript.test(text) ? await translateSection(text, 'ar|en') : text;
  signal.throwIfAborted();
  const key = english.toLowerCase().replace(/\s+/g, '_');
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

// Translates recipe content and Arabic search terms with MyMemory.
const MAX_BYTES = 500;
const CACHE_KEY = 'meal-planner:translations:en-ar:v1';
const CACHE_LIMIT = 600;
const arabicScript = /\p{Script=Arabic}/u;
const latinScript = /\p{Script=Latin}/u;
const encoder = new TextEncoder();
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
const pending = new Map();
const cache = new Map(readCache());
const publicEndpoint = 'https://api.mymemory.translated.net/get';

function readCache() {
  try {
    const entries = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '[]');
    return entries.filter((entry) => Array.isArray(entry) && entry.length === 2 &&
      entry.every((value) => typeof value === 'string')).slice(-CACHE_LIMIT);
  } catch {
    return [];
  }
}

function remember(source, translation) {
  cache.delete(source);
  cache.set(source, translation);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify([...cache]));
  } catch {
    // The in-memory cache still works when browser storage is disabled or full.
  }
}

export function splitInstructions(text) {
  const sections = [];
  for (const line of text.split(/\r?\n+/)) {
    let section = '';
    for (const { segment } of sentences.segment(line.trim())) {
      if (encoder.encode(section + segment).length <= MAX_BYTES) {
        section += segment;
        continue;
      }
      if (section.trim()) sections.push(section.trim());
      section = '';

      // Prefer sentence and word boundaries. For an oversized word, split between code points.
      for (const word of segment.match(/\S+\s*/g) ?? []) {
        if (encoder.encode(section + word).length <= MAX_BYTES) {
          section += word;
          continue;
        }
        if (section.trim()) sections.push(section.trim());
        section = '';
        for (const character of word) {
          if (encoder.encode(section + character).length > MAX_BYTES) {
            sections.push(section.trim());
            section = '';
          }
          section += character;
        }
      }
    }
    if (section.trim()) sections.push(section.trim());
  }
  return sections;
}

async function requestTranslation(source, pair, cacheKey) {
  const endpoint = typeof __MYMEMORY_PROXY__ === 'string' ? __MYMEMORY_PROXY__ : publicEndpoint;
  const url = new URL(endpoint, window.location.href);
  url.search = new URLSearchParams({ q: source, langpair: pair });
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('MyMemory request failed.');

  const data = await response.json();
  const translation = data?.responseData?.translatedText;
  if (Number(data?.responseStatus) !== 200 || typeof translation !== 'string' || data.quotaFinished === true) {
    throw new Error('MyMemory did not return an Arabic translation.');
  }

  const decoder = document.createElement('textarea');
  decoder.innerHTML = translation;
  const decoded = decoder.value.trim();
  const targetScript = pair === 'ar|en' ? latinScript : arabicScript;
  if (!targetScript.test(decoded)) throw new Error('MyMemory did not return the requested language.');
  remember(cacheKey, decoded);
  return decoded;
}

function translateSection(source, pair = 'en|ar') {
  const key = pair === 'ar|en' ? pair + ':' + source : source;
  if (cache.has(key)) return cache.get(key);
  if (!pending.has(key)) {
    pending.set(key, requestTranslation(source, pair, key).finally(() => pending.delete(key)));
  }
  return pending.get(key);
}

export async function translateInstructions(text, signal) {
  const result = [];
  for (const section of splitInstructions(text)) {
    signal.throwIfAborted();
    result.push(await translateSection(section));
  }
  signal.throwIfAborted();
  return result;
}

// Translate only the labels a view is using and keep the source visible while they load.
export function useArabicText(values, language, active = true) {
  const [, refresh] = useState(0);
  const sources = active && language === 'ar'
    ? JSON.stringify([...new Set(values.filter((value) => value && latinScript.test(value)))])
    : '[]';

  useEffect(() => {
    let current = true;
    async function loadLabels() {
      const missing = JSON.parse(sources).filter((value) => !cache.has(value) && encoder.encode(value).length <= MAX_BYTES);
      for (let index = 0; current && index < missing.length; index += 4) {
        const batch = missing.slice(index, index + 4);
        const results = await Promise.allSettled(batch.map((value) => translateSection(value)));
        if (current && results.some((result) => result.status === 'fulfilled')) refresh((revision) => revision + 1);
      }
    }
    loadLabels();
    return () => { current = false; };
  }, [sources]);

  return (value) => (language === 'ar' ? cache.get(value) ?? value : value);
}
