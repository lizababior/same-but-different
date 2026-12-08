// Accessibility settings from the header menu (src/components/AccessibilityMenu.astro):
// - Read aloud: the browser speaks the page (Web Speech API), and the keys move through it.
// - Colorblind-friendly colors: sets data-colorblind on <html>. The CSS in tokens.css and Explorer.css does the rest.
// Both settings are saved in this browser (localStorage), like the light/dark choice.
//
// How Read aloud sees a page: a list of SECTIONS, and each section has ITEMS.
// - A section is an element with data-tts-section="Label", or a part of a .prose article that starts at a heading.
//   Optional attributes on a section: data-tts-summary="..." (said after the label), data-tts-items="CSS selector"
//   (what counts as an item; default: links and buttons), data-tts-noun="facts" (the word in "3 facts").
// - data-tts="..." on an item replaces the text that is spoken for it.
// Up/Down (or W/S) move between sections. Left/Right (or A/D) move between the items of the current section.

const STORE = { tts: 'a11y-read-aloud', cb: 'a11y-colorblind' } as const;

const HELP =
  'Read aloud is on. Use the up and down arrow keys, or W and S, to move between the sections of the page. ' +
  'Use the left and right arrow keys, or A and D, to move between the buttons and text in a section. ' +
  'Press Enter or Space to press a button. Press H to hear this again, and Escape to stop speaking. ' +
  'Press Alt Shift R to turn Read aloud off.';

const ITEM = 'a[href], button, [role="switch"], [data-tts-item]';
const CONTROL = 'a[href], button, [role="switch"], input, select, textarea';

type Section = { el: HTMLElement; label: string; summary?: string; noun?: string; items: HTMLElement[] };

const root = document.documentElement;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T | null;
const menu = byId('a11y-menu');
const menuButton = byId('a11y-button');
const panel = byId('a11y-panel');
const badge = byId('a11y-badge');
const count = byId('a11y-count');
const ttsSwitch = byId('a11y-tts');
const cbSwitch = byId('a11y-cb');
const quick = byId('a11y-quick');
const caption = byId('tts-caption');
const captionText = byId('tts-caption-text');
const note = byId('a11y-note');

function load(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'on';
  } catch {
    return false;
  }
}
function save(key: string, on: boolean) {
  try {
    if (on) localStorage.setItem(key, 'on');
    else localStorage.removeItem(key);
  } catch {}
}

let ttsOn = load(STORE.tts);
let cbOn = load(STORE.cb);
// Browsers only allow speech after a click or key press on the page. When Read aloud was already on as the page
// loads, the first thing it says (after the first key press) starts with the page name.
let pendingIntro = ttsOn;

// ---------- settings and the menu ----------

function setSwitch(el: HTMLElement | null, on: boolean) {
  if (!el) return;
  el.setAttribute('aria-checked', String(on));
  const state = el.querySelector('.a11y-state-text');
  if (state) state.textContent = on ? 'On' : 'Off';
}

function render() {
  setSwitch(ttsSwitch, ttsOn);
  setSwitch(cbSwitch, cbOn);
  const n = Number(ttsOn) + Number(cbOn);
  if (badge) badge.hidden = n === 0;
  if (count) count.textContent = String(n);
  root.toggleAttribute('data-colorblind', cbOn);
  root.toggleAttribute('data-read-aloud', ttsOn);
  if (quick) quick.textContent = `${ttsOn ? 'Stop reading aloud' : 'Read this page aloud'} (Alt + Shift + R)`;
  if (caption) caption.hidden = !ttsOn;
}

function setTts(on: boolean) {
  ttsOn = on;
  save(STORE.tts, on);
  render();
  if (on) {
    pendingIntro = false;
    syncToFocus();
    say(HELP);
  } else {
    mark(null, null);
    say('Read aloud is off.', true);
  }
}

function setCb(on: boolean) {
  cbOn = on;
  save(STORE.cb, on);
  render();
  say(`Colorblind-friendly colors are ${on ? 'on' : 'off'}.`);
}

function setOpen(open: boolean, focusButton = false) {
  if (!panel || !menuButton) return;
  panel.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  if (focusButton) menuButton.focus();
}

menuButton?.addEventListener('click', () => setOpen(panel?.hidden !== false));
ttsSwitch?.addEventListener('click', () => setTts(!ttsOn));
cbSwitch?.addEventListener('click', () => setCb(!cbOn));
quick?.addEventListener('click', () => setTts(!ttsOn));
// Close the menu on Escape, on a click outside it, and when keyboard focus leaves it.
menu?.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panel && !panel.hidden) setOpen(false, true);
});
document.addEventListener('click', (e) => {
  if (panel && !panel.hidden && !menu?.contains(e.target as Node)) setOpen(false);
});
menu?.addEventListener('focusout', (e) => {
  const next = e.relatedTarget as Node | null;
  if (next && !menu.contains(next)) setOpen(false);
});

// ---------- speech ----------

const synth: SpeechSynthesis | undefined = 'speechSynthesis' in window ? window.speechSynthesis : undefined;
if (!synth && note) note.textContent = 'This browser cannot speak. Read aloud shows the text at the bottom of the page instead. Settings are saved in this browser.';

let voice: SpeechSynthesisVoice | undefined;
function pickVoice() {
  const english = (synth?.getVoices() ?? []).filter((v) => /^en([-_]|$)/i.test(v.lang));
  // Prefer a voice on this device: Chrome's online voices stop after about 15 seconds of speech.
  voice =
    english.find((v) => v.localService && /^en[-_]US/i.test(v.lang)) ??
    english.find((v) => v.localService) ??
    english.find((v) => v.default) ??
    english[0];
}
pickVoice();
synth?.addEventListener?.('voiceschanged', pickVoice);
addEventListener('pagehide', () => synth?.cancel());

/** Changes text so that it sounds right: "2.9×" → "2.9 times", "vs" → "versus", "Race / ethnicity" → "Race or ethnicity". */
function speakable(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/×/g, ' times')
    .replace(/\bvs\.?(?=\s)/g, 'versus')
    .replace(/\s·\s/g, ', ')
    .replace(/\s\/\s/g, ' or ')
    .replace(/\[(\d+)\]/g, 'source $1')
    .trim();
}

/** Long text is spoken in parts of a few sentences, because some voices stop after about 15 seconds. */
function parts(text: string): string[] {
  const out: string[] = [];
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z0-9"“(])/)) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + sentence.length < 200) out[last] += ` ${sentence}`;
    else out.push(sentence);
  }
  return out;
}

const pageName = () => document.title.split(' · ')[0];

let sayCount = 0; // lets a late message see that something newer was said

/** Speaks the text (stopping what is being said) and shows it in the caption box. */
function say(text: string, force = false) {
  if (!ttsOn && !force) return;
  sayCount++;
  if (pendingIntro) {
    text = `${pageName()} page. ${text}`;
    pendingIntro = false;
  }
  const clean = speakable(text);
  if (captionText) captionText.textContent = clean;
  if (!synth) return;
  synth.cancel();
  if (synth.paused) synth.resume();
  for (const part of parts(clean)) {
    const u = new SpeechSynthesisUtterance(part);
    u.lang = voice?.lang ?? 'en-US';
    if (voice) u.voice = voice;
    synth.speak(u);
  }
}

// ---------- reading the page ----------

const text = (el: Element | null) => ((el as HTMLElement | null)?.innerText ?? el?.textContent ?? '').trim();

function visible(el: HTMLElement): boolean {
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
}

function usable(el: HTMLElement): boolean {
  return visible(el) && !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[aria-hidden="true"]');
}

/** The name a screen reader would use: aria-label, else aria-labelledby, else the text. */
function nameOf(el: HTMLElement): string {
  const label = el.getAttribute('aria-label');
  if (label) return label;
  const ids = el.getAttribute('aria-labelledby');
  if (ids) return ids.split(/\s+/).map((id) => text(document.getElementById(id))).join(' ');
  return text(el);
}

/** What to say for one item, for example "Woman, selected." or "Sources, link." */
function describe(el: HTMLElement): string {
  if (el.dataset.tts) return el.dataset.tts;
  const out = [nameOf(el)];
  const role = el.getAttribute('role');
  const pressed = el.getAttribute('aria-pressed');
  const expanded = el.getAttribute('aria-expanded');
  if (role === 'switch') out.push(el.getAttribute('aria-checked') === 'true' ? 'on' : 'off', 'switch');
  else if (pressed) out.push(pressed === 'true' ? 'selected' : 'not selected');
  else if (el.tagName === 'BUTTON') out.push('button');
  if (expanded) out.push(expanded === 'true' ? 'open' : 'closed');
  if (el instanceof HTMLAnchorElement) out.push(el.target === '_blank' ? 'link, opens in a new tab' : 'link');
  if (el.getAttribute('aria-current') === 'page') out.push('current page');
  if (/^H[1-6]$/.test(el.tagName)) out.push('heading');
  let said = out.filter(Boolean).join(', ');
  if (!/[.!?:]$/.test(said)) said += '.';
  if (!el.matches(CONTROL) && el.querySelector('a[href], button')) said += ' Press Enter to open the link.';
  return said;
}

function explicitSections(): Section[] {
  return [...document.querySelectorAll<HTMLElement>('[data-tts-section]')].filter(visible).map((el) => ({
    el,
    label: el.dataset.ttsSection || 'Section',
    summary: el.dataset.ttsSummary,
    noun: el.dataset.ttsNoun,
    items: [...el.querySelectorAll<HTMLElement>(el.dataset.ttsItems || ITEM)].filter(
      (item) => usable(item) && item.closest('[data-tts-section]') === el,
    ),
  }));
}

/** Text pages: every h1–h3 starts a section; its paragraphs and list items are the items. */
function proseSections(): Section[] {
  const out: Section[] = [];
  for (const article of document.querySelectorAll<HTMLElement>('.prose')) {
    if (article.closest('[data-tts-section]')) continue;
    let current: Section | undefined;
    for (const child of article.children) {
      if (!(child instanceof HTMLElement) || !visible(child)) continue;
      if (/^H[1-3]$/.test(child.tagName)) {
        current = { el: child, label: text(child), items: [] };
        out.push(current);
        continue;
      }
      if (!current) {
        current = { el: child, label: 'Page text', items: [] };
        out.push(current);
      }
      if (child.tagName === 'UL' || child.tagName === 'OL') {
        current.items.push(...[...child.children].filter((li): li is HTMLElement => li instanceof HTMLElement && visible(li)));
      } else if (text(child)) current.items.push(child);
    }
  }
  for (const s of out) if (s.items.length && s.items.every((i) => i.tagName === 'P')) s.noun = 'paragraphs';
  return out;
}

/** All sections, in page order. Built again on every key press, because the page changes. */
function sections(): Section[] {
  return [...explicitSections(), ...proseSections()].sort((a, b) =>
    a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}

function sectionText(s: Section): string {
  let out = `${s.label}.`;
  if (s.summary) return `${out} ${s.summary}`;
  const n = s.items.length;
  if (!n) return out;
  const pressable = s.items.every((i) => i.hasAttribute('aria-pressed'));
  const noun = s.noun ?? (pressable ? 'options' : 'items');
  out += ` ${n} ${n === 1 ? noun.replace(/s$/, '') : noun}.`;
  if (pressable) {
    const chosen = s.items.filter((i) => i.getAttribute('aria-pressed') === 'true').map(nameOf);
    out += chosen.length ? ` Selected: ${chosen.join(', ')}.` : ' None selected.';
  }
  return out;
}

// ---------- moving around ----------

// Where we are. Elements can be replaced when the page updates, so the label and the numbers are kept as a fallback.
const at = { section: null as HTMLElement | null, label: '', sectionIndex: -1, item: null as HTMLElement | null, itemIndex: -1 };

function locate(list: Section[]): { si: number; ii: number } {
  if (!at.section) return { si: -1, ii: -1 };
  let si = list.findIndex((s) => s.el === at.section);
  if (si < 0) si = list.findIndex((s) => s.label === at.label);
  if (si < 0) si = Math.min(at.sectionIndex, list.length - 1);
  let ii = -1;
  if (si >= 0 && at.item) {
    ii = list[si].items.indexOf(at.item);
    if (ii < 0) ii = Math.min(at.itemIndex, list[si].items.length - 1);
  }
  return { si, ii };
}

/** Shows where Read aloud is: a dashed outline on the section, a solid one on the item. */
function mark(section: HTMLElement | null, item: HTMLElement | null) {
  // An attribute, not a class: React rewrites the class of its elements when they change.
  document.querySelectorAll('[data-tts-here]').forEach((e) => e.removeAttribute('data-tts-here'));
  section?.setAttribute('data-tts-here', 'section');
  item?.setAttribute('data-tts-here', 'item');
}

function setPosition(list: Section[], si: number, ii: number) {
  const s = list[si];
  at.section = s.el;
  at.label = s.label;
  at.sectionIndex = si;
  at.item = ii >= 0 ? s.items[ii] : null;
  at.itemIndex = ii;
  mark(s.el, at.item);
}

let movingFocus = false;
function focus(el: HTMLElement) {
  if (!el.matches(`${CONTROL}, [tabindex]`)) el.setAttribute('tabindex', '-1');
  movingFocus = true;
  el.focus({ preventScroll: true });
  movingFocus = false;
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
}

function moveSection(step: number) {
  const list = sections();
  if (!list.length) return say('This page has no sections.');
  const { si } = locate(list);
  let next = si + step;
  if (si < 0) {
    // Start at the page content, not at the menu: Down goes to the first section in <main>, Up to the one above it.
    const main = list.findIndex((s) => s.el.closest('main'));
    const start = main < 0 ? 0 : main;
    next = step > 0 ? start : Math.max(start - 1, 0);
  }
  if (next < 0) return say('Top of the page. Press down to go on.');
  if (next >= list.length) return say('End of the page. Press up to go back.');
  setPosition(list, next, -1);
  focus(list[next].el);
  say(sectionText(list[next]));
}

function moveItem(step: number) {
  const list = sections();
  const { si, ii } = locate(list);
  if (si < 0) return moveSection(1);
  const s = list[si];
  if (!s.items.length) return say(`There is nothing to choose in ${s.label}. Press down for the next section.`);
  const next = ii + step;
  if (next < 0) return say(`Start of ${s.label}. Press right to go through it.`);
  if (next >= s.items.length) return say(`End of ${s.label}. Press down for the next section.`);
  setPosition(list, si, next);
  focus(s.items[next]);
  say(describe(s.items[next]));
}

/** Enter or Space on text that contains a link (a source, a footer line): open the link. Buttons and links work by themselves. */
function activate(e: KeyboardEvent) {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || el === document.body || el.matches(CONTROL)) return;
  const target = el.querySelector<HTMLElement>('a[href], button');
  if (!target) return;
  e.preventDefault();
  if (target instanceof HTMLAnchorElement) say(`Opening the link${target.target === '_blank' ? ' in a new tab' : ''}.`);
  target.click();
}

/** Puts the Read aloud position on the focused element, without speaking. */
function syncToFocus(): Section | undefined {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return;
  const list = sections();
  for (let si = 0; si < list.length; si++) {
    const ii = list[si].items.indexOf(el);
    if (ii >= 0 || list[si].el === el) {
      setPosition(list, si, ii);
      return list[si];
    }
  }
}

const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');

document.addEventListener('keydown', (e) => {
  // Alt + Shift + R turns Read aloud on or off on any page. e.code, because Option changes the letter on a Mac.
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyR') {
    e.preventDefault();
    setTts(!ttsOn);
    return;
  }
  if (!ttsOn || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
  switch (e.key.length === 1 ? e.key.toLowerCase() : e.key) {
    case 'ArrowDown':
    case 's':
      moveSection(1);
      break;
    case 'ArrowUp':
    case 'w':
      moveSection(-1);
      break;
    case 'ArrowRight':
    case 'd':
      moveItem(1);
      break;
    case 'ArrowLeft':
    case 'a':
      moveItem(-1);
      break;
    case 'h':
    case '?':
      say(HELP);
      break;
    case 'Escape':
      synth?.cancel();
      return; // Escape also closes menus, so do not stop it.
    case 'Enter':
    case ' ':
      activate(e);
      return;
    default:
      return;
  }
  e.preventDefault(); // no page scrolling, no typing
});

// Tab, Shift+Tab and mouse clicks move focus too: read what got focus, and continue from there.
document.addEventListener('focusin', (e) => {
  if (!ttsOn || movingFocus || !(e.target instanceof HTMLElement)) return;
  const el = e.target;
  const s = syncToFocus();
  if (s && s.el === el && !s.items.includes(el)) say(sectionText(s));
  else say(describe(el));
});

// After a button is pressed, say its new state and any update in the page's live regions
// ("2 life areas differ"), the same as a screen reader would.
document.addEventListener(
  'click',
  (e) => {
    if (!ttsOn || !(e.target instanceof Element)) return;
    const el = e.target.closest<HTMLElement>('button, [role="switch"]');
    if (!el || el.hasAttribute('data-a11y-setting') || el === quick) return;
    const regions = () => new Map([...document.querySelectorAll('[aria-live]')].map((r) => [r, text(r)] as const));
    const before = regions();
    const said = sayCount;
    setTimeout(() => {
      if (!ttsOn || sayCount !== said) return; // a key was pressed since: that is newer
      const news = [...regions()].filter(([r, t]) => t && t !== before.get(r)).map(([, t]) => t);
      say([el.isConnected ? describe(el) : '', ...news].filter(Boolean).join(' '));
    }, 60);
  },
  true, // capture: runs before React updates the page, so "before" is really before
);

render();
if (ttsOn && captionText) captionText.textContent = 'Read aloud is on. Press an arrow key to start, or H for help.';
