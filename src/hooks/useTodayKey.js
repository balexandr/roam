import { useState, useEffect } from 'react';
import { getTodayKey } from '../utils/game';

// Dev only: ?date=YYYY-MM-DD previews another day's puzzle.
function devDate() {
  if (!import.meta.env.DEV) return null;
  const d = new URLSearchParams(window.location.search).get('date');
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

// Today's puzzle date (US Eastern), kept current while the tab stays open:
// re-checked every 30s and whenever the tab comes back into view.
export function useTodayKey() {
  const [dateKey, setDateKey] = useState(() => devDate() || getTodayKey());
  useEffect(() => {
    if (devDate()) return undefined;
    const check = () => setDateKey(getTodayKey());
    const id = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);
  return dateKey;
}
