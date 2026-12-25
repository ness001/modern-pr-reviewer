/**
 * Triggers the host PR page's native inline comment button near the current selection.
 * Returns true if a native comment trigger was found and clicked.
 */
export function triggerNativePrComment(selectionY?: number): boolean {
  // 1. Azure DevOps: native floating add-comment widget or gutter button
  const adoButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      'button.repos-add-comment-widget, button.repos-add-comment-button',
    ),
  );
  if (adoButtons.length > 0) {
    // Prefer the visible widget button (y >= 0 and inside viewport), or closest vertically to selectionY
    const visible = adoButtons.filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top >= 0 && r.top <= window.innerHeight;
    });
    const pool = visible.length > 0 ? visible : adoButtons;
    let best = pool[0];
    if (typeof selectionY === 'number' && pool.length > 1) {
      let bestDist = Number.POSITIVE_INFINITY;
      for (const b of pool) {
        const r = b.getBoundingClientRect();
        const dist = Math.abs(r.top + r.height / 2 - selectionY);
        if (dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
    }
    best.click();
    return true;
  }

  // 2. GitHub / GitLab / Bitbucket: look up the diff row enclosing the current DOM selection
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0) {
    const node = sel.getRangeAt(0).endContainer;
    const el = node instanceof HTMLElement ? node : node.parentElement;
    const row = el?.closest('tr, .diff-line, .line_holder');
    if (row) {
      const btn = row.querySelector<HTMLButtonElement>(
        'button.add-line-comment, button[aria-label*="Add a comment" i], button[aria-label*="comment" i], button.js-add-diff-note-button',
      );
      if (btn) {
        btn.click();
        return true;
      }
    }
  }

  // 3. Fallback: nearest visible add-line-comment button on screen
  const genericButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      'button.add-line-comment, button.js-add-diff-note-button, button[aria-label*="Add a comment" i]',
    ),
  ).filter((b) => {
    const r = b.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top >= 0 && r.top <= window.innerHeight;
  });

  if (genericButtons.length > 0) {
    let best = genericButtons[0];
    if (typeof selectionY === 'number') {
      let bestDist = Number.POSITIVE_INFINITY;
      for (const b of genericButtons) {
        const r = b.getBoundingClientRect();
        const dist = Math.abs(r.top + r.height / 2 - selectionY);
        if (dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
    }
    best.click();
    return true;
  }

  return false;
}
