import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAnchoredMenu } from '../../../hooks/useAnchoredMenu';
import { Icon } from '../Icon/Icon';
import './ActionMenu.css';

export interface ActionMenuItem {
  id: string;
  label: string;
  disabled?: boolean;
  /** A destructive action: Cherry Rose text. */
  danger?: boolean;
  onSelect: () => void;
}

interface ActionMenuProps {
  /** The accessible name of the round "⋯" button. */
  label: string;
  items: ActionMenuItem[];
  /** floating = white on the canvas · ghost = small and transparent, on a workout's hero band. */
  variant?: 'floating' | 'ghost';
}

/**
 * The round "⋯" button and its menu of secondary actions. The menu is portaled to the body (Dec 22: a
 * header card with `overflow: clip` hid "סיום ליווי"), placed under the button — or above it when there is
 * no room — and grows from it. A press outside or Esc closes it (Esc gives the focus back to the button);
 * ↑ ↓ Home End move between the items. While closed the menu is not in the page.
 */
export function ActionMenu({ label, items, variant = 'floating' }: ActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const anchored = useAnchoredMenu(isOpen, buttonRef, menuRef);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !menuRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen]);

  // Keyboard users land on the first action they can take, once the menu has its place.
  useEffect(() => {
    if (anchored.isPlaced) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus({ preventScroll: true });
  }, [anchored.isPlaced]);

  function close(returnFocus: boolean) {
    setIsOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      // The menu's Esc must not also close a sheet or drawer under it.
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      setIsOpen(false);
      return;
    }
    const enabled = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [])];
    const current = enabled.indexOf(document.activeElement as HTMLElement);
    let next: number;
    if (event.key === 'ArrowDown') next = (current + 1) % enabled.length;
    else if (event.key === 'ArrowUp') next = (current - 1 + enabled.length) % enabled.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = enabled.length - 1;
    else return;
    event.preventDefault();
    enabled[next]?.focus();
  }

  function select(item: ActionMenuItem) {
    close(true);
    item.onSelect();
  }

  return (
    <div className="action-menu" ref={containerRef} onKeyDown={isOpen ? handleKeyDown : undefined}>
      <button
        ref={buttonRef}
        className={`action-menu-button action-menu-button-${variant}`}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <Icon name="more" className="action-menu-dots" />
      </button>

      {isOpen &&
        createPortal(
          // React events still bubble to the container (Esc, the arrow keys) through the portal.
          <div
            className={anchored.isPlaced ? `action-menu-list action-menu-list-${anchored.placement}` : 'action-menu-list action-menu-list-measuring'}
            id={menuId}
            ref={menuRef}
            role="menu"
            aria-label={label}
            style={anchored.style}
          >
            {items.map((item) => (
              <button
                key={item.id}
                className={item.danger ? 'action-menu-item action-menu-item-danger' : 'action-menu-item'}
                type="button"
                role="menuitem"
                tabIndex={-1}
                disabled={item.disabled}
                onClick={() => select(item)}
              >
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
