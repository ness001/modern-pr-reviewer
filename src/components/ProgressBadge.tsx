interface ProgressBadgeProps {
  done: number;
  total: number;
}

export function ProgressBadge({ done, total }: ProgressBadgeProps) {
  const complete = total > 0 && done === total;
  return (
    <span className={`mpr-badge ${complete ? 'mpr-badge-done' : ''}`}>
      {done}/{total}
    </span>
  );
}
