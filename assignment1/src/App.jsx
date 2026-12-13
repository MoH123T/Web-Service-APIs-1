// Connects recipe search, the recipe dialog, and the saved meal calendar.
import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Languages, Search } from 'lucide-react';
import FindRecipes from './FindRecipes.jsx';
import RecipeDialog from './RecipeDialog.jsx';
import WeeklyPlan from './WeeklyPlan.jsx';
import { readPlanner, savePlanner } from './plannerStorage.js';
import { canPlanOn, dateKey } from './week.js';

const languageKey = 'meal-planner.language';

function readLanguage() {
  try {
    return localStorage.getItem(languageKey) === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export default function App() {
  const [language, setLanguage] = useState(readLanguage);
  const [page, setPage] = useState('recipes');
  const [searchVersion, setSearchVersion] = useState(0);
  const [planner, setPlanner] = useState(readPlanner);
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [calendarDate, setCalendarDate] = useState(dateKey);
  const [today, setToday] = useState(dateKey);
  const arabic = language === 'ar';
  const t = (english, translation) => arabic ? translation : english;

  useEffect(() => savePlanner(planner), [planner]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title = language === 'ar' ? 'مخطط الوجبات' : 'Meal Planner';
    try {
      localStorage.setItem(languageKey, language);
    } catch {
      // The language switch still works when browser storage is unavailable.
    }
  }, [language]);

  function switchLanguage() {
    setLanguage(arabic ? 'en' : 'ar');
  }

  // Refresh the calendar at midnight and after the browser returns from sleep.
  useEffect(() => {
    let timer;

    function refreshToday() {
      clearTimeout(timer);
      const now = new Date();
      setToday(dateKey(now));
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(refreshToday, midnight - now);
    }

    refreshToday();
    window.addEventListener('focus', refreshToday);
    document.addEventListener('visibilitychange', refreshToday);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refreshToday);
      document.removeEventListener('visibilitychange', refreshToday);
    };
  }, []);

  function switchPage(nextPage) {
    if (page === nextPage) return;
    setPage(nextPage);
    window.scrollTo(0, 0);
  }

  function startNewSearch() {
    setSearchVersion((version) => version + 1);
    setPage('recipes');
    window.scrollTo(0, 0);
  }

  function openRecipe(meal, plannedDate) {
    setSelectedMeal({ meal, plannedDate });
  }

  function openPlan(date) {
    setCalendarDate(date);
    switchPage('plan');
    setSelectedMeal(null);
  }

  function addMeal(recipe, date, plannedDate) {
    if (!canPlanOn(date) || (plannedDate && !canPlanOn(plannedDate))) return;
    const meal = { id: recipe.id, name: recipe.name, image: recipe.image };
    const numbers = recipe.ingredients.map((item) => item.number);
    setPlanner((current) => {
      if (current.entries.some((entry) => entry.date === date && entry.meal.id === meal.id)) return current;
      return {
        ...current,
        entries: [...current.entries, { meal, date }],
        ingredientNumbers: { ...current.ingredientNumbers, [meal.id]: numbers },
      };
    });
    setCalendarDate(date);
  }

  function moveMeal(entry, date) {
    if (!canPlanOn(entry.date) || !canPlanOn(date)) return;
    setPlanner((current) => {
      if (current.entries.some((item) => item.date === date && item.meal.id === entry.meal.id)) return current;
      return { ...current, entries: current.entries.map((item) => item === entry ? { ...item, date } : item) };
    });
    setCalendarDate(date);
  }

  function removeMeal(entry) {
    if (!canPlanOn(entry.date)) return;
    setPlanner((current) => ({ ...current, entries: current.entries.filter((item) => item !== entry) }));
  }

  function toggleIngredient(mealId, number, plannedDate) {
    if (plannedDate && !canPlanOn(plannedDate)) return;
    setPlanner((current) => {
      const checked = current.checked[mealId] ?? [];
      const next = checked.includes(number) ? checked.filter((item) => item !== number) : [...checked, number];
      return { ...current, checked: { ...current.checked, [mealId]: next } };
    });
  }

  function addAllIngredients(mealId, numbers, plannedDate) {
    if (plannedDate && !canPlanOn(plannedDate)) return;
    setPlanner((current) => ({
      ...current,
      checked: { ...current.checked, [mealId]: numbers },
      ingredientNumbers: { ...current.ingredientNumbers, [mealId]: numbers },
    }));
  }

  const rememberIngredients = useCallback((mealId, numbers) => {
    setPlanner((current) => {
      if (current.ingredientNumbers[mealId]) return current;
      return { ...current, ingredientNumbers: { ...current.ingredientNumbers, [mealId]: numbers } };
    });
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <button className="wordmark" type="button" onClick={startNewSearch}
            title={t('Start a new recipe search', 'ابدأ بحثًا جديدًا عن وصفة')}>
            <img className="brand-icon" src={import.meta.env.BASE_URL + 'favicon.svg'} alt="" width="36" height="36" />
            {t('Meal Planner', 'مخطط الوجبات')}
          </button>
          <nav aria-label={t('Main navigation', 'التنقل الرئيسي')}>
            <button type="button" aria-pressed={page === 'recipes'} onClick={() => switchPage('recipes')}>
              <Search size={17} /> {t('Find Recipes', 'ابحث عن وصفات')}
            </button>
            <button type="button" aria-pressed={page === 'plan'} onClick={() => switchPage('plan')}>
              <CalendarDays size={17} /> {t('Meal Calendar', 'تقويم الوجبات')}
            </button>
            <button type="button" onClick={switchLanguage}>
              <Languages size={17} /> <span lang={arabic ? 'en' : 'ar'}>{t('العربية', 'English')}</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="container">
        <section hidden={page !== 'recipes'} aria-labelledby="recipes-title">
          <FindRecipes key={searchVersion} onOpenMeal={openRecipe} active={page === 'recipes' && !selectedMeal} language={language} t={t} />
        </section>
        <section hidden={page !== 'plan'} aria-labelledby="plan-title">
          <WeeklyPlan active={page === 'plan'} language={language} t={t} today={today} anchor={calendarDate} entries={planner.entries} onDateChange={setCalendarDate}
            onOpenMeal={openRecipe} checked={planner.checked} ingredientNumbers={planner.ingredientNumbers}
            onAddAllIngredients={addAllIngredients} onRememberIngredients={rememberIngredients}
            onMoveMeal={moveMeal} onRemoveMeal={removeMeal} onBrowse={() => switchPage('recipes')} />
        </section>
      </main>

      <footer className="site-footer container">
        <span>{t('COM4381: Web Service First Project', 'المشروع الأول لمادة خدمات الويب · COM4381')}</span>
        <span>{t('Meal Planner Copyright', 'حقوق النشر لمخطط الوجبات')}</span>
        <span>{t('Recipe data from', 'بيانات الوصفات من')} <a href="https://www.themealdb.com/">TheMealDB</a></span>
      </footer>

      {selectedMeal && (
        <RecipeDialog key={selectedMeal.meal.id} meal={selectedMeal.meal} language={language} t={t} onLanguageChange={switchLanguage}
          today={today} plannedDate={selectedMeal.plannedDate} entries={planner.entries}
          checked={planner.checked[selectedMeal.meal.id] ?? []} onToggleIngredient={toggleIngredient}
          onAddAllIngredients={addAllIngredients} onAdd={addMeal}
          onViewPlan={openPlan} onClose={() => setSelectedMeal(null)} />
      )}
    </>
  );
}
