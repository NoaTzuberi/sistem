import { useState } from 'react';
import type { DragEvent } from 'react';

/**
 * Desktop drag-to-reorder for a workout's rows (native drag and drop; the "↑ ↓" in an open row stay for
 * keyboards and phones). `onMove(from, to)` gets the indexes.
 */
export function useRowDrag(onMove: (from: number, to: number) => void) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  function end() {
    setFrom(null);
    setOver(null);
  }

  return (index: number) => ({
    isDragging: from === index,
    isOver: over === index && from !== null && from !== index,
    onDragStart(event: DragEvent<HTMLElement>) {
      event.dataTransfer.effectAllowed = 'move';
      // The whole row follows the pointer, not just the handle.
      const row = event.currentTarget.closest('li');
      if (row) event.dataTransfer.setDragImage(row, 24, 24);
      setFrom(index);
    },
    onDragEnd: end,
    onDragOver(event: DragEvent<HTMLElement>) {
      if (from === null) return;
      event.preventDefault();
      if (over !== index) setOver(index);
    },
    onDrop(event: DragEvent<HTMLElement>) {
      event.preventDefault();
      if (from !== null && from !== index) onMove(from, index);
      end();
    },
  });
}
