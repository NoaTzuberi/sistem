import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';

/** A workout's name in the builder: at most this many characters (the server checks the same). */
export const WORKOUT_TITLE_MAX = 40;

interface WorkoutTitleOptions {
  title: string;
  /** Its letter ("B"): what an emptied name is saved as. */
  defaultTitle: string;
  /** A new workout: the name field takes the focus. */
  autoFocus?: boolean;
  onCommit: (title: string) => void;
}

/**
 * The name field: edits stay local and are saved on blur or Enter (trimmed; empty = the letter); Esc puts
 * back the name it had and leaves the field. A workout still called by its letter shows an EMPTY field
 * (Dec 22: a selected "A" read as a name to keep) — the letter lives in the round badge only. `pick`
 * fills in a suggestion chip and saves it at once.
 */
export function useWorkoutTitle({ title, defaultTitle, autoFocus, onCommit }: WorkoutTitleOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = (name: string) => (name.trim() === defaultTitle ? '' : name);
  const [value, setValue] = useState(() => shown(title));
  const cancelled = useRef(false);

  // Another change of the workout (undo, AI draft, reload) wins over a field that isn't being edited.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setValue(title.trim() === defaultTitle ? '' : title);
  }, [title, defaultTitle]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  function save(name: string) {
    const next = name.trim().slice(0, WORKOUT_TITLE_MAX) || defaultTitle;
    setValue(shown(next));
    if (next !== title) onCommit(next);
  }

  return {
    inputRef,
    value,
    /** No name yet: the suggestion chips show. */
    isEmpty: value.trim() === '',
    pick: (name: string) => save(name),
    onChange: (event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value),
    onBlur: () => {
      if (cancelled.current) {
        cancelled.current = false;
        setValue(shown(title));
        return;
      }
      save(value);
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        event.currentTarget.blur();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        cancelled.current = true;
        event.currentTarget.blur();
      }
    },
  };
}
