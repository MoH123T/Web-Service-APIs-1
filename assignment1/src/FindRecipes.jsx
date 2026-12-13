// Searches for recipes by one ingredient and lists the matching meals.
import { useEffect, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { getIngredients, searchRecipes, useArabicText } from './api.js';
import MealImage from './MealImage.jsx';
import { formatNumber } from './week.js';

const commonIngredients = new Map([
  ['chicken breast', 'صدر دجاج'], ['potatoes', 'بطاطا'], ['tomatoes', 'طماطم'],
  ['eggs', 'بيض'], ['rice', 'أرز'], ['onions', 'بصل'], ['garlic', 'ثوم'],
  ['carrots', 'جزر'], ['lentils', 'عدس'], ['salmon', 'سلمون'], ['beef', 'لحم بقري'],
]);

export default function FindRecipes({ onOpenMeal, active, language, t }) {
  const [ingredient, setIngredient] = useState('');
  const [search, setSearch] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [ingredients, setIngredients] = useState(null);
  const [suggestionsFailed, setSuggestionsFailed] = useState(false);
  const [result, setResult] = useState({ status: 'idle', meals: [] });
  const arabic = language === 'ar';
  const term = ingredient.trim().toLowerCase();
  const ingredientNames = ingredients ?? [];
  const suggestionNames = arabic
    ? ingredientNames.filter((name) => {
      const known = commonIngredients.get(name.toLowerCase());
      return term ? name.toLowerCase().includes(term) || known?.includes(term) : known;
    }).slice(0, 12)
    : ingredientNames;
  const text = useArabicText([
    ...result.meals.map((meal) => meal.name),
    ...suggestionNames.filter((name) => showSuggestions && !commonIngredients.has(name.toLowerCase())),
    search?.query,
  ], language, active);
  const displayIngredient = (name) => arabic ? commonIngredients.get(name.toLowerCase()) ?? text(name) : name;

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
    searchRecipes(search.query, request.signal)
      .then((meals) => setResult({ status: 'ready', meals }))
      .catch((error) => {
        if (!request.signal.aborted) setResult({ status: 'error', meals: [], error: error.message });
      });
    return () => request.abort();
  }, [search]);

  function submitSearch(event) {
    event.preventDefault();
    if (!ingredient.trim()) return;
    const selected = ingredientNames.find((name) => displayIngredient(name).toLowerCase() === term);
    const common = [...commonIngredients].find(([, label]) => label === term)?.[0];
    setSearch({ query: selected ?? common ?? ingredient.trim() });
    setResult({ status: 'loading', meals: [] });
  }

  return (
    <>
      <div className="recipe-search">
        <h1 id="recipes-title">{t('What’s in your kitchen?', 'ماذا يوجد في مطبخك؟')}</h1>
        <p>{t('Start with an ingredient you have and find a recipe for your meal plan.', 'ابدأ بمكوّن متوفر لديك للعثور على وصفة تضيفها إلى خطة وجباتك.')}</p>
        <form className="search-form" onSubmit={submitSearch}>
          <label htmlFor="ingredient">{t('Main ingredient', 'المكوّن الرئيسي')}</label>
          <div className="search-controls">
            <div className="search-field">
              <Search size={19} />
              <input id="ingredient" value={ingredient} onChange={(event) => setIngredient(event.target.value)}
                list={showSuggestions ? 'ingredients' : undefined} placeholder={t('Example: chicken breast', 'مثال: صدر دجاج')}
                maxLength={120} autoComplete="off" />
            </div>
            {showSuggestions && (
              <datalist id="ingredients">
                {suggestionNames.map((name) => <option key={name} value={displayIngredient(name)} />)}
              </datalist>
            )}
            <button type="submit" className="button primary" disabled={!term}>{t('Find recipes', 'ابحث عن وصفات')}</button>
          </div>
          <label className="suggestions-option">
            <input type="checkbox" checked={showSuggestions} onChange={(event) => {
              setShowSuggestions(event.target.checked);
              setSuggestionsFailed(false);
            }} />
            {t('Show ingredient suggestions', 'عرض اقتراحات المكوّنات')}
          </label>
          {showSuggestions && suggestionsFailed && <p className="muted" role="status">{t('Suggestions are unavailable. You can still search.', 'الاقتراحات غير متاحة. لا يزال بإمكانك البحث.')}</p>}
        </form>
      </div>

      {search && (
        <div className="recipe-results" aria-busy={result.status === 'loading'}>
          <div className="list-heading">
            <h2>{t('Recipes with', 'وصفات باستخدام')} <bdi>{displayIngredient(search.query)}</bdi></h2>
            {result.status === 'ready' && <span>{t(
              `${result.meals.length} ${result.meals.length === 1 ? 'recipe' : 'recipes'}`,
              `عدد الوصفات: ${formatNumber(result.meals.length, language)}`,
            )}</span>}
          </div>

          {result.status === 'loading' && <p role="status" className="empty-state">{t('Finding recipes…', 'جارٍ البحث عن وصفات…')}</p>}
          {result.status === 'error' && <p role="alert" className="empty-state">{t(result.error, 'تعذّر البحث. حاول مجددًا أو اكتب اسم المكوّن بالإنجليزية.')}</p>}
          {result.status === 'ready' && !result.meals.length && <p className="empty-state">{t('No recipes found. Try another ingredient.', 'لم نجد وصفات. جرّب مكوّنًا آخر.')}</p>}

          {result.meals.length > 0 && (
            <ul className="recipe-grid">
              {result.meals.map((meal) => (
                <li key={meal.id}>
                  <button type="button" className="recipe-card" onClick={() => onOpenMeal(meal)}>
                    <MealImage meal={meal} />
                    <span className="recipe-card-title"><bdi>{text(meal.name)}</bdi><ArrowUpRight size={18} /></span>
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
