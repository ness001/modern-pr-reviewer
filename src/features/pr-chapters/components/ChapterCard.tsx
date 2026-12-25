import { CollapsibleSection } from '../../../components/CollapsibleSection';
import { InlineCodeText } from '../../../components/InlineCodeText';
import { ProgressBadge } from '../../../components/ProgressBadge';
import type { UiStrings } from '../../../config/i18n';
import type { FileExplainEntry } from '../../../hooks/useFileExplanations';
import type { ChangeKind, PrChapter } from '../../../types/pr-chapters';
import { ChapterFileRow } from './ChapterFileRow';

interface ChapterCardProps {
  chapter: PrChapter;
  changeKindByPath: Map<string, ChangeKind>;
  readSet: Set<string>;
  explainEntries: Record<string, FileExplainEntry>;
  strings: UiStrings;
  onToggleRead: (path: string) => void;
  onOpenFile: (path: string) => void;
  onToggleExplainFile: (path: string, chapter: PrChapter) => void;
  onJumpToSymbol: (path: string | undefined, symbol: string) => void;
}

export function ChapterCard({
  chapter,
  changeKindByPath,
  readSet,
  explainEntries,
  strings,
  onToggleRead,
  onOpenFile,
  onToggleExplainFile,
  onJumpToSymbol,
}: ChapterCardProps) {
  const readCount = chapter.files.filter((p) => readSet.has(p)).length;
  const keyFileSet = new Set(chapter.keyFiles ?? []);

  return (
    <CollapsibleSection
      title={chapter.title}
      badge={<ProgressBadge done={readCount} total={chapter.files.length} />}
    >
      <div className="mpr-summary">
        <InlineCodeText
          text={chapter.summary}
          onSymbolClick={(symbol) => onJumpToSymbol(undefined, symbol)}
          symbolTitle={strings.jumpToSymbolTitle}
        />
      </div>
      <ul className="mpr-file-list">
        {chapter.files.map((filePath) => (
          <ChapterFileRow
            key={filePath}
            path={filePath}
            changeType={changeKindByPath.get(filePath) ?? 'edit'}
            isRead={readSet.has(filePath)}
            isKeyFile={keyFileSet.has(filePath)}
            explainEntry={explainEntries[filePath]}
            strings={strings}
            onToggleRead={onToggleRead}
            onOpenFile={onOpenFile}
            onToggleExplain={(p) => onToggleExplainFile(p, chapter)}
            onJumpToSymbol={(p, symbol) => onJumpToSymbol(p, symbol)}
          />
        ))}
      </ul>
    </CollapsibleSection>
  );
}
