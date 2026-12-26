import { useState, type ReactNode } from 'react';

interface CollapsibleSectionProps {
  title: string;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleSection({
  title,
  badge,
  defaultOpen = true,
  children,
}: CollapsibleSectionProps) {
  const [expanded, setExpanded] = useState(defaultOpen);

  return (
    <section className="mpr-card">
      <button
        type="button"
        className="mpr-card-head"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <span className={`mpr-card-chevron ${expanded ? 'mpr-card-chevron-open' : ''}`} aria-hidden="true">
          ▸
        </span>
        <span className="mpr-card-title">{title}</span>
        {badge}
      </button>
      {expanded && <div className="mpr-card-body">{children}</div>}
    </section>
  );
}
