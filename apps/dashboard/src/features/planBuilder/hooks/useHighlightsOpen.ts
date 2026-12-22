import { useState } from 'react';

const STORAGE_KEY = 'sistem_highlights_open';

function readOpen(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== '0';
  } catch {
    return true;
  }
}

/** The "דגשים" card's open / closed state, remembered on this device (open by default). */
export function useHighlightsOpen(): [boolean, () => void] {
  const [isOpen, setIsOpen] = useState(readOpen);
  function toggle() {
    setIsOpen((open) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, open ? '0' : '1');
      } catch {
        // Storage blocked: the choice lasts this visit only.
      }
      return !open;
    });
  }
  return [isOpen, toggle];
}
