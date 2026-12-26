import { useMemo } from 'react';
import { CollapsibleSection } from '../../../components/CollapsibleSection';
import { InlineCodeText } from '../../../components/InlineCodeText';
import type { UiStrings } from '../../../config/i18n';
import { isCodeSymbol } from '../../../utils/inline-code';
import type { ConceptItem } from '../../learn-more/types/learn-more';
import { groupConceptsByCategory } from '../../learn-more/utils/concepts-extractor';

interface DrawerConceptListProps {
  concepts: ConceptItem[];
  loading: boolean;
  error: string | null;
  strings: UiStrings;
  onJumpToSymbol: (symbol: string) => void;
}

export function DrawerConceptList({
  concepts,
  loading,
  error,
  strings,
  onJumpToSymbol,
}: DrawerConceptListProps) {
  const grouped = useMemo(() => groupConceptsByCategory(concepts), [concepts]);

  return (
    <div className="mpr-drawer-concepts">
      {loading && <div className="mpr-banner mpr-banner-info">{strings.loadingConcepts}</div>}
      {error && <div className="mpr-banner mpr-banner-error">{error}</div>}
      {!loading && !error && concepts.length === 0 && (
        <div className="mpr-banner mpr-banner-empty">{strings.emptyConcepts}</div>
      )}

      {!loading && !error && grouped.length > 0 && (
        <div className="mpr-concept-groups">
          {grouped.map(({ group, items }) => (
            <CollapsibleSection
              key={group}
              title={group}
              badge={<span className="mpr-badge">{items.length}</span>}
            >
              <ul className="mpr-concept-list">
                {items.map((item) => (
                  <li key={item.term} className="mpr-concept-item">
                    <div className="mpr-concept-top">
                      {isCodeSymbol(item.term) ? (
                        <button
                          type="button"
                          className="mpr-inline-code mpr-inline-code-link mpr-concept-code"
                          onClick={() => onJumpToSymbol(item.term)}
                          title={`${strings.jumpToSymbolTitle}: ${item.term}`}
                        >
                          {item.term}
                        </button>
                      ) : (
                        <span className="mpr-concept-term">{item.term}</span>
                      )}
                    </div>
                    <div className="mpr-concept-summary">
                      <InlineCodeText
                        text={item.summary}
                        onSymbolClick={onJumpToSymbol}
                        symbolTitle={strings.jumpToSymbolTitle}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </CollapsibleSection>
          ))}
        </div>
      )}
    </div>
  );
}
