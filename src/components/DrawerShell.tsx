import type { ReactNode } from 'react';

interface DrawerShellProps {
  open: boolean;
  onToggle: () => void;
  toggleLabel: string;
  children: ReactNode;
}

export function DrawerShell({ open, onToggle, toggleLabel, children }: DrawerShellProps) {
  return (
    <div className="mpr-root">
      {open ? (
        <aside className="mpr-drawer" aria-label="PR Chapters">
          {children}
        </aside>
      ) : (
        <button
          type="button"
          className="mpr-handle"
          onClick={onToggle}
          aria-expanded={false}
          title="Expand PR chapters drawer"
        >
          {toggleLabel} ›
        </button>
      )}
    </div>
  );
}
