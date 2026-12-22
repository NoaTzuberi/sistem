import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/**
 * A text clamped by CSS (line-clamp): `isClamped` = some of it is hidden, so the screen offers "עוד";
 * `expand` shows all of it. Measured after layout and again when the box is resized (a narrower
 * screen, a font that loaded late). `text` re-measures when the words change.
 */
export function useLineClamp<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null);
  const [isClamped, setIsClamped] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || isExpanded) return;
    // +1: rounding of fractional line heights must not read as a hidden line.
    const measure = () => setIsClamped(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, isExpanded]);

  const expand = useCallback(() => setIsExpanded(true), []);
  return { ref, isClamped: isClamped && !isExpanded, isExpanded, expand };
}
