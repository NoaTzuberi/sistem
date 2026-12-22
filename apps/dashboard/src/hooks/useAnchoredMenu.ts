import { useCallback, useLayoutEffect, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';

/** The gap between the button and its menu, and the menu's minimum distance from the screen edge. */
const GAP = 8;
const EDGE = 8;

export type MenuPlacement = 'down' | 'up';

/**
 * Where a portaled menu goes (position: fixed): under its button, its inline end lined up with the
 * button's; above it when there is no room below (and more room above); kept inside the screen.
 * Follows the button while the page scrolls or resizes. Returns CSS variables for the menu.
 */
export function useAnchoredMenu(isOpen: boolean, buttonRef: RefObject<HTMLElement | null>, menuRef: RefObject<HTMLElement | null>) {
  const [position, setPosition] = useState<{ top: number; left: number; placement: MenuPlacement } | null>(null);

  const place = useCallback(() => {
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!button || !menu) return;
    const anchor = button.getBoundingClientRect();
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const roomBelow = window.innerHeight - anchor.bottom - GAP - EDGE;
    const roomAbove = anchor.top - GAP - EDGE;
    const placement: MenuPlacement = height > roomBelow && roomAbove > roomBelow ? 'up' : 'down';
    const top = placement === 'down' ? anchor.bottom + GAP : anchor.top - GAP - height;
    // The menu's end edge meets the button's end edge (its left side in right-to-left).
    const isRtl = getComputedStyle(button).direction === 'rtl';
    const preferredLeft = isRtl ? anchor.left : anchor.right - width;
    const left = Math.min(Math.max(preferredLeft, EDGE), window.innerWidth - width - EDGE);
    setPosition({ top: Math.max(top, EDGE), left, placement });
  }, [buttonRef, menuRef]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setPosition(null);
      return;
    }
    place();
    // Capture: a scroll of any scrolling box under the button moves it too.
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [isOpen, place]);

  const style = position ? ({ '--menu-top': `${position.top}px`, '--menu-left': `${position.left}px` } as CSSProperties) : undefined;
  return { style, placement: position?.placement ?? 'down', isPlaced: position !== null };
}
