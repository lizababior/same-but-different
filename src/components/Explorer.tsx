// The Explore page: two people side by side, life areas in the middle.
import { useMemo, useState } from 'react';
import { isGap, type Fact } from '../data/fact';
import { compare, differs, type AreaComparison } from '../lib/compare';
import { citationNumbers, sourceKey } from '../lib/sources';
import { areaLabel, blankPerson, tagLabel, TRAIT_GROUPS, type Person } from '../lib/traits';
import Avatar from './Avatar';
import FactCard from './FactCard';
import TraitPicker from './TraitPicker';
import './Explorer.css';

const SIDES = { A: 'Left person', B: 'Right person' } as const;

export default function Explorer({ facts }: { facts: Fact[] }) {
  const [a, setA] = useState<Person>(blankPerson);
  const [b, setB] = useState<Person>(blankPerson);
  const [selected, setSelected] = useState<string | null>(null);

  // "No data" rows are listed on the Gaps page, not here.
  const withData = useMemo(() => facts.filter((f) => !isGap(f)), [facts]);
  const areas = useMemo(() => compare(a, b, withData), [a, b, withData]);
  const cites = useMemo(() => citationNumbers(facts), [facts]);
  const picked = areas.find((c) => c.area === selected);
  const current = (picked && hasFacts(picked) ? picked : undefined) ?? areas.find(differs);

  function reset() {
    setA(blankPerson());
    setB(blankPerson());
    setSelected(null);
  }

  const differing = areas.filter(differs).length;
  const available = areas.filter(hasFacts).length;
  const shown = current ? factCount(current) : 0;

  return (
    <div className="explorer">
      {/* Every page needs a main heading. Hidden on screen until the team agrees on the visible intro text. */}
      <h1 className="sr-only">Compare two people</h1>
      {/* data-tts-*: sections and spoken text for Read aloud in the Accessibility menu (src/scripts/accessibility.ts). */}
      <div className="toolbar" data-tts-section="Reset button" data-tts-summary="Makes both people the same again.">
        <button type="button" className="btn" onClick={reset}>Reset</button>
      </div>
      {/* Tells screen reader users that the results changed after each trait click. */}
      <p className="sr-only" aria-live="polite">
        {differing === 0 ? 'No differences yet.' : `${differing} life ${differing === 1 ? 'area differs' : 'areas differ'}.`}
      </p>
      <p className="sr-only" aria-live="polite">
        {current ? `Showing ${shown} ${shown === 1 ? 'fact' : 'facts'} for ${areaLabel(current.area)}.` : ''}
      </p>
      <div className="mirror">
        <Side label={SIDES.A} person={a} other={b} shirt="#ffffff" onChange={setA} />
        <section className="center" aria-label="Life areas">
          <div
            className="areas"
            data-tts-section="Life areas"
            data-tts-summary={`${available} of ${areas.length} areas have facts for these two people. ${differing} differ.${current ? ` Selected: ${areaLabel(current.area)}.` : ''}`}
          >
            {areas.map((c) => (
              <AreaRow key={c.area} c={c} selected={current?.area === c.area} onSelect={() => setSelected(c.area)} />
            ))}
          </div>
          {current ? (
            <AreaFacts c={current} cites={cites} />
          ) : (
            <p className="hint muted" data-tts-section="Facts" data-tts-summary="No facts yet. Change a trait on one side to see what differs.">
              Change a trait on one side to see what differs.
            </p>
          )}
        </section>
        <Side label={SIDES.B} person={b} other={a} shirt="#dadada" onChange={setB} />
      </div>
    </div>
  );
}

function Side({ label, person, other, shirt, onChange }: { label: string; person: Person; other: Person; shirt: string; onChange: (p: Person) => void }) {
  return (
    <section className="side" aria-label={label}>
      <div className="who" data-tts-section={label} data-tts-summary={describePerson(person)}>
        <div className="frame"><Avatar person={person} shirt={shirt} /></div>
        <div className="name">{label}</div>
      </div>
      <TraitPicker who={label} person={person} other={other} onChange={onChange} />
    </section>
  );
}

/** How many facts (and gaps) in this area apply to one of the two people. */
const factCount = (c: AreaComparison) => c.onlyA.length + c.onlyB.length + c.both.length + c.gaps.length;
const hasFacts = (c: AreaComparison) => factCount(c) > 0;

/** For Read aloud: "Asian, Woman, 20s, skin tone 3." */
function describePerson(p: Person): string {
  const chosen = TRAIT_GROUPS.flatMap((g) => {
    const v = p[g.key];
    return (Array.isArray(v) ? v : v ? [v] : []).map((x) => tagLabel(`${g.key}:${x}`));
  });
  return `${[...chosen, `skin tone ${p.skin + 1}`].join(', ')}.`;
}

function AreaRow({ c, selected, onSelect }: { c: AreaComparison; selected: boolean; onSelect: () => void }) {
  const available = hasFacts(c);
  return (
    <button type="button" className={`area${selected ? ' sel' : ''}`} aria-pressed={selected} disabled={!available} onClick={onSelect}>
      <span className="lbl">{areaLabel(c.area)}</span>
      {available && !differs(c) && <span className="counts muted">same for both</span>}
    </button>
  );
}

function AreaFacts({ c, cites }: { c: AreaComparison; cites: Map<string, number> }) {
  const groups: [string, Fact[]][] = [
    ['Only the left person', c.onlyA],
    ['Only the right person', c.onlyB],
    ['Both', c.both],
  ];
  return (
    // tabIndex lets keyboard users focus the list and scroll it with the arrow keys.
    <div
      className="area-facts"
      role="region"
      tabIndex={0}
      aria-label={`${areaLabel(c.area)} facts`}
      data-tts-section={`Facts for ${areaLabel(c.area)}`}
      data-tts-items="h3, .fact"
      data-tts-noun="facts"
      data-tts-summary={`${factCount(c)} ${factCount(c) === 1 ? 'fact' : 'facts'}. Press right to read them.`}
    >
      {/* The selected row above already shows the area name; keep the heading for screen readers only. */}
      <h2 className="sr-only">{areaLabel(c.area)}</h2>
      {groups.map(([title, list]) => list.length > 0 && (
        <div key={title}>
          <h3>{title}</h3>
          {list.map((f) => <FactCard key={f.id} fact={f} cite={cites.get(sourceKey(f))} />)}
        </div>
      ))}
      {c.gaps.length > 0 && (
        <div>
          <h3>No data</h3>
          {c.gaps.map(({ fact, who }) => <FactCard key={fact.id} fact={fact} cite={cites.get(sourceKey(fact))} who={who === 'both' ? 'Both' : who === 'A' ? 'Left' : 'Right'} />)}
        </div>
      )}
    </div>
  );
}
