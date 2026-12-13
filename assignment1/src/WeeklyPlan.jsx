// Shows the same saved meals in weekly and monthly views.
import { useEffect, useState } from 'react';
import { CalendarDays, CalendarArrowDown, Check, ChevronLeft, ChevronRight, Printer, Search, Trash2 } from 'lucide-react';
import { getRecipe, useArabicText } from './api.js';
import MealImage from './MealImage.jsx';
import { canPlanOn, dayName, formatDay, formatMonth, formatNumber, formatWeek, monthDays, shiftDay, shiftMonth, shortDayName, weekDays } from './week.js';

function PlannedMeal({
  active, today, editable, entry, entries, checked, ingredientNumbers, name, language, t,
  onAddAll, onRememberIngredients, onOpen, onMove, onRemove,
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
            <bdi>{name}</bdi>
          </button>
          {ingredientNumbers ? (
            <span className="have-count" role="status"><Check size={15} /> {t(
              `${haveCount} of ${ingredientNumbers.length} on hand`,
              `المتوفر: ${formatNumber(haveCount, language)} من ${formatNumber(ingredientNumbers.length, language)}`,
            )}</span>
          ) : <span className="muted ingredient-status">{ingredientsUnavailable
            ? t('Ingredient count unavailable', 'عدد المكوّنات غير متاح')
            : t('Loading ingredients…', 'جارٍ تحميل المكوّنات…')}</span>}
        </div>
        {editable && (
          <div className="planned-actions">
            {ingredientNumbers && (
              <button type="button" className="button ingredient-quick-add" disabled={haveCount === ingredientNumbers.length}
                title={t('Mark all ingredients as on hand', 'ضع علامة على جميع المكوّنات كمتوفرة')}
                onClick={() => onAddAll(mealId, ingredientNumbers, entry.date)}>
                <Check size={16} /> {t('Add all items', 'ضع علامة على الكل')}
              </button>
            )}
            <button type="button" className="icon-button" aria-pressed={moving}
              aria-label={t('Move ', 'انقل ') + name} title={t('Move meal', 'انقل الوجبة')} onClick={() => setMoving(!moving)}>
              <CalendarArrowDown size={18} />
            </button>
            <button type="button" className="icon-button" aria-label={t('Remove ', 'أزل ') + name}
              title={t('Remove meal', 'أزل الوجبة')} onClick={() => onRemove(entry)}>
              <Trash2 size={18} />
            </button>
          </div>
        )}
      </div>

      {editable && moving && (
        <form className="move-form" onSubmit={submitMove}>
          <label>
            {t('New date', 'التاريخ الجديد')}
            <input type="date" min={today} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} required />
          </label>
          <button type="submit" className="button" disabled={!targetAllowed || duplicate || targetDate === entry.date}>{t('Move meal', 'انقل الوجبة')}</button>
          {targetDate && !targetAllowed && <p role="status">{t('Choose today or a future date.', 'اختر اليوم أو تاريخًا مستقبليًا.')}</p>}
          {targetAllowed && duplicate && <p role="status">{t('This meal is already on that day.', 'هذه الوجبة موجودة في ذلك اليوم بالفعل.')}</p>}
        </form>
      )}
    </li>
  );
}

export default function WeeklyPlan({
  active, today, anchor, entries, checked, ingredientNumbers, language, t, onAddAllIngredients, onRememberIngredients,
  onDateChange, onOpenMeal, onMoveMeal, onRemoveMeal, onBrowse,
}) {
  const [view, setView] = useState('week');
  const [pdfStatus, setPdfStatus] = useState('idle');
  const monthly = view === 'month';
  const days = monthly ? monthDays(anchor) : weekDays(anchor).map((date) => ({ date, inMonth: true }));
  const mealsByDate = new Map();
  for (const entry of entries) {
    if (!mealsByDate.has(entry.date)) mealsByDate.set(entry.date, []);
    mealsByDate.get(entry.date).push(entry);
  }
  const visibleMeals = days.flatMap(({ date, inMonth }) => inMonth ? mealsByDate.get(date) ?? [] : []);
  const text = useArabicText(visibleMeals.map(({ meal }) => meal.name), language, active);
  const title = monthly ? formatMonth(anchor, language) : formatWeek(days.map(({ date }) => date), language);
  const visibleDetails = monthly ? [anchor] : days.map(({ date }) => date);

  function navigate(direction) {
    onDateChange(monthly ? shiftMonth(anchor, direction) : shiftDay(anchor, 7 * direction));
  }

  async function printCalendar() {
    setPdfStatus('working');
    try {
      const result = await saveCalendarPdf({ title, view, days, mealsByDate, visibleMeals, anchor, language, t, text });
      setPdfStatus(result === 'print' ? 'print' : 'idle');
    } catch (error) {
      console.error('Calendar PDF export failed:', error);
      setPdfStatus('error');
    }
  }

  return (
    <div className="weekly-plan">
      <div className="plan-heading">
        <h1 id="plan-title">{t('Meal Calendar', 'تقويم الوجبات')}</h1>
        <p>{t('Plan meals for today and upcoming days. Past dates are read-only.', 'خطط لوجبات اليوم والأيام القادمة. التواريخ السابقة للعرض فقط.')}</p>
      </div>

      <div className="week-toolbar">
        <h2><CalendarDays size={21} /> {title}</h2>
        <div className="calendar-controls">
          <div className="week-controls" role="group" aria-label={t('Calendar view', 'عرض التقويم')}>
            <button className="button calendar-view" type="button" aria-pressed={!monthly} onClick={() => setView('week')}>{t('Week', 'أسبوع')}</button>
            <button className="button calendar-view" type="button" aria-pressed={monthly} onClick={() => setView('month')}>{t('Month', 'شهر')}</button>
          </div>
          <div className="week-controls" role="group" aria-label={t('Calendar navigation', 'التنقل في التقويم')}>
            <button className="icon-button" type="button" aria-label={t('Previous ' + view, monthly ? 'الشهر السابق' : 'الأسبوع السابق')} onClick={() => navigate(-1)}>
              <ChevronLeft className="directional-icon" size={21} />
            </button>
            <button className="button" type="button" onClick={() => onDateChange(today)}>{t('This ' + view, monthly ? 'هذا الشهر' : 'هذا الأسبوع')}</button>
            <button className="icon-button" type="button" aria-label={t('Next ' + view, monthly ? 'الشهر التالي' : 'الأسبوع التالي')} onClick={() => navigate(1)}>
              <ChevronRight className="directional-icon" size={21} />
            </button>
          </div>
          <button className="button" type="button" disabled={pdfStatus === 'working'} onClick={printCalendar}>
            <Printer size={17} /> {pdfStatus === 'working' ? t('Preparing PDF…', 'جارٍ تجهيز ملف PDF…') : t('Print / PDF', 'طباعة / PDF')}
          </button>
        </div>
      </div>

      {pdfStatus === 'error' && <p role="alert" className="plan-notice">{t('The PDF could not be created. Try again.', 'تعذّر إنشاء ملف PDF. أعد المحاولة.')}</p>}
      {pdfStatus === 'print' && <p role="status" className="plan-notice">{t(
        'Use the browser’s print dialog to print or save as PDF.',
        'استخدم نافذة الطباعة في المتصفح للطباعة أو الحفظ بصيغة PDF.',
      )}</p>}

      {visibleMeals.length === 0 && (
        <div className="plan-notice">
          <span>{t(`Nothing on the plan this ${view}.`, monthly ? 'لا توجد وجبات مخططة لهذا الشهر.' : 'لا توجد وجبات مخططة لهذا الأسبوع.')}</span>
          <button type="button" className="text-button" onClick={onBrowse}><Search size={16} /> {t('Find a recipe', 'ابحث عن وصفة')}</button>
        </div>
      )}

      {monthly && (
        <div className="month-grid" role="group" aria-label={title}>
          {days.slice(0, 7).map(({ date }) => (
            <span className="month-weekday" key={date}>{shortDayName(date, language)}</span>
          ))}
          {days.map(({ date, inMonth }) => {
            const meals = mealsByDate.get(date) ?? [];
            if (!inMonth) return <span className="month-padding" key={date} aria-hidden="true" />;
            return (
              <button className="month-day" key={date} type="button" aria-pressed={date === anchor}
                aria-current={date === today ? 'date' : undefined}
                aria-label={dayName(date, language) + ' ' + formatDay(date, language) + t(
                  ', ' + meals.length + (meals.length === 1 ? ' meal' : ' meals'),
                  `، عدد الوجبات: ${formatNumber(meals.length, language)}`,
                )}
                onClick={() => onDateChange(date)}>
                <time dateTime={date}>{formatNumber(Number(date.slice(-2)), language)}</time>
                {meals.slice(0, 2).map(({ meal }) => <bdi className="month-meal-name" key={meal.id}>{text(meal.name)}</bdi>)}
                {meals.length > 2 && <span className="month-meal-name">{t(`+${meals.length - 2} more`, `${formatNumber(meals.length - 2, language)} أخرى`)}</span>}
              </button>
            );
          })}
        </div>
      )}

      <div className="week-days">
        {visibleDetails.map((date) => {
          const meals = mealsByDate.get(date) ?? [];
          const editable = canPlanOn(date, today);
          return (
            <section className={'plan-day' + (editable ? (date === today ? ' today' : '') : ' past-day')}
              key={date} aria-label={dayName(date, language) + ' ' + formatDay(date, language)}>
              <div className="day-heading">
                <h3>{dayName(date, language)}</h3>
                <time dateTime={date}>{formatDay(date, language)}</time>
                {date === today && <span>{t('Today', 'اليوم')}</span>}
                {!editable && <span>{t('Past', 'سابق')}</span>}
              </div>
              {meals.length ? (
                <ul className="planned-meals">
                  {meals.map((entry) => (
                    <PlannedMeal key={entry.meal.id} active={active} today={today} editable={editable} entry={entry} entries={entries}
                      name={text(entry.meal.name)} language={language} t={t}
                      checked={checked[entry.meal.id] ?? []} ingredientNumbers={ingredientNumbers[entry.meal.id]}
                      onAddAll={onAddAllIngredients} onRememberIngredients={onRememberIngredients}
                      onOpen={onOpenMeal} onMove={onMoveMeal} onRemove={onRemoveMeal} />
                  ))}
                </ul>
              ) : <p className="empty-day">{t('No meals planned', 'لا توجد وجبات مخططة')}</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function append(parent, tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

async function loadPdfPhotos(entries) {
  const urls = [...new Set(entries.map(({ meal }) => meal.image).filter(Boolean))];
  const photos = new Map();
  const signal = AbortSignal.timeout(8000);
  for (let start = 0; start < urls.length && !signal.aborted; start += 6) {
    await Promise.all(urls.slice(start, start + 6).map(async (url) => {
      try {
        const response = await fetch(url, { signal });
        if (!response.ok) return;
        const blob = await response.blob();
        if (blob.type.startsWith('image/')) {
          const thumbnail = await makePdfThumbnail(blob);
          if (thumbnail) photos.set(url, thumbnail);
        }
      } catch {
        // A missing or unreadable photo should not prevent the calendar from printing.
      }
    }));
  }
  return photos;
}

async function makePdfThumbnail(blob) {
  const source = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    const size = Math.min(image.naturalWidth, image.naturalHeight, 128);
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context || !size) return;
    const crop = Math.min(image.naturalWidth, image.naturalHeight);
    context.drawImage(image, (image.naturalWidth - crop) / 2, (image.naturalHeight - crop) / 2,
      crop, crop, 0, 0, size, size);
    const thumbnail = canvas.toDataURL('image/jpeg', 0.85);
    if (thumbnail.startsWith('data:image/jpeg')) return thumbnail;
  } finally {
    URL.revokeObjectURL(source);
  }
}

async function saveCalendarPdf({ title, view, days, mealsByDate, visibleMeals, anchor, language, t, text }) {
  const monthly = view === 'month';
  const report = document.createElement('div');
  report.className = 'calendar-pdf';
  report.lang = language;
  report.dir = language === 'ar' ? 'rtl' : 'ltr';
  append(report, 'h1', t('Meal Calendar', 'تقويم الوجبات'));
  append(report, 'h2', title);
  const photos = await loadPdfPhotos(visibleMeals);
  if (monthly) {
    const headings = append(report, 'div', undefined, 'pdf-month-row');
    for (const { date } of days.slice(0, 7)) append(headings, 'strong', shortDayName(date, language));
  }

  let row = report;
  for (const [index, { date, inMonth }] of days.entries()) {
    if (monthly && index % 7 === 0) row = append(report, 'div', undefined, 'pdf-month-row');
    const cell = append(row, 'section', undefined, 'pdf-day');
    if (!inMonth) continue;
    append(cell, 'h3', monthly
      ? formatNumber(Number(date.slice(-2)), language)
      : dayName(date, language) + ' ' + formatDay(date, language));
    const meals = mealsByDate.get(date) ?? [];
    if (meals.length) {
      const list = append(cell, 'ul');
      for (const { meal } of meals) {
        const item = append(list, 'li', undefined, 'pdf-meal');
        const photo = photos.get(meal.image);
        if (photo) {
          const image = append(item, 'img');
          image.src = photo;
          image.alt = '';
        }
        append(item, 'bdi', text(meal.name));
      }
    } else if (!monthly) {
      append(cell, 'p', t('No meals planned', 'لا توجد وجبات مخططة'));
    }
  }

  let overlay;
  try {
    const { default: html2pdf } = await import('html2pdf.js');
    const worker = html2pdf().set({
      margin: 10,
      filename: 'meal-calendar-' + view + '-' + (monthly ? anchor.slice(0, 7) : days[0].date) + '.pdf',
      pagebreak: { mode: 'css', avoid: monthly ? '.pdf-month-row' : '.pdf-day' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: monthly ? 'landscape' : 'portrait' },
    }).from(report).toContainer();
    overlay = await worker.get('overlay');
    const container = await worker.get('container');
    const { width, height } = container.getBoundingClientRect();
    // Keep the full capture within the canvas budget of mobile browsers.
    const scale = Math.min(2, Math.sqrt(2500000 / (width * height)), 8192 / Math.max(width, height));
    if (!width || !height || scale < 0.75) {
      throw new Error('Calendar exceeds the usable canvas size.');
    }
    await worker.set({ html2canvas: { scale, backgroundColor: '#ffffff' } }).save();
    return 'download';
  } catch (error) {
    console.warn('Using browser print for the calendar:', error);
  } finally {
    overlay?.remove();
  }

  await printCalendarReport(report, monthly);
  return 'print';
}

async function printCalendarReport(report, monthly) {
  document.body.querySelector(':scope > .calendar-print-report')?.remove();
  report.classList.add('calendar-print-report', monthly ? 'calendar-print-month' : 'calendar-print-week');
  document.body.append(report);
  // Let the browser decode the embedded thumbnails before opening its print dialog.
  await Promise.allSettled([...report.querySelectorAll('img')].map((image) => image.decode()));
  const cleanup = () => report.remove();
  window.addEventListener('afterprint', cleanup, { once: true });
  try {
    window.print();
  } catch (error) {
    window.removeEventListener('afterprint', cleanup);
    cleanup();
    throw error;
  }
}
