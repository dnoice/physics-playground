/*
✒ Metadata
    - Title: Instruments Deck Workspace (digiSpace Edition - v2.21)
    - File Name: deck.js
    - Relative Path: js/shell/deck.js
    - Artifact Type: javascript
    - Version: 2.21.1
    - Date: 12/03/2026
    - Update: Thursday, December 3, 2026
    - Author: Dennis 'dendogg' Smaltz
    - A.I. Acknowledgement: Anthropic - Claude Opus 5.5
    - Signature: ︻デ═─── ✦ ✦ ✦ | Aim Twice, Shoot Once!

✒ Changelog:
    - 2.21.1 (12/03/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for a deck that shows each part whole or not at all as the
      grip moves: fit() takes each pane's parts, least needed first (the
      chart's caption, then the chart, then the readings; in Inspect the
      objects list, the how-to, the actions, the portrait and the name, the
      focus chart and the figures, the empty note's second half; the timing
      strip in Insights), and hides whichever its box would cut, at once on a
      resize, and on the next frame when a part's own content changes or a
      card's entrance ends. The fixed 196 px short-deck switch is gone.
    - 2.19.0 (11/17/2026) [dendogg + Anthropic - Claude Opus 5.5] — On
      Dennis's call for drag handles and a duplication sweep: the grip is the
      deck's one size control, and the size button is gone. It lies across the
      gap above the deck; a drag or the arrow keys set any height, Home, Enter
      and End pick the compact, standard and tall presets, and a double-click
      steps through them as the button did. It runs on dragHandle(), and its
      value is the deck's height in pixels between its limits. On Dennis's
      call for honest tab marks: a selection no longer puts an amber dot on
      the Inspect tab, which read as something to look at; a new selection
      still opens the pane.
    - 2.6.0 (11/10/2026) [dendogg + Anthropic - Claude Opus 5.5] — Removed the
      unused deckPane() export.
    Earlier entries: see CHANGELOG.md

✒ Description:
    The frame of the instruments deck: which pane shows, how tall the deck
    is, which of its parts fit whole, and the rules that move between panes
    on their own. The panes' contents belong to instruments.js (Telemetry),
    details.js (Inspect) and diagnostics.js (Insights).

✒ Key Features:
    - A tablist with the roving-tabindex keyboard contract: arrows, Home and
      End move and select.
    - A new selection on the stage opens Inspect; clearing it returns to the
      pane that was showing before, unless the user moved on meanwhile.
    - One grip over the gap above the deck: a drag or the arrow keys set any
      height, Home, Enter and End pick the compact, standard and tall
      presets, and a double-click steps through them.
    - Whole or nothing: as the deck resizes, each part of the showing pane
      is shown whole or hidden, least needed first, never cut; the chart
      redraws whenever the deck changes size.

✒ Other Important Information:
    - Dependencies: none beyond the modules it imports
    - Compatible platforms: Evergreen browsers with ES modules, import maps
      and container queries (Chrome and Edge 105+, Firefox 110+, Safari
      16.4+)
---------
*/
import { $, clamp, dragHandle, store } from '../core/util.js';
import { revealTile } from './layout.js';
import { drawChart } from './panel.js';
import { announce } from './state.js';

/* ---------- panes ---------- */
export const PANES = ['telemetry', 'inspect', 'insights'];
const NAMES = { telemetry: 'Telemetry', inspect: 'Inspect', insights: 'Insights' };
const tile = () => $('#tile-deck');
let pane = 'telemetry', before = null;
export function showPane(id, { focus = false, auto = false, reveal = false } = {}) {
  if (!PANES.includes(id)) return;
  // An automatic switch remembers where it came from, so clearing the selection can go back there.
  before = auto ? (before || pane) : null;
  pane = id;
  for (const p of PANES) {
    const t = $(`#dt-${p}`), on = p === id;
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    $(`#dp-${p}`).hidden = !on;
    if (on && focus) t.focus();
  }
  tile().dataset.pane = id;
  fit();
  if (reveal) revealTile(tile());
  if (id === 'telemetry') requestAnimationFrame(() => drawChart());
}

/* ---------- whole or nothing ----------
   However far the grip goes, each part of a pane shows whole or not at all. Every list is one column of a pane, its
   least needed part first: while any part in a list runs past the box it sits in (its parent, up to the pane), the
   next one in it goes (.unfit, tiles.css). A part counts down to the lowest of its own children; a list that scrolls
   up and down counts by its own box, which tiles.css keeps at least one row tall, so it shows a whole row or goes.
   The objects list is settled first because its going widens the rest of Inspect. */
const FIT = {
  telemetry: [['#chart-caption', '.deck-chart', '#readouts']],
  inspect: [['#objects'], ['.details-how', '#details-actions', '.details-portrait', '.details-name'], ['.details-focus', '#details-rows'], ['.inspect-more', '#inspect-empty']],
  insights: [['.perf']],
};
const shows = n => !n.classList.contains('unfit') && n.getClientRects().length > 0;
function low(n) {
  let b = n.getBoundingClientRect().bottom;
  if (/auto|scroll/.test(getComputedStyle(n).overflowY)) return b;
  for (const c of n.children) { const r = c.getBoundingClientRect(); if (r.height) b = Math.max(b, r.bottom); }
  return b;
}
// The lowest a part may reach: the nearest bottom among the boxes it sits in, so a part that would spill over a
// neighbour below it in the same pane counts as cut as surely as one past the deck's edge.
function edge(n, p) {
  let e = Infinity;
  for (let a = n.parentElement; a; a = a.parentElement) { e = Math.min(e, a.getBoundingClientRect().bottom); if (a === p) break; }
  return e + 1;
}
function fit() {
  const p = $(`#dp-${pane}`);
  for (const n of tile().querySelectorAll('.unfit')) n.classList.remove('unfit');
  if (!p || p.hidden) return;
  for (const list of FIT[pane]) {
    const parts = list.map(s => p.querySelector(s)).filter(Boolean);
    for (let i = 0; i < parts.length && parts.some(n => shows(n) && low(n) > edge(n, p)); i++) parts[i].classList.add('unfit');
  }
}
// A part whose own content changes (a selection, a lab's new readings or caption) asks again on the next frame; a
// change of the deck's own size asks at once, inside its observer, so no frame paints a cut part.
let fitAsked = 0;
const askFit = () => { if (!fitAsked) fitAsked = requestAnimationFrame(() => { fitAsked = 0; fit(); }); };
/* Called by the Inspect pane whenever the selection changes: a new one opens Inspect, a cleared one goes back. A
   selection puts no mark on the Inspect tab: a tab's mark means a problem stands or something is unseen, and the
   selection is in plain view on the stage. */
export function noteSelection(had, has) {
  if (has && !had) { if (pane !== 'inspect') showPane('inspect', { auto: true }); }
  else if (!has && had) { if (pane === 'inspect' && before) { const b = before; before = null; showPane(b); } else before = null; }
}

/* ---------- size ---------- */
// The deck's height lives in --bay on the bento grid (workspace.css). A custom height is in pixels; the presets are
// the stylesheet's own, so they follow the viewport. The grip in the gap above the deck is the one control for both.
const MIN = 112;
const SIZES = ['compact', 'standard', 'tall'];
let size = 'standard', px = 0;
function applySize() {
  const b = $('#bento');
  b.classList.toggle('deck-compact', size === 'compact');
  b.classList.toggle('deck-tall', size === 'tall');
  b.classList.toggle('deck-sized', size === 'custom');
  if (size === 'custom') b.style.setProperty('--bay-px', `${Math.round(px)}px`); else b.style.removeProperty('--bay-px');
}
const saveSize = () => { store.set('deckSize', size); store.set('deckPx', px); };
function setSize(s) { size = s; applySize(); saveSize(); announce(`Instruments ${s}`); }
/* A double-click steps through the presets as the old size button did; from a dragged height it goes to standard. */
const nextSize = () => (size === 'custom' ? 'standard' : SIZES[(SIZES.indexOf(size) + 1) % SIZES.length]);
// Layout sizes, not drawn ones: the tiles' entrance animation scales them for a moment.
const height = () => tile().offsetHeight;
function resize(h) { px = clamp(h, MIN, ceiling()); size = 'custom'; applySize(); }
/* The tallest the stylesheet lets the deck be. Beside the inspector (two grid columns) the stage keeps 260 px under it;
   stacked in one column, the deck may take 80 % of the screen. */
function maxHeight() {
  const wide = getComputedStyle($('#bento')).gridTemplateColumns.trim().split(/\s+/).length > 1, stage = $('#tile-stage').offsetHeight;
  return wide && stage > 0 ? Math.max(MIN, Math.floor(stage + height() - 260)) : Math.round(innerHeight * 0.8);
}
// The grip's top: never below the deck's own height (a pixel of rounding), so the value never passes the maximum and
// a step up never shrinks the deck.
const ceiling = () => Math.max(maxHeight(), Math.round(height()));
function syncGrip() {
  const h = Math.round(height()), g = $('#deck-grip');
  g.setAttribute('aria-valuemax', String(ceiling()));
  g.setAttribute('aria-valuenow', String(h));
  g.setAttribute('aria-valuetext', `${h} pixels, ${size === 'custom' ? 'custom height' : size}`);
}

/* Wiring: run once from main.js after every module has evaluated. */
export function init() {
  const tabs = PANES.map(p => $(`#dt-${p}`));
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { showPane(PANES[i]); announce(`${NAMES[PANES[i]]} pane`); });
    t.addEventListener('keydown', e => {
      const n = tabs.length, j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
      if (j >= 0) { e.preventDefault(); showPane(PANES[j], { focus: true }); }
    });
  });
  // The old two-state toggle stored deckTall; it maps onto the tall preset.
  size = store.get('deckSize', store.get('deckTall', false) ? 'tall' : 'standard'); px = store.get('deckPx', 0) || 0;
  if (!SIZES.includes(size) && !(size === 'custom' && px >= MIN)) size = 'standard';
  applySize();

  // The grip: drag the top edge, or focus it and use the arrow keys (Page keys step further). Home, Enter and End
  // pick the compact, standard and tall presets, and a double-click steps through them.
  const grip = $('#deck-grip');
  let h0 = 0;
  dragHandle(grip, {
    slop: 3, busy: 'resizing-deck', save: saveSize,
    start: () => { h0 = height(); },
    move: (e, dx, dy) => resize(h0 - dy),
    keys: { ArrowUp: 24, ArrowDown: -24, PageUp: 96, PageDown: -96, Home: 'compact', Enter: 'standard', End: 'tall' },
    step: v => (typeof v === 'number' ? resize(height() + v) : setSize(v)),
  });
  grip.addEventListener('dblclick', () => setSize(nextSize()));
  // Any size change settles which parts fit whole, then redraws the chart at its new size. The grip's range
  // follows the console's height, so the console is watched too.
  const ro = new ResizeObserver(() => { fit(); syncGrip(); drawChart(); });
  ro.observe(tile()); ro.observe($('#bento'));
  // Parts sized by their own content are watched for size; parts that fill the pane only come and go.
  const grown = new ResizeObserver(askFit), shown = new MutationObserver(askFit);
  for (const s of ['#readouts', '#chart-caption', '.details-name']) grown.observe($(s));
  for (const s of ['#details', '#inspect-empty', '#objects', '#ip-now']) shown.observe($(s), { attributes: true, attributeFilter: ['hidden'] });
  // A card's entrance slides it in from 8 px down, so what was measured mid-slide is settled again once it lands.
  tile().addEventListener('animationend', askFit);
  showPane('telemetry');
}
