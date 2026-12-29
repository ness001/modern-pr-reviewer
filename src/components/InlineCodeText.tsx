import { tokenizeInlineCode } from '../utils/inline-code';

interface InlineCodeTextProps {
  text: string;
  onSymbolClick?: (symbol: string) => void;
  symbolTitle?: string;
}

export function parseStructuredBlocks(
  text: string,
): Array<{ type: 'bullets'; items: string[] } | { type: 'paragraph'; text: string }> {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const blocks: Array<{ type: 'bullets'; items: string[] } | { type: 'paragraph'; text: string }> =
    [];

  for (const line of lines) {
    const bulletMatch = line.match(/^(?:[-•*])\s+(.*)$/);
    if (bulletMatch) {
      const itemText = bulletMatch[1].trim();
      if (!itemText) continue;
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'bullets') {
        last.items.push(itemText);
      } else {
        blocks.push({ type: 'bullets', items: [itemText] });
      }
    } else {
      blocks.push({ type: 'paragraph', text: line });
    }
  }

  return blocks;
}

function InlineSegments({
  text,
  onSymbolClick,
  symbolTitle,
}: {
  text: string;
  onSymbolClick?: (symbol: string) => void;
  symbolTitle?: string;
}) {
  const segments = tokenizeInlineCode(text);
  return (
    <>
      {segments.map((seg, idx) => {
        if (!seg.isCode) return <span key={idx}>{seg.text}</span>;
        if (onSymbolClick) {
          return (
            <span
              key={idx}
              role="button"
              tabIndex={0}
              className="mpr-inline-code mpr-inline-code-link"
              onClick={(e) => {
                e.stopPropagation();
                onSymbolClick(seg.text);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSymbolClick(seg.text);
                }
              }}
              title={symbolTitle ? `${symbolTitle}: ${seg.text}` : seg.text}
            >
              {seg.text}
            </span>
          );
        }
        return (
          <code key={idx} className="mpr-inline-code">
            {seg.text}
          </code>
        );
      })}
    </>
  );
}

export function InlineCodeText({ text, onSymbolClick, symbolTitle }: InlineCodeTextProps) {
  const blocks = parseStructuredBlocks(text);
  if (blocks.length === 0) return null;

  if (blocks.length === 1 && blocks[0].type === 'paragraph') {
    return (
      <InlineSegments
        text={blocks[0].text}
        onSymbolClick={onSymbolClick}
        symbolTitle={symbolTitle}
      />
    );
  }

  return (
    <div className="mpr-rich-text">
      {blocks.map((block, bIdx) =>
        block.type === 'bullets' ? (
          <ul key={bIdx} className="mpr-bullet-list">
            {block.items.map((item, iIdx) => (
              <li key={iIdx} className="mpr-bullet-item">
                <InlineSegments
                  text={item}
                  onSymbolClick={onSymbolClick}
                  symbolTitle={symbolTitle}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p key={bIdx} className="mpr-rich-p">
            <InlineSegments
              text={block.text}
              onSymbolClick={onSymbolClick}
              symbolTitle={symbolTitle}
            />
          </p>
        ),
      )}
    </div>
  );
}
