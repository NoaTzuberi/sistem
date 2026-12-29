import type { SVGAttributes } from 'react';
import { BODY_ICONS } from '@sistem/shared';
import type { BodyIconId, BodyIconNode } from '@sistem/shared';
import './BodyIcon.css';

export type BodyIconSize = 'sm' | 'md' | 'lg' | 'xl';

interface BodyIconProps {
  name: BodyIconId;
  /** sm 20 · md 24 · lg 32 · xl 38 px (tokens --size-body-icon-*). */
  size?: BodyIconSize;
  className?: string;
}

// The shared data keeps the SVG attributes as written (kebab-case); React wants camelCase.
function toProps(attrs: Record<string, string>): SVGAttributes<SVGElement> {
  return Object.fromEntries(
    Object.entries(attrs).map(([key, value]) => [key === 'class' ? 'className' : key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), value]),
  );
}

function renderNode(node: BodyIconNode, key: number) {
  const props = { key, ...toProps(node.attrs) };
  const children = node.children?.map(renderNode);
  if (node.tag === 'g') return <g {...props}>{children}</g>;
  if (node.tag === 'circle') return <circle {...props} />;
  return <path {...props} />;
}

/**
 * A workout type's body-region icon (the owner's set, @sistem/shared bodyIcons): a faint body with the trained
 * region solid, in currentColor. Decorative — the control around it carries the name.
 */
export function BodyIcon({ name, size = 'md', className }: BodyIconProps) {
  const shape = BODY_ICONS[name];
  return (
    <svg
      className={['body-icon', `body-icon-${size}`, className].filter(Boolean).join(' ')}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      {...toProps(shape.attrs)}
    >
      {shape.children.map(renderNode)}
    </svg>
  );
}
