import { useCallback, useEffect, useState } from 'react';

export interface SelectionSnapshot {
  text: string;
  surroundingContext: string;
  x: number;
  y: number;
}

const SHADOW_HOST_ID = 'modern-pr-reviewer-shadow-host';

function isInsideOwnShadowHost(event?: Event): boolean {
  if (!event) return false;
  if (typeof event.composedPath === 'function') {
    for (const node of event.composedPath()) {
      if (node instanceof HTMLElement && node.id === SHADOW_HOST_ID) return true;
      if (node instanceof ShadowRoot && node.host.id === SHADOW_HOST_ID) return true;
    }
  }
  const target = event.target;
  if (!(target instanceof Node)) return false;
  if (target instanceof HTMLElement && target.id === SHADOW_HOST_ID) return true;
  const root = target.getRootNode();
  return root instanceof ShadowRoot && root.host.id === SHADOW_HOST_ID;
}

function getSelectionRect(sel: Selection): DOMRect | null {
  if (sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  if (rect.width > 0 || rect.height > 0) return rect;
  const rects = range.getClientRects();
  return rects.length > 0 ? rects[rects.length - 1] : null;
}

function clampPosition(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(12, Math.min(window.innerWidth - 260, x)),
    y: Math.max(12, Math.min(window.innerHeight - 48, y)),
  };
}

function extractDomSurroundingContext(sel: Selection): string {
  if (sel.rangeCount === 0) return '';
  const node = sel.getRangeAt(0).commonAncestorContainer;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  if (!el) return '';

  // For GitHub/GitLab/Bitbucket diff tables, grab surrounding rows
  const row = el.closest('tr, .diff-line, .view-line');
  if (row && row.parentElement) {
    const siblings = Array.from(row.parentElement.children);
    const idx = siblings.indexOf(row);
    if (idx >= 0) {
      const slice = siblings.slice(Math.max(0, idx - 12), Math.min(siblings.length, idx + 20));
      const joined = slice
        .map((r) => (r.textContent ?? '').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
      if (joined.length >= 20) return joined.slice(0, 4000);
    }
  }

  const block = el.closest('pre, code, article, section, p, li, div');
  return (block?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 2500);
}

async function readMonacoSelection(): Promise<{ text: string; surroundingContext: string }> {
  if (!document.querySelector('.monaco-editor:not(.rename-box)')) {
    return { text: '', surroundingContext: '' };
  }
  try {
    const res = (await chrome.runtime.sendMessage({
      type: 'READ_MONACO_SELECTION',
    })) as { ok?: boolean; text?: string; surroundingContext?: string } | undefined;
    return {
      text: res?.ok && res.text ? res.text.trim() : '',
      surroundingContext: res?.ok && res.surroundingContext ? res.surroundingContext.trim() : '',
    };
  } catch {
    return { text: '', surroundingContext: '' };
  }
}

export function usePageSelection(paused: boolean): {
  selection: SelectionSnapshot | null;
  clearSelection: () => void;
} {
  const [selection, setSelection] = useState<SelectionSnapshot | null>(null);

  useEffect(() => {
    if (paused) return;

    const readSelection = async (fallbackX?: number, fallbackY?: number) => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
        const text = sel.toString().trim();
        if (text.length >= 2) {
          const rect = getSelectionRect(sel);
          const pos = rect
            ? clampPosition(rect.right - 20, rect.top > 48 ? rect.top - 40 : rect.bottom + 8)
            : clampPosition(fallbackX ?? window.innerWidth / 2, (fallbackY ?? 120) - 40);
          setSelection({
            text: text.slice(0, 4000),
            surroundingContext: extractDomSurroundingContext(sel),
            ...pos,
          });
          return;
        }
      }

      // Fallback for Monaco Editor (Azure DevOps diff view), which does not populate window.getSelection()
      const monaco = await readMonacoSelection();
      if (monaco.text.length >= 2) {
        const pos = clampPosition(
          (fallbackX ?? window.innerWidth / 2) - 40,
          (fallbackY ?? 160) > 54 ? (fallbackY ?? 160) - 42 : (fallbackY ?? 160) + 14,
        );
        setSelection({
          text: monaco.text.slice(0, 4000),
          surroundingContext: monaco.surroundingContext,
          ...pos,
        });
        return;
      }

      setSelection(null);
    };

    const handleMouseUp = (event: MouseEvent) => {
      if (isInsideOwnShadowHost(event)) return;
      const { clientX, clientY } = event;
      window.setTimeout(() => void readSelection(clientX, clientY), 20);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (isInsideOwnShadowHost(event)) return;
      if (event.key === 'Escape') {
        setSelection(null);
        return;
      }
      if (event.shiftKey || event.key === 'a' || event.key === 'A') {
        void readSelection();
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (isInsideOwnShadowHost(event)) return;
      setSelection(null);
    };

    document.addEventListener('mouseup', handleMouseUp, true);
    document.addEventListener('keyup', handleKeyUp, true);
    document.addEventListener('mousedown', handleMouseDown, true);

    return () => {
      document.removeEventListener('mouseup', handleMouseUp, true);
      document.removeEventListener('keyup', handleKeyUp, true);
      document.removeEventListener('mousedown', handleMouseDown, true);
    };
  }, [paused]);

  const clearSelection = useCallback(() => setSelection(null), []);

  return {
    selection,
    clearSelection,
  };
}
