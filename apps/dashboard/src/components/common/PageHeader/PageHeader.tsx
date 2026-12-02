import type { ReactNode } from 'react';
import './PageHeader.css';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Sits at the end of the header (a range control, inline numbers). */
  children?: ReactNode;
  /** The display face (Karantina in Hebrew) instead of the dashboard's light heading. */
  isDisplayTitle?: boolean;
}

/** The large, light page title of the dashboard, with a quiet line under it. */
export function PageHeader({ title, subtitle, children, isDisplayTitle = false }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-heading">
        <h1 className={isDisplayTitle ? 'page-title page-title-display' : 'page-title'}>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children}
    </header>
  );
}
