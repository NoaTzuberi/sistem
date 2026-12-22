import { useEffect, useRef } from 'react';

/**
 * The week calendar scrolls sideways when its seven days don't fit: on load (and when the week changes) it brings
 * today's column (`[data-today]`) to the start side — inside the row only, never the page.
 */
export function useScrollToToday<T extends HTMLElement>(weekKey: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const row = ref.current;
    const today = row?.querySelector<HTMLElement>('[data-today]');
    if (!row || !today || row.scrollWidth <= row.clientWidth) return;
    const rowBox = row.getBoundingClientRect();
    const dayBox = today.getBoundingClientRect();
    if (dayBox.left >= rowBox.left && dayBox.right <= rowBox.right) return;
    const rtl = getComputedStyle(row).direction === 'rtl';
    row.scrollBy({ left: rtl ? dayBox.right - rowBox.right : dayBox.left - rowBox.left });
  }, [weekKey]);
  return ref;
}
