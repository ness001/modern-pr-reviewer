import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { InlineCodeText } from '../../../components/InlineCodeText';
import type { UiStrings } from '../../../config/i18n';
import type { UiLanguage } from '../../../types/pr-chapters';
import { copyTextToClipboard } from '../../../utils/clipboard';
import { jumpToSymbolInDiff } from '../../pr-chapters/utils/symbol-navigator';
import { buildLearnMorePrompt, getDefaultLearnQuestion } from '../utils/prompt-builder';

interface LearnMorePopoverProps {
  selectionText: string;
  surroundingContext?: string;
  initialRepoUrl: string;
  initialBranch: string;
  pageUrl: string;
  pageTitle: string;
  language: UiLanguage;
  strings: UiStrings;
  autoExplain?: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export function LearnMorePopover({
  selectionText,
  surroundingContext = '',
  initialRepoUrl,
  initialBranch,
  pageUrl,
  pageTitle,
  language,
  strings,
  autoExplain = false,
  onClose,
  onOpenSettings,
}: LearnMorePopoverProps) {
  const [question, setQuestion] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const defaultQuestion = getDefaultLearnQuestion(language);

  const handleCopyPrompt = async () => {
    const prompt = buildLearnMorePrompt({
      repoUrl: initialRepoUrl,
      branch: initialBranch,
      pageUrl,
      selection: selectionText,
      question,
      language,
    });
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      setError(strings.clipboardError);
    }
  };

  const handleExplainOnPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = (await chrome.runtime.sendMessage({
        type: 'EXPLAIN_SELECTION',
        payload: {
          selection: selectionText,
          surroundingContext,
          question: question.trim() || defaultQuestion,
          repoUrl: initialRepoUrl.trim(),
          branch: initialBranch.trim(),
          pageUrl,
          pageTitle,
        },
      })) as { ok?: boolean; answer?: string; error?: string };

      if (!response?.ok || !response.answer) {
        throw new Error(response?.error ?? 'Failed to explain selection.');
      }
      setAnswer(response.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [
    selectionText,
    surroundingContext,
    question,
    defaultQuestion,
    initialRepoUrl,
    initialBranch,
    pageUrl,
    pageTitle,
  ]);

  useEffect(() => {
    if (autoExplain) {
      void handleExplainOnPage();
    }
    // Only auto-run once when opened via the Explain button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoExplain, selectionText]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!loading) void handleExplainOnPage();
  };

  return (
    <section className="mpr-panel mpr-learn-panel" role="dialog" aria-label={strings.explain}>
      <div className="mpr-panel-header">
        <span className="mpr-title">{strings.explain}</span>
        <div className="mpr-actions">
          <button
            type="button"
            className="mpr-chip-btn"
            onClick={() => void handleCopyPrompt()}
            title={strings.copyPrompt}
          >
            {copied ? strings.copied : strings.copyPrompt}
          </button>
          <button
            type="button"
            className="mpr-icon-btn"
            onClick={onOpenSettings}
            title={strings.settingsTitle}
            aria-label={strings.settingsTitle}
          >
            ⚙
          </button>
          <button
            type="button"
            className="mpr-icon-btn"
            onClick={onClose}
            title="Close"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="mpr-panel-body">
        <div className="mpr-snippet" title={selectionText}>
          {selectionText}
        </div>

        {loading && <div className="mpr-banner mpr-banner-info">{strings.explaining}</div>}
        {error && <div className="mpr-banner mpr-banner-error">{error}</div>}

        {answer && !loading && (
          <div className="mpr-answer-box">
            <div className="mpr-answer-text">
              <InlineCodeText
                text={answer}
                onSymbolClick={(symbol) => void jumpToSymbolInDiff(symbol)}
                symbolTitle={strings.jumpToSymbolTitle}
              />
            </div>
          </div>
        )}

        <form className="mpr-followup-row" onSubmit={handleSubmit}>
          <input
            type="text"
            className="mpr-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={strings.questionLabel + '…'}
            aria-label={strings.questionLabel}
          />
          <button
            type="submit"
            className="mpr-btn mpr-btn-primary mpr-followup-btn"
            disabled={loading}
          >
            {loading ? '…' : strings.explain}
          </button>
        </form>
      </div>
    </section>
  );
}
