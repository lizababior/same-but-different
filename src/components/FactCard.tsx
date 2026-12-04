import { isFinding, isGap, type Fact } from '../data/fact';
import { formatComparison } from '../lib/format';

/** `cite` is the source number on the Sources page. The full citation shows on hover. */
export default function FactCard({ fact, who, cite }: { fact: Fact; who?: string; cite?: number }) {
  const gap = isGap(fact);
  const citation = `${fact.source_title}${fact.year ? `, ${fact.year}` : ''}`;
  const label = `[${cite ?? '?'}]`;
  // What Read aloud (Accessibility menu) says for this card.
  const finding = isFinding(fact);
  const comparison = gap || finding ? '' : formatComparison(fact);
  const speech = [
    who && `${who}:`,
    gap ? `No data for ${fact.group}.` : `${fact.group}${fact.traits.length > 1 ? ', intersection' : ''}${finding ? ', finding' : ''}.`,
    comparison && `${comparison}.`,
    sentence(fact.statement),
    `Source ${cite ?? ''}: ${citation}.`,
    fact.source_url && 'Press Enter to open the source.',
  ].filter(Boolean).join(' ');
  return (
    <div className={`fact${gap ? ' gap' : ''}`} data-tts={speech}>
      <div className="meta">
        {who && <span>{who} · </span>}
        {gap ? 'No data' : fact.traits.length > 1 ? 'Intersection' : fact.group}
        {isFinding(fact) && <span className="kind">finding</span>}
      </div>
      {!gap && !isFinding(fact) && <div className="ratio">{formatComparison(fact)}</div>}
      <p>
        {fact.statement}{' '}
        {fact.source_url ? (
          <a className="cite" href={fact.source_url} target="_blank" rel="noopener noreferrer" title={citation} aria-label={`${label} Source: ${citation} (opens in a new tab)`}>
            {label}
          </a>
        ) : (
          <span className="cite" title={citation}>{label}</span>
        )}
      </p>
    </div>
  );
}

const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
