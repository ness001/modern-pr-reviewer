export const DRAWER_WIDTH = 320;

export const DRAWER_STYLES = `
  :host {
    all: initial;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    font-size: 13px;
  }
  * { box-sizing: border-box; }
  .mpr-root {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    z-index: 2147483000;
    display: flex;
    align-items: flex-start;
    pointer-events: none;
  }
  .mpr-handle {
    pointer-events: auto;
    margin-top: 10px;
    padding: 6px 10px;
    border: 1px solid #cbd5e1;
    border-left: none;
    border-radius: 0 8px 8px 0;
    background: #ffffff;
    color: #0f172a;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 2px 2px 8px rgba(15, 23, 42, 0.08);
    transition: background-color 140ms ease, transform 120ms ease;
    animation: mpr-slide-in-left 160ms cubic-bezier(0.2, 0, 0, 1);
  }
  .mpr-handle:hover { background: #f1f5f9; }
  .mpr-handle:active { transform: translateX(1px); }
  .mpr-drawer {
    pointer-events: auto;
    width: ${DRAWER_WIDTH}px;
    height: 100%;
    background: #f8fafc;
    border-right: 1px solid #cbd5e1;
    box-shadow: 2px 0 12px rgba(15, 23, 42, 0.08);
    display: flex;
    flex-direction: column;
    animation: mpr-slide-in-left 180ms cubic-bezier(0.2, 0, 0, 1);
  }
  @keyframes mpr-slide-in-left {
    from { opacity: 0.6; transform: translateX(-14px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes mpr-pop-in {
    from { opacity: 0; transform: translateY(6px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes mpr-fade-down {
    from { opacity: 0; transform: translateY(-3px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .mpr-header {
    padding: 10px 12px;
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
    flex-shrink: 0;
  }
  .mpr-header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .mpr-title { font-weight: 700; font-size: 13px; color: #0f172a; }
  .mpr-meta { font-size: 11px; color: #64748b; margin-top: 2px; }
  .mpr-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
  .mpr-icon-btn {
    width: 26px;
    height: 26px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #ffffff;
    color: #334155;
    cursor: pointer;
    font-size: 13px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;
  }
  .mpr-icon-btn:hover:not(:disabled) { background: #f1f5f9; border-color: #94a3b8; }
  .mpr-icon-btn:active:not(:disabled) { transform: scale(0.95); }
  .mpr-icon-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .mpr-badge {
    padding: 2px 7px;
    border-radius: 999px;
    background: #e2e8f0;
    color: #334155;
    font-size: 11px;
    font-weight: 600;
    flex-shrink: 0;
  }
  .mpr-badge-done { background: #dcfce7; color: #166534; }
  .mpr-switch {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding: 8px 12px;
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
    flex-shrink: 0;
  }
  .mpr-switch-2 { grid-template-columns: 1fr 1fr; }
  .mpr-switch-3 { grid-template-columns: 1fr 1fr 1fr; }
  .mpr-drawer-concepts {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mpr-tab {
    padding: 6px 8px;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    background: #f8fafc;
    color: #475569;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .mpr-tab:hover:not(:disabled):not(.mpr-tab-active) {
    background: #f1f5f9;
    color: #0f172a;
  }
  .mpr-tab-active {
    background: #0f172a;
    color: #ffffff;
    border-color: #0f172a;
  }
  .mpr-tab:disabled { opacity: 0.45; cursor: not-allowed; }
  .mpr-content {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 10px 12px 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mpr-banner {
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 12px;
    line-height: 1.4;
    flex-shrink: 0;
  }
  .mpr-banner-info { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }
  .mpr-banner-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
  .mpr-banner-empty { background: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; }
  .mpr-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    flex-shrink: 0;
  }
  .mpr-card-head {
    width: 100%;
    padding: 9px 10px;
    border: none;
    border-radius: 8px;
    background: #ffffff;
    display: flex;
    align-items: flex-start;
    gap: 6px;
    cursor: pointer;
    text-align: left;
    transition: background-color 140ms ease;
  }
  .mpr-card-head:hover { background: #f8fafc; }
  .mpr-card-chevron {
    color: #64748b;
    width: 12px;
    flex-shrink: 0;
    line-height: 1.35;
    display: inline-block;
    transform-origin: center;
    transition: transform 150ms cubic-bezier(0.2, 0, 0, 1);
  }
  .mpr-card-chevron-open { transform: rotate(90deg); }
  .mpr-card-title { flex: 1; font-weight: 600; color: #0f172a; font-size: 12.5px; line-height: 1.35; }
  .mpr-card-body {
    padding: 2px 10px 10px;
    border-top: 1px solid #f1f5f9;
    animation: mpr-fade-down 140ms ease-out;
  }
  .mpr-summary {
    margin: 6px 0 8px;
    color: #475569;
    font-size: 12px;
    line-height: 1.45;
  }
  .mpr-file-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
  .mpr-file-item {
    border-radius: 6px;
  }
  .mpr-file-key {
    background: transparent;
  }
  .mpr-file-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border-radius: 6px;
    transition: background-color 120ms ease;
  }
  .mpr-file-row:hover { background: #f1f5f9; }
  .mpr-file-read { opacity: 0.7; }
  .mpr-checkbox { margin: 0; cursor: pointer; flex-shrink: 0; }
  .mpr-file-name-line {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .mpr-key-star {
    color: #2563eb;
    font-size: 11px;
    line-height: 1;
    flex-shrink: 0;
  }
  .mpr-file-info-btn {
    width: 20px;
    height: 20px;
    border: 1px solid #cbd5e1;
    border-radius: 999px;
    background: #ffffff;
    color: #64748b;
    font-size: 11px;
    font-weight: 700;
    font-style: italic;
    font-family: Georgia, serif;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    cursor: pointer;
    flex-shrink: 0;
    opacity: 0.65;
    transition: opacity 140ms ease, background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 90ms ease;
  }
  .mpr-file-row:hover .mpr-file-info-btn,
  .mpr-file-key .mpr-file-info-btn,
  .mpr-file-info-active {
    opacity: 1;
  }
  .mpr-file-info-btn:hover {
    background: #eff6ff;
    border-color: #93c5fd;
    color: #1d4ed8;
  }
  .mpr-file-info-btn:active { transform: scale(0.92); }
  .mpr-file-info-active {
    background: #0f172a;
    border-color: #0f172a;
    color: #ffffff;
  }
  .mpr-file-explain {
    margin: 2px 6px 6px 26px;
    padding: 7px 9px;
    border-radius: 6px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    color: #334155;
    font-size: 11.5px;
    line-height: 1.48;
    word-break: break-word;
    animation: mpr-fade-down 140ms ease-out;
  }
  .mpr-file-explain-muted { color: #64748b; }
  .mpr-file-explain-error { color: #b91c1c; }
  .mpr-kind {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    font-size: 10px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .mpr-kind-add { background: #dcfce7; color: #166534; }
  .mpr-kind-edit { background: #dbeafe; color: #1d4ed8; }
  .mpr-kind-delete { background: #fee2e2; color: #b91c1c; }
  .mpr-kind-rename { background: #fef3c7; color: #92400e; }
  .mpr-file-link {
    flex: 1;
    min-width: 0;
    border: none;
    background: transparent;
    padding: 0;
    text-align: left;
    cursor: pointer;
    display: flex;
    flex-direction: column;
  }
  .mpr-file-name {
    font-size: 12px;
    font-weight: 600;
    color: #0f172a;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .mpr-file-dir {
    font-size: 10px;
    color: #64748b;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Learn More & Concepts floating UI */
  .mpr-inline-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.88em;
    padding: 1px 4px;
    border-radius: 3px;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    color: #334155;
    overflow-wrap: anywhere;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
  }
  .mpr-inline-code-link {
    display: inline;
    cursor: pointer;
    text-align: left;
    color: #1d4ed8;
    background: #eff6ff;
    border-color: #bfdbfe;
    line-height: 1.45;
    vertical-align: baseline;
    text-decoration: underline;
    text-decoration-style: dotted;
    text-underline-offset: 2px;
  }
  .mpr-inline-code-link:hover {
    background: #dbeafe;
    border-color: #93c5fd;
    text-decoration-style: solid;
  }
  .mpr-rich-text {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .mpr-rich-p {
    margin: 0;
  }
  .mpr-bullet-list {
    margin: 0;
    padding-left: 15px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .mpr-bullet-item {
    margin: 0;
    line-height: 1.5;
  }
  .mpr-bullet-item::marker {
    color: #64748b;
  }
  .mpr-concept-code {
    font-size: 12px;
    font-weight: 600;
  }
  .mpr-concept-groups {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mpr-selection-bar {
    position: fixed;
    z-index: 2147483002;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 3px 4px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(6px);
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.12);
    animation: mpr-pop-in 140ms cubic-bezier(0.2, 0, 0, 1);
  }
  .mpr-selection-btn {
    padding: 4px 8px;
    border: none;
    border-radius: 5px;
    background: transparent;
    color: #334155;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    transition: background-color 120ms ease, color 120ms ease;
  }
  .mpr-selection-btn:hover {
    background: #f1f5f9;
    color: #0f172a;
  }
  .mpr-selection-icon-btn {
    padding: 4px 6px;
    color: #475569;
  }
  .mpr-selection-sep {
    width: 1px;
    height: 14px;
    background: #e2e8f0;
    flex-shrink: 0;
  }
  .mpr-selection-btn:focus-visible,
  .mpr-btn:focus-visible,
  .mpr-icon-btn:focus-visible,
  .mpr-handle:focus-visible,
  .mpr-tab:focus-visible,
  .mpr-card-head:focus-visible,
  .mpr-file-link:focus-visible,
  .mpr-file-info-btn:focus-visible,
  .mpr-chip-btn:focus-visible,
  .mpr-inline-code-link:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 2px;
  }

  .mpr-fab {
    position: fixed;
    right: 18px;
    bottom: 18px;
    z-index: 2147483001;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 13px;
    border: 1px solid #cbd5e1;
    border-radius: 999px;
    background: #ffffff;
    color: #0f172a;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.16);
  }
  .mpr-fab:hover { background: #f1f5f9; }
  .mpr-fab-active {
    background: #0f172a;
    color: #ffffff;
    border-color: #0f172a;
  }
  .mpr-fab-active:hover { background: #1e293b; }
  .mpr-fab-icon { font-size: 13px; color: #2563eb; }
  .mpr-fab-active .mpr-fab-icon { color: #38bdf8; }

  .mpr-panel {
    position: fixed;
    right: 18px;
    bottom: 64px;
    z-index: 2147483002;
    width: min(390px, calc(100vw - 24px));
    max-height: min(74vh, 580px);
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    box-shadow: 0 14px 36px rgba(15, 23, 42, 0.2);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: mpr-pop-in 160ms cubic-bezier(0.2, 0, 0, 1);
  }
  .mpr-panel-header {
    padding: 10px 12px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
  }
  .mpr-panel-body {
    padding: 12px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .mpr-snippet {
    padding: 8px 10px;
    border-radius: 8px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    color: #1e293b;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 11.5px;
    line-height: 1.45;
    max-height: 88px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .mpr-field-grid {
    display: grid;
    grid-template-columns: 1.45fr 1fr;
    gap: 8px;
  }
  .mpr-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .mpr-label {
    font-size: 11px;
    font-weight: 600;
    color: #475569;
  }
  .mpr-input,
  .mpr-textarea {
    width: 100%;
    padding: 7px 9px;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    background: #ffffff;
    color: #0f172a;
    font-family: inherit;
    font-size: 12px;
    line-height: 1.4;
  }
  .mpr-input:focus,
  .mpr-textarea:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.16);
  }
  .mpr-textarea { resize: vertical; min-height: 54px; }
  .mpr-btn-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .mpr-followup-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .mpr-followup-btn {
    flex-shrink: 0;
    padding: 7px 12px;
  }
  .mpr-btn {
    padding: 8px 10px;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid transparent;
    transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;
  }
  .mpr-btn:active:not(:disabled) { transform: scale(0.98); }
  .mpr-btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .mpr-btn-primary {
    background: #0f172a;
    color: #ffffff;
    border-color: #0f172a;
  }
  .mpr-btn-primary:hover:not(:disabled) { background: #1e293b; }
  .mpr-btn-secondary {
    background: #ffffff;
    color: #0f172a;
    border-color: #cbd5e1;
  }
  .mpr-btn-secondary:hover:not(:disabled) { background: #f1f5f9; }
  .mpr-answer-box {
    border: 1px solid #dbeafe;
    background: #f8fbff;
    border-radius: 8px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .mpr-answer-text {
    font-size: 12px;
    line-height: 1.5;
    color: #0f172a;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .mpr-concept-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .mpr-concept-item {
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 9px 10px;
    background: #f8fafc;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .mpr-concept-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .mpr-concept-term {
    font-size: 12.5px;
    font-weight: 700;
    color: #0f172a;
    word-break: break-word;
  }
  .mpr-concept-summary {
    margin: 0;
    font-size: 12px;
    line-height: 1.45;
    color: #334155;
  }
  .mpr-concept-actions {
    display: flex;
    gap: 6px;
    margin-top: 2px;
  }
  .mpr-chip-btn {
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #334155;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;
  }
  .mpr-chip-btn:hover { background: #f1f5f9; border-color: #94a3b8; }
  .mpr-chip-btn:active { transform: scale(0.97); }
  .mpr-chip-btn-primary {
    background: #0f172a;
    color: #ffffff;
    border-color: #0f172a;
  }
  .mpr-chip-btn-primary:hover { background: #1e293b; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`;
