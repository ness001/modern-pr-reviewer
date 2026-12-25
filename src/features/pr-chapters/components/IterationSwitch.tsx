import type { UiStrings } from '../../../config/i18n';
import type { DrawerTab, PrProvider } from '../../../types/pr-chapters';

interface IterationSwitchProps {
  activeTab: DrawerTab;
  provider: PrProvider;
  canCompareIncremental: boolean;
  baseIterationId: number | null;
  latestIterationId: number | null;
  conceptCount: number;
  strings: UiStrings;
  onChange: (tab: DrawerTab) => void;
}

export function IterationSwitch({
  activeTab,
  provider,
  canCompareIncremental,
  baseIterationId,
  latestIterationId,
  conceptCount,
  strings,
  onChange,
}: IterationSwitchProps) {
  const showIncremental = provider === 'ado';

  return (
    <div
      className={`mpr-switch ${showIncremental ? 'mpr-switch-3' : 'mpr-switch-2'}`}
      role="tablist"
      aria-label="Drawer view"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'full'}
        className={`mpr-tab ${activeTab === 'full' ? 'mpr-tab-active' : ''}`}
        onClick={() => onChange('full')}
      >
        {strings.tabAllChanges}
      </button>
      {showIncremental && (
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'incremental'}
          disabled={!canCompareIncremental}
          className={`mpr-tab ${activeTab === 'incremental' ? 'mpr-tab-active' : ''}`}
          onClick={() => onChange('incremental')}
          title={
            canCompareIncremental
              ? `${baseIterationId} → ${latestIterationId}`
              : strings.tabNewOnly
          }
        >
          {canCompareIncremental && baseIterationId !== null
            ? strings.tabSinceIter(baseIterationId)
            : strings.tabNewOnly}
        </button>
      )}
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'concepts'}
        className={`mpr-tab ${activeTab === 'concepts' ? 'mpr-tab-active' : ''}`}
        onClick={() => onChange('concepts')}
      >
        {strings.tabConcepts(conceptCount)}
      </button>
    </div>
  );
}
