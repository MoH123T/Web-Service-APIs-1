// Shows a recipe, its ingredient checklist, and the date picker for planning it.
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarPlus, Check, Languages, ShoppingBasket, X } from 'lucide-react';
import { getRecipe, translateInstructions, useArabicText } from './api.js';
import MealImage from './MealImage.jsx';
import { canPlanOn, formatDay, formatNumber } from './week.js';

export default function RecipeDialog({
  meal, today, plannedDate, entries, checked, language, t, onLanguageChange,
  onToggleIngredient, onAddAllIngredients, onAdd, onViewPlan, onClose,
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
  const name = recipe?.name ?? meal.name;
  const text = useArabicText([
    name,
    recipe?.category,
    recipe?.area,
    ...(recipe?.ingredients.flatMap((ingredient) => [ingredient.name, ingredient.amount]) ?? []),
  ], language);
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
          <h2 id="recipe-title"><bdi>{text(name)}</bdi></h2>
          {recipe && <p className="muted">{[recipe.category, recipe.area].filter(Boolean).map(text).join(' · ')}</p>}
        </div>
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onLanguageChange}>
            <Languages size={17} /> <span lang={t('ar', 'en')}>{t('العربية', 'English')}</span>
          </button>
          <button type="button" className="icon-button" aria-label={t('Close recipe', 'أغلق الوصفة')} onClick={onClose} autoFocus>
            <X size={21} />
          </button>
        </div>
      </div>

      <div className="dialog-body">
        {details.status === 'loading' && <p role="status">{t('Loading recipe…', 'جارٍ تحميل الوصفة…')}</p>}
        {details.status === 'error' && (
          <div>
            <p role="alert">{t(details.error, 'تعذّر تحميل الوصفة.')}</p>
            <button className="button" type="button" onClick={() => {
              setDetails({ status: 'loading' });
              setAttempt((current) => current + 1);
            }}>{t('Try again', 'أعد المحاولة')}</button>
          </div>
        )}

        {recipe && (
          <>
            <div className="recipe-detail">
              <MealImage meal={recipe} className="detail-photo" eager />
              <section aria-labelledby="ingredients-title">
                <div className="ingredients-heading">
                  <h3 id="ingredients-title">{t('Ingredients', 'المكوّنات')}</h3>
                  {!readOnly && (
                    <button type="button" className="button ingredient-quick-add" disabled={!remaining.length}
                      title={t('Mark all ingredients as on hand', 'ضع علامة على جميع المكوّنات كمتوفرة')}
                      onClick={() => onAddAllIngredients(meal.id, recipe.ingredients.map((item) => item.number), plannedDate)}>
                      <Check size={16} /> {t('Add all items', 'ضع علامة على الكل')}
                    </button>
                  )}
                </div>
                {!readOnly && <p className="muted">{t('Check off what you already have.', 'ضع علامة على المكوّنات المتوفرة لديك.')}</p>}
                <ul className="ingredient-list">
                  {recipe.ingredients.map(({ number, name, amount }) => (
                    <li key={number}>
                      <label>
                        <input type="checkbox" checked={checked.includes(number)} aria-label={text(name)} disabled={readOnly}
                          onChange={() => onToggleIngredient(meal.id, number, plannedDate)} />
                        <span><bdi>{text(name)}</bdi></span>
                        {amount && <small><bdi>{text(amount)}</bdi></small>}
                      </label>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <details className="shopping-list">
              <summary><ShoppingBasket size={18} /> {t('Still to buy', 'المكوّنات المطلوب شراؤها')} <span>({formatNumber(remaining.length, language)})</span></summary>
              {remaining.length > 0 ? (
                <ul>
                  {remaining.map(({ number, name, amount }) => (
                    <li key={number}><bdi>{text(name)}</bdi>{amount && <span><bdi>{text(amount)}</bdi></span>}</li>
                  ))}
                </ul>
              ) : <p>{t('Everything is checked.', 'جميع المكوّنات متوفرة.')}</p>}
            </details>

            {recipe.instructions && <RecipeInstructions key={language} instructions={recipe.instructions} language={language} t={t} />}
          </>
        )}
      </div>

      {readOnly && <div className="dialog-footer"><p className="muted">{t('Past dates are read-only.', 'التواريخ السابقة للعرض فقط.')}</p></div>}
      {recipe && !readOnly && (
        <div className="dialog-footer">
          <form className="add-form" onSubmit={addToPlan}>
            <label htmlFor="plan-date">{t('Plan for', 'خطط ليوم')}</label>
            <input id="plan-date" type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} required />
            <button className="button primary" type="submit" disabled={!dateAllowed || planned}>
              {planned ? <Check size={18} /> : <CalendarPlus size={18} />}
              {planned ? t('On your plan', 'مضافة إلى الخطة') : t('Add to plan', 'أضف إلى الخطة')}
            </button>
          </form>
          {date && !dateAllowed && <p className="muted date-note" role="status">{t('Choose today or a future date.', 'اختر اليوم أو تاريخًا مستقبليًا.')}</p>}
          {planned && dateAllowed && (
            <button className="text-button" type="button" onClick={() => onViewPlan(date)}>
              {t('View plan for', 'عرض خطة')} {formatDay(date, language)} <ArrowRight className="directional-icon" size={16} />
            </button>
          )}
        </div>
      )}
    </dialog>
  );
}

function RecipeInstructions({ instructions, language, t }) {
  const arabic = language === 'ar';
  const [status, setStatus] = useState(arabic ? 'loading' : 'english');
  const [sections, setSections] = useState([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!arabic) return;
    const request = new AbortController();
    translateInstructions(instructions, request.signal).then((translated) => {
      if (request.signal.aborted) return;
      setSections(translated);
      setStatus('ready');
    }).catch(() => {
      if (!request.signal.aborted) setStatus('error');
    });
    return () => request.abort();
  }, [arabic, instructions, attempt]);

  return (
    <section className="instructions" aria-labelledby="instructions-title">
      <h3 id="instructions-title">{t('Cooking instructions', 'طريقة التحضير')}</h3>
      {status === 'loading' && <p role="status">جارٍ ترجمة طريقة التحضير…</p>}
      {status === 'error' && (
        <div>
          <p role="alert">تعذّرت الترجمة إلى العربية. يمكنك إعادة المحاولة أو قراءة النص الإنجليزي أدناه.</p>
          <button type="button" className="button" onClick={() => {
            setStatus('loading');
            setAttempt((current) => current + 1);
          }}>أعد محاولة الترجمة</button>
        </div>
      )}
      {status === 'ready' ? (
        <div lang="ar" dir="rtl">
          {sections.map((section, index) => <p key={index}>{section}</p>)}
        </div>
      ) : <p lang="en" dir="ltr">{instructions}</p>}
    </section>
  );
}
