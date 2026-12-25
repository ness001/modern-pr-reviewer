import { InlineCodeText } from '../../../components/InlineCodeText';
import type { UiStrings } from '../../../config/i18n';
import type { FileExplainEntry } from '../../../hooks/useFileExplanations';
import type { ChangeKind } from '../../../types/pr-chapters';

interface ChapterFileRowProps {
  path: string;
  changeType: ChangeKind;
  isRead: boolean;
  isKeyFile: boolean;
  explainEntry?: FileExplainEntry;
  strings: UiStrings;
  onToggleRead: (path: string) => void;
  onOpenFile: (path: string) => void;
  onToggleExplain: (path: string) => void;
  onJumpToSymbol: (path: string, symbol: string) => void;
}

const KIND_LABELS: Record<ChangeKind, string> = {
  add: 'A',
  edit: 'M',
  delete: 'D',
  rename: 'R',
};

export function ChapterFileRow({
  path,
  changeType,
  isRead,
  isKeyFile,
  explainEntry,
  strings,
  onToggleRead,
  onOpenFile,
  onToggleExplain,
  onJumpToSymbol,
}: ChapterFileRowProps) {
  const cleanPath = path.replace(/^\/+/, '');
  const parts = cleanPath.split('/');
  const fileName = parts.pop() ?? cleanPath;
  const dirPath = parts.join('/');
  const isExpanded = Boolean(explainEntry?.expanded);

  return (
    <li className={`mpr-file-item ${isKeyFile ? 'mpr-file-key' : ''}`}>
      <div className={`mpr-file-row ${isRead ? 'mpr-file-read' : ''}`}>
        <input
          type="checkbox"
          className="mpr-checkbox"
          checked={isRead}
          onChange={() => onToggleRead(path)}
          aria-label={`Mark ${cleanPath} as read`}
        />
        <span className={`mpr-kind mpr-kind-${changeType}`}>{KIND_LABELS[changeType]}</span>
        <button
          type="button"
          className="mpr-file-link"
          onClick={() => onOpenFile(path)}
          title={cleanPath}
        >
          <span className="mpr-file-name-line">
            <span className="mpr-file-name">{fileName}</span>
            {isKeyFile && (
              <span className="mpr-key-star" title={strings.keyFileTitle} aria-label={strings.keyFileTitle}>
                ★
              </span>
            )}
          </span>
          {dirPath && <span className="mpr-file-dir">{dirPath}</span>}
        </button>
        <button
          type="button"
          className={`mpr-file-info-btn ${isExpanded ? 'mpr-file-info-active' : ''}`}
          onClick={() => onToggleExplain(path)}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? strings.hideFileExplainTitle : strings.explainFileTitle}
          title={isExpanded ? strings.hideFileExplainTitle : strings.explainFileTitle}
        >
          {explainEntry?.loading ? '…' : 'i'}
        </button>
      </div>

      {isExpanded && (
        <div className="mpr-file-explain">
          {explainEntry?.loading && (
            <span className="mpr-file-explain-muted">{strings.loadingFileExplain}</span>
          )}
          {explainEntry?.error && (
            <span className="mpr-file-explain-error">{explainEntry.error}</span>
          )}
          {explainEntry?.text && (
            <InlineCodeText
              text={explainEntry.text}
              onSymbolClick={(symbol) => onJumpToSymbol(path, symbol)}
              symbolTitle={strings.jumpToSymbolTitle}
            />
          )}
        </div>
      )}
    </li>
  );
}
