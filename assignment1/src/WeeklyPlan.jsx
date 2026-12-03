// Shows seven days at a time and lets meals move between dates.
import { useEffect, useState } from 'react';
import { CalendarDays, CalendarArrowDown, Check, ChevronLeft, ChevronRight, Search, Trash2 } from 'lucide-react';
import { getRecipe } from './api.js';
import MealImage from './MealImage.jsx';
import { canPlanOn, dayName, formatDay, formatWeek, shiftDay, weekDays } from './week.js';

function PlannedMeal({
  active, today, editable, entry, entries, checked, ingredientNumbers, onAddAll, onRememberIngredients, onOpen, onMove, onRemove,
}) {
  const [moving, setMoving] = useState(false);
  const [targetDate, setTargetDate] = useState(entry.date);
  const [ingredientsUnavailable, setIngredientsUnavailable] = useState(false);
  const mealId = entry.meal.id;
  const duplicate = entries.some((item) => item !== entry && item.date === targetDate && item.meal.id === entry.meal.id);
  const haveCount = ingredientNumbers?.filter((number) => checked.includes(number)).length;
  const targetAllowed = canPlanOn(targetDate, today);

  // Meals saved before ingredient totals were stored need one recipe lookup.
  useEffect(() => {
    if (!active || ingredientNumbers) return;
    const request = new AbortController();
    getRecipe(mealId, request.signal).then((recipe) => {
      if (!request.signal.aborted) onRememberIngredients(mealId, recipe.ingredients.map((item) => item.number));
    }).catch(() => {
      if (!request.signal.aborted) setIngredientsUnavailable(true);
    });
    return () => request.abort();
  }, [active, mealId, ingredientNumbers, onRememberIngredients]);

  function submitMove(event) {
    event.preventDefault();
    if (!editable || !targetAllowed || duplicate || targetDate === entry.date) return;
    onMove(entry, targetDate);
    setMoving(false);
  }

  return (
    <li className="planned-meal">
      <div className="planned-meal-top">
        <div className="planned-meal-info">
          <button type="button" className="planned-recipe" onClick={() => onOpen(entry.meal, entry.date)}>
            <MealImage meal={entry.meal} className="planned-photo" />
            <span>{entry.meal.name}</span>
          </button>
          {ingredientNumbers ? (
            <span className="have-count" role="status"><Check size={15} /> {haveCount} of {ingredientNumbers.length} on hand</span>
          ) : <span className="muted ingredient-status">{ingredientsUnavailable ? 'Ingredient count unavailable' : 'Loading ingredients…'}</span>}
        </div>
        {editable && (
          <div className="planned-actions">
            {ingredientNumbers && (
              <button type="button" className="button ingredient-quick-add" disabled={haveCount === ingredientNumbers.length}
                title="Mark all ingredients as on hand" onClick={() => onAddAll(mealId, ingredientNumbers, entry.date)}>
                <Check size={16} /> Add all items
              </button>
            )}
            <button type="button" className="icon-button" aria-pressed={moving}
              aria-label={'Move ' + entry.meal.name} title="Move meal" onClick={() => setMoving(!moving)}>
              <CalendarArrowDown size={18} />
            </button>
            <button type="button" className="icon-button" aria-label={'Remove ' + entry.meal.name}
              title="Remove meal" onClick={() => onRemove(entry)}>
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      {editable && moving && (
        <form className="move-form" onSubmit={submitMove}>
          <label>
            New date
            <input type="date" min={today} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} required />
          </label>
          <button type="submit" className="button" disabled={!targetAllowed || duplicate || targetDate === entry.date}>Move meal</button>
          {targetDate && !targetAllowed && <p role="status">Choose today or a future date.</p>}
          {targetAllowed && duplicate && <p role="status">This meal is already on that day.</p>}
        </form>
      )}
    </li>
  );
}

export default function WeeklyPlan({
  active, today, week, entries, checked, ingredientNumbers, onAddAllIngredients, onRememberIngredients,
  onWeekChange, onOpenMeal, onMoveMeal, onRemoveMeal, onBrowse,
}) {
  const days = weekDays(week);
  const hasMeals = entries.some((entry) => days.includes(entry.date));

  return (
    <div className="weekly-plan">
      <div className="plan-heading">
        <h1 id="plan-title">Weekly Plan</h1>
        <p>Plan meals for today and upcoming days. Past dates are read-only.</p>
      </div>

      <div className="week-toolbar">
        <h2><CalendarDays size={21} /> {formatWeek(days)}</h2>
        <div className="week-controls">
          <button className="icon-button" type="button" aria-label="Previous week" onClick={() => onWeekChange(shiftDay(week, -7))}>
            <ChevronLeft size={21} />
          </button>
          <button className="button" type="button" onClick={() => onWeekChange(today)}>This week</button>
          <button className="icon-button" type="button" aria-label="Next week" onClick={() => onWeekChange(shiftDay(week, 7))}>
            <ChevronRight size={21} />
          </button>
        </div>
      </div>

      {!hasMeals && (
        <div className="plan-notice">
          <span>Nothing on the plan this week.</span>
          <button type="button" className="text-button" onClick={onBrowse}><Search size={16} /> Find a recipe</button>
        </div>
      )}

      <div className="week-days">
        {days.map((date) => {
          const meals = entries.filter((entry) => entry.date === date);
          const editable = canPlanOn(date, today);
          return (
            <section className={'plan-day' + (editable ? (date === today ? ' today' : '') : ' past-day')}
              key={date} aria-label={dayName(date) + ' ' + formatDay(date)}>
              <div className="day-heading">
                <h3>{dayName(date)}</h3>
                <time dateTime={date}>{formatDay(date)}</time>
                {date === today && <span>Today</span>}
                {!editable && <span>Past</span>}
              </div>
              {meals.length ? (
                <ul className="planned-meals">
                  {meals.map((entry) => (
                    <PlannedMeal key={entry.meal.id} active={active} today={today} editable={editable} entry={entry} entries={entries}
                      checked={checked[entry.meal.id] ?? []} ingredientNumbers={ingredientNumbers[entry.meal.id]}
                      onAddAll={onAddAllIngredients} onRememberIngredients={onRememberIngredients}
                      onOpen={onOpenMeal} onMove={onMoveMeal} onRemove={onRemoveMeal} />
                  ))}
                </ul>
              ) : <p className="empty-day">No meals planned</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
