import { ProgressBadge } from '../../../components/ProgressBadge';
import type { UiStrings } from '../../../config/i18n';

interface DrawerHeaderProps {
  prId: number;
  iterationId: number | null;
  readCount: number;
  totalCount: number;
  fromCache: boolean;
  loading: boolean;
  strings: UiStrings;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onCollapse: () => void;
}

export function DrawerHeader({
  prId,
  iterationId,
  readCount,
  totalCount,
  fromCache,
  loading,
  strings,
  onRefresh,
  onOpenSettings,
  onCollapse,
}: DrawerHeaderProps) {
  return (
    <header className="mpr-header">
      <div className="mpr-header-top">
        <div>
          <div className="mpr-title">{strings.chaptersTitle(prId)}</div>
          <div className="mpr-meta">
            {iterationId ? strings.iterLabel(iterationId) : strings.loadingIter}
            {fromCache ? ` · ${strings.cachedTag}` : ''}
          </div>
        </div>
        <div className="mpr-actions">
          <ProgressBadge done={readCount} total={totalCount} />
          <button
            type="button"
            className="mpr-icon-btn"
            onClick={onRefresh}
            disabled={loading}
            title={strings.refreshTitle}
            aria-label={strings.refreshTitle}
          >
            ↻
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
            onClick={onCollapse}
            title={strings.collapseTitle}
            aria-label={strings.collapseTitle}
          >
            ‹
          </button>
        </div>
      </div>
    </header>
  );
}
