// Gives recipe photos the same fallback throughout the app.
import { useState } from 'react';
import { CookingPot } from 'lucide-react';

export default function MealImage({ meal, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={'meal-image ' + className} aria-hidden="true">
      {meal.image && !failed ? (
        <img src={meal.image} alt="" loading={eager ? 'eager' : 'lazy'} onError={() => setFailed(true)} />
      ) : <CookingPot size={28} strokeWidth={1.4} />}
    </span>
  );
}
