// Shows a recipe, its ingredient checklist, and the date picker for planning it.
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarPlus, Check, ShoppingBasket, X } from 'lucide-react';
import { getRecipe } from './api.js';
import MealImage from './MealImage.jsx';
import { canPlanOn, formatDay } from './week.js';

export default function RecipeDialog({
  meal, today, plannedDate, entries, checked, onToggleIngredient, onAddAllIngredients, onAdd, onViewPlan, onClose,
}) {
  const dialog = useRef(null);
  const [date, setDate] = useState(plannedDate ?? today);
  const [details, setDetails] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // The native dialog keeps keyboard focus inside while it is open.
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    const request = new AbortController();
    getRecipe(meal.id, request.signal)
      .then((recipe) => setDetails({ status: 'ready', recipe }))
      .catch((error) => {
        if (!request.signal.aborted) setDetails({ status: 'error', error: error.message });
      });
    return () => request.abort();
  }, [meal.id, attempt]);

  const recipe = details.recipe;
  const remaining = recipe?.ingredients.filter((item) => !checked.includes(item.number)) ?? [];
  const dateAllowed = canPlanOn(date, today);
  const planned = dateAllowed && entries.some((entry) => entry.date === date && entry.meal.id === meal.id);
  const readOnly = Boolean(plannedDate) && !canPlanOn(plannedDate, today);

  function addToPlan(event) {
    event.preventDefault();
    if (recipe && !readOnly && dateAllowed && !planned) onAdd(recipe, date, plannedDate);
  }

  return (
    <dialog ref={dialog} className="recipe-dialog" aria-labelledby="recipe-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="dialog-heading">
        <div>
          <h2 id="recipe-title">{recipe?.name ?? meal.name}</h2>
          {recipe && <p className="muted">{[recipe.category, recipe.area].filter(Boolean).join(' · ')}</p>}
        </div>
        <button type="button" className="icon-button" aria-label="Close recipe" onClick={onClose} autoFocus>
          <X size={21} />
        </button>
      </div>

      <div className="dialog-body">
        {details.status === 'loading' && <p role="status">Loading recipe…</p>}
        {details.status === 'error' && (
          <div>
            <p role="alert">{details.error}</p>
            <button className="button" type="button" onClick={() => {
              setDetails({ status: 'loading' });
              setAttempt((current) => current + 1);
            }}>Try again</button>
          </div>
        )}

        {recipe && (
          <>
            <div className="recipe-detail">
              <MealImage meal={recipe} className="detail-photo" eager />
              <section aria-labelledby="ingredients-title">
                <div className="ingredients-heading">
                  <h3 id="ingredients-title">Ingredients</h3>
                  {!readOnly && (
                    <button type="button" className="button ingredient-quick-add" disabled={!remaining.length}
                      title="Mark all ingredients as on hand"
                      onClick={() => onAddAllIngredients(meal.id, recipe.ingredients.map((item) => item.number), plannedDate)}>
                      <Check size={16} /> Add all items
                    </button>
                  )}
                </div>
                {!readOnly && <p className="muted">Check off what you already have.</p>}
                <ul className="ingredient-list">
                  {recipe.ingredients.map(({ number, name, amount }) => (
                    <li key={number}>
                      <label>
                        <input type="checkbox" checked={checked.includes(number)} aria-label={name} disabled={readOnly}
                          onChange={() => onToggleIngredient(meal.id, number, plannedDate)} />
                        <span>{name}</span>
                        {amount && <small>{amount}</small>}
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <details className="shopping-list">
              <summary><ShoppingBasket size={18} /> Still to buy <span>({remaining.length})</span></summary>
              {remaining.length > 0 ? (
                <ul>
                  {remaining.map(({ number, name, amount }) => <li key={number}>{name}{amount && <span>{amount}</span>}</li>)}
                </ul>
              ) : <p>Everything is checked.</p>}
            </details>

            {recipe.instructions && (
              <section className="instructions" aria-labelledby="instructions-title">
                <h3 id="instructions-title">Cooking instructions</h3>
                <p>{recipe.instructions}</p>
              </section>
            )}
          </>
        )}
      </div>

      {readOnly && <div className="dialog-footer"><p className="muted">Past dates are read-only.</p></div>}
      {recipe && !readOnly && (
        <div className="dialog-footer">
          <form className="add-form" onSubmit={addToPlan}>
            <label htmlFor="plan-date">Plan for</label>
            <input id="plan-date" type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} required />
            <button className="button primary" type="submit" disabled={!dateAllowed || planned}>
              {planned ? <Check size={18} /> : <CalendarPlus size={18} />} {planned ? 'On your plan' : 'Add to plan'}
            </button>
          </form>
          {date && !dateAllowed && <p className="muted date-note" role="status">Choose today or a future date.</p>}
          {planned && dateAllowed && (
            <button className="text-button" type="button" onClick={() => onViewPlan(date)}>
              View plan for {formatDay(date)} <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}
