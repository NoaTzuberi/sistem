import { useEffect, useRef, useState } from 'react';

// Per browser: the notice is a one-time explanation, not a consent record.
const STORAGE_KEY = 'sistem.aiNoticeSeen';

function hasSeen(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * "The draft is made with Google's AI…": shown the first time the coach opens the AI sheet, and remembered once
 * she closes it (so it stays put while she reads, and is gone next time).
 */
export function useAiFirstUseNotice(isOpen: boolean): boolean {
  const [isShown, setIsShown] = useState(false);
  const wasShown = useRef(false);

  useEffect(() => {
    if (isOpen) {
      const show = !hasSeen();
      wasShown.current = show;
      setIsShown(show);
      return;
    }
    if (!wasShown.current) return;
    wasShown.current = false;
    setIsShown(false);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* Storage blocked: she sees it again next time. */
    }
  }, [isOpen]);

  return isShown;
}
