import { useCallback, useEffect, useState } from 'react';
import { getUiStrings } from '../../../config/i18n';
import { useAdoPrContext } from '../../../hooks/useAdoPrContext';
import { useLanguage } from '../../../hooks/useLanguage';
import { copyTextToClipboard } from '../../../utils/clipboard';
import { usePageSelection } from '../hooks/usePageSelection';
import { triggerNativePrComment } from '../utils/native-comment';
import { buildLearnMorePrompt, getDefaultLearnQuestion } from '../utils/prompt-builder';
import { detectDomBranchHint, extractPageRepoContext } from '../utils/repo-context';
import { LearnMorePopover } from './LearnMorePopover';

export function LearnMoreWidget() {
  const prCtx = useAdoPrContext();
  const isPrPage = Boolean(prCtx);
  const language = useLanguage();
  const strings = getUiStrings(language);
  const [learnTarget, setLearnTarget] = useState<{
    text: string;
    surroundingContext: string;
  } | null>(null);
  const [autoExplain, setAutoExplain] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const { selection, clearSelection } = usePageSelection(!isPrPage || Boolean(learnTarget));

  const getContext = useCallback(() => {
    const domBranch = detectDomBranchHint(document);
    return extractPageRepoContext(window.location.href, document.title, domBranch);
  }, []);

  useEffect(() => {
    if (!isPrPage) {
      clearSelection();
      setLearnTarget(null);
      setAutoExplain(false);
      setQuickCopied(false);
    }
  }, [isPrPage, clearSelection]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat && learnTarget) {
        setLearnTarget(null);
        setAutoExplain(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [learnTarget]);

  const openSettings = () => {
    void chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' });
  };

  if (!isPrPage) return null;

  // Perf regression note: avoid 6 DOM querySelector calls on every idle render when no UI is open.
  const activeCtx = selection || learnTarget ? getContext() : null;

  const handleQuickCopy = async () => {
    if (!selection) return;
    const ctx = activeCtx ?? getContext();
    const prompt = buildLearnMorePrompt({
      repoUrl: ctx.repoUrl,
      branch: ctx.branch,
      pageUrl: ctx.pageUrl,
      selection: selection.text,
      question: getDefaultLearnQuestion(language),
      language,
    });
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setQuickCopied(true);
      window.setTimeout(() => {
        setQuickCopied(false);
        clearSelection();
      }, 900);
    } else {
      setAutoExplain(false);
      setLearnTarget({ text: selection.text, surroundingContext: selection.surroundingContext });
      clearSelection();
    }
  };

  const handleComment = () => {
    const y = selection?.y;
    clearSelection();
    triggerNativePrComment(y);
  };

  return (
    <>
      {selection && !learnTarget && (
        <div
          className="mpr-selection-bar"
          style={{ left: `${selection.x}px`, top: `${selection.y}px` }}
          role="toolbar"
          aria-label="Selection actions"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseUp={(e) => e.stopPropagation()}
        >
          {isPrPage && (
            <>
              <button
                type="button"
                className="mpr-selection-btn mpr-selection-icon-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleComment();
                }}
                title={strings.comment}
                aria-label={strings.comment}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2.5 3.5A1.5 1.5 0 0 1 4 2h8a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 12 11H6.5L3.5 13.75V11H4A1.5 1.5 0 0 1 2.5 9.5v-6Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <span className="mpr-selection-sep" aria-hidden="true" />
            </>
          )}
          <button
            type="button"
            className="mpr-selection-btn"
            onClick={(e) => {
              e.stopPropagation();
              setAutoExplain(true);
              setLearnTarget({
                text: selection.text,
                surroundingContext: selection.surroundingContext,
              });
              clearSelection();
            }}
          >
            {strings.explain}
          </button>
          <span className="mpr-selection-sep" aria-hidden="true" />
          <button
            type="button"
            className="mpr-selection-btn"
            onClick={(e) => {
              e.stopPropagation();
              void handleQuickCopy();
            }}
          >
            {quickCopied ? strings.copied : strings.copyPrompt}
          </button>
        </div>
      )}

      {learnTarget && activeCtx && (
        <LearnMorePopover
          selectionText={learnTarget.text}
          surroundingContext={learnTarget.surroundingContext}
          initialRepoUrl={activeCtx.repoUrl}
          initialBranch={activeCtx.branch}
          pageUrl={activeCtx.pageUrl}
          pageTitle={activeCtx.pageTitle}
          language={language}
          strings={strings}
          autoExplain={autoExplain}
          onClose={() => {
            setLearnTarget(null);
            setAutoExplain(false);
          }}
          onOpenSettings={openSettings}
        />
      )}
    </>
  );
}
