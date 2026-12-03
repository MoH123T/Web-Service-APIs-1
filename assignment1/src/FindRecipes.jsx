// Searches for recipes by one ingredient and lists the matching meals.
import { useEffect, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { getIngredients, searchRecipes } from './api.js';
import MealImage from './MealImage.jsx';

export default function FindRecipes({ onOpenMeal }) {
  const [ingredient, setIngredient] = useState('');
  const [search, setSearch] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [ingredients, setIngredients] = useState(null);
  const [suggestionsFailed, setSuggestionsFailed] = useState(false);
  const [result, setResult] = useState({ status: 'idle', meals: [] });

  // Load suggestions when the user turns them on and keep the list for this visit.
  useEffect(() => {
    if (!showSuggestions || ingredients) return;
    const request = new AbortController();
    getIngredients(request.signal).then(setIngredients).catch(() => {
      if (!request.signal.aborted) setSuggestionsFailed(true);
    });
    return () => request.abort();
  }, [showSuggestions, ingredients]);

  useEffect(() => {
    if (!search) return;

    const request = new AbortController();
    searchRecipes(search.ingredient, request.signal)
      .then((meals) => setResult({ status: 'ready', meals }))
      .catch((error) => {
        if (!request.signal.aborted) setResult({ status: 'error', meals: [], error: error.message });
      });
    return () => request.abort();
  }, [search]);

  function submitSearch(event) {
    event.preventDefault();
    if (!ingredient.trim()) return;
    setSearch({ ingredient: ingredient.trim() });
    setResult({ status: 'loading', meals: [] });
  }

  return (
    <>
      <div className="recipe-search">
        <h1 id="recipes-title">What’s in your kitchen?</h1>
        <p>Start with an ingredient you have and find a recipe for your week.</p>
        <form className="search-form" onSubmit={submitSearch}>
          <label htmlFor="ingredient">Main ingredient</label>
          <div className="search-controls">
            <div className="search-field">
              <Search size={19} />
              <input id="ingredient" value={ingredient} onChange={(event) => setIngredient(event.target.value)}
                list={showSuggestions ? 'ingredients' : undefined} placeholder="Example : chicken breast" autoComplete="off" />
            </div>
            {showSuggestions && (
              <datalist id="ingredients">
                {(ingredients ?? []).map((name) => <option key={name} value={name} />)}
              </datalist>
            )}
            <button type="submit" className="button primary" disabled={!ingredient.trim()}>Find recipes</button>
          </div>
          <label className="suggestions-option">
            <input type="checkbox" checked={showSuggestions} onChange={(event) => {
              setShowSuggestions(event.target.checked);
              setSuggestionsFailed(false);
            }} />
            Show ingredient suggestions
          </label>
          {showSuggestions && suggestionsFailed && <p className="muted" role="status">Suggestions are unavailable. You can still search.</p>}
        </form>
      </div>

      {search && (
        <div className="recipe-results" aria-busy={result.status === 'loading'}>
          <div className="list-heading">
            <h2>Recipes with {search.ingredient.toLowerCase()}</h2>
            {result.status === 'ready' && <span>{result.meals.length} {result.meals.length === 1 ? 'recipe' : 'recipes'}</span>}
          </div>

          {result.status === 'loading' && <p role="status" className="empty-state">Finding recipes…</p>}
          {result.status === 'error' && <p role="alert" className="empty-state">{result.error}</p>}
          {result.status === 'ready' && !result.meals.length && <p className="empty-state">No recipes found. Try another ingredient.</p>}

          {result.meals.length > 0 && (
            <ul className="recipe-grid">
              {result.meals.map((meal) => (
                <li key={meal.id}>
                  <button type="button" className="recipe-card" onClick={() => onOpenMeal(meal)}>
                    <MealImage meal={meal} />
                    <span className="recipe-card-title">{meal.name}<ArrowUpRight size={18} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
