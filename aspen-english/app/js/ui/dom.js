// Small helpers to build the page. Text always goes in as text.

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [e, fn] of Object.entries(v)) el.addEventListener(e, fn);
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k === 'style') el.style.cssText = v;
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}

const ICONS = {
  play: '<path d="M7 4v16l13-8z"/>',
  pen: '<path d="M4 20l1.200-4.800L15.800 4.600a2 2 0 0 1 2.900 0l.7.7a2 2 0 0 1 0 2.900L8.800 18.800z"/><path d="m13.800 6.600 3.600 3.600"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  slow: '<circle cx="12" cy="12" r="9"/><path d="M12 12 8 9"/><path d="M12 3v2M3 12h2M19 12h2"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
  record: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  near: '<path d="M4 9c3-3 5-3 8 0s5 3 8 0M4 16c3-3 5-3 8 0s5 3 8 0"/>',
  cross: '<path d="M18 6 6 18M6 6l12 12"/>',
  hint: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5A5 5 0 0 0 18 8 6 6 0 0 0 6 8c0 1.3.5 2.6 1.5 3.5.8.8 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  lesson: '<path d="M4 20 14 10l3 3L7 23zM14 10l5-7 2 2-4 8"/>',
  notebook: '<rect x="5" y="2" width="15" height="20" rx="2"/><path d="M9 2v20M2 7h4M2 12h4M2 17h4"/>',
  chart: '<path d="M4 20h17M7 16v-3M12 16V7M17 16v-6"/>',
  tune: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4c0-1 1-2 2-2h10a2 2 0 0 1 2 2"/>',
  save: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  open: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  again: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
  next: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  flag: '<path d="M4 22V4s2-1 5-1 4 2 7 2 4-1 4-1v11s-1 1-4 1-4-2-7-2-5 1-5 1"/>',
  send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  root: '<path d="M12 2v9M12 11c0 5-3 5-5 6s-3 3-4 5M12 11c0 5 3 5 5 6s3 3 4 5M12 11v11M8.5 16.4c.6 1.8.3 3.600-.5 5.400M15.500 16.400c-.6 1.800-.3 3.600.5 5.400"/>',
  leaf: '<path d="M12 21c-6-1.500-8.500-6-7.300-10.200C5.700 7 9.300 6.400 12 3c2.700 3.400 6.300 4 7.300 7.800C20.500 15 18 19.500 12 21zM12 22.500V9"/>',
  helpers: '<path d="M2 5 22 2.500M12 3.700V9M6 16.500V12a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4.500M3.500 16.500h17M7.500 16.500v5M16.500 16.500v5"/>',
  time: '<path d="M2 14h20M12 5v14"/><circle cx="6" cy="14" r="2.200" fill="currentColor"/><path d="M15 14h4" stroke-width="5"/>',
  verbs: '<circle cx="12" cy="4.500" r="2.500"/><circle cx="4.500" cy="18.500" r="2.500"/><circle cx="12" cy="18.500" r="2.500"/><circle cx="19.500" cy="18.500" r="2.500"/><path d="M12 7v9M12 11c-5 0-7.500 1.500-7.500 5M12 11c5 0 7.500 1.500 7.500 5"/>',
  ear: '<path d="M7 9a5.500 5.500 0 0 1 11 0c0 3.500-3 4.500-3.500 7.500-.4 2.500-1.800 4.500-4 4.500a3.500 3.500 0 0 1-3.500-3"/><path d="M10 9.500a2.500 2.500 0 0 1 5 0c0 2-2.500 2-2.500 4.500"/>',
  place: '<path d="M4 9v11h16V9"/><circle cx="12" cy="8" r="4.500"/>',
  probe: '<path d="M12 2v20M9 4.5h6"/><path d="M2 11.5c2.5-1.5 5-1.5 7 0M15 11.5c2-1.5 4.5-1.5 7 0M3 17h5.5M15.5 17H21"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  words: '<path d="M2 18 7 6l5 12M3.700 14h6.600"/><circle cx="17.500" cy="14.500" r="3.500"/><path d="M21 11v7"/>',
  stamp: '<path d="M5 21h14M6 17h12v-2.500a2 2 0 0 0-2-2h-2.500c-.5-1.500 1.500-3.500 1.500-6a3 3 0 0 0-6 0c0 2.500 2 4.500 1.500 6H8a2 2 0 0 0-2 2z"/>',
  keys: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.500 20.500-4.500-4.500"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m20.500 20.500-4.500-4.500M11 8v6M8 11h6"/>',
  unzoom: '<circle cx="11" cy="11" r="7"/><path d="m20.500 20.500-4.500-4.500M8 11h6"/>',
  sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M4.900 19.100l1.800-1.800M17.300 6.700l1.800-1.800"/>',
  moon: '<path d="M20.500 14.200A8.700 8.700 0 0 1 9.800 3.500a8.700 8.700 0 1 0 10.700 10.700z"/>',
  guide: '<path d="M12 2v20M9 22h6"/><path d="M6 4h12l3 2.500L18 9H6zM18 11.500H7l-3 2.500 3 2.500h11z"/>',
  talk: '<path d="M14 9a2 2 0 0 1-2 2H7l-4 3V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2zM17.500 9H19a2 2 0 0 1 2 2v10l-4-3h-5a2 2 0 0 1-2-2v-1.500"/>',
};
const SVG = 'http://www.w3.org/2000/svg';

export function icon(name) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'icon');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name];
  return s;
}

const RUN_SHAPES = {
  green: '<circle cx="12" cy="12" r="9"/>',
  blue: '<rect x="3.5" y="3.5" width="17" height="17"/>',
  black: '<path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/>',
  double: '<path d="M8 3 16 12 8 21 0 12z"/><path d="M16 3 24 12 16 21 8 12z"/>',
};
/** The sign of a ski run: circle, square, diamond, double diamond. */
export function runSign(run, label) {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '-3 -3 30 30');
  s.setAttribute('class', `sign sign-${run}`);
  if (label) { s.setAttribute('role', 'img'); s.setAttribute('aria-label', label); } else s.setAttribute('aria-hidden', 'true');
  s.innerHTML = RUN_SHAPES[run];
  return s;
}

export function button(text, { icon: name, kind = '', on, label, ...rest } = {}) {
  return h('button', { type: 'button', class: `btn ${kind}`.trim(), 'aria-label': label, on: { click: on }, ...rest }, name && icon(name), text && h('span', {}, text));
}

export const coarse = () => matchMedia('(pointer: coarse)').matches;
/** Gives the focus and leaves the place on the page to whoever is showing something. Safari moves the page a moment later, and that stops any other movement. */
export const take = el => el?.focus({ preventScroll: true });

/** The sweep of the page is only for those who accept motion. */
const sweep = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
/** Brings something into view. */
export const slideTo = (el, block) => el.scrollIntoView({ block, behavior: sweep() });

/** Once the page is drawn, shows what was just said and, up to `last`, what comes after it. When it does not all fit, the beginning counts more. The keyboard of a phone covers a part of the page. */
export const bring = (first, last = first) => requestAnimationFrame(() => {
  if (!first.isConnected || !last.isConnected) return;
  const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement), view = globalThis.visualViewport;
  const from = parseFloat(scrollPaddingTop) || 0, to = Math.min(innerHeight - (parseFloat(scrollPaddingBottom) || 0), view ? view.offsetTop + view.height - 12 : Infinity);
  const { top } = first.getBoundingClientRect(), { bottom } = last.getBoundingClientRect();
  const by = top < from || bottom - top > to - from ? top - from : Math.max(0, bottom - to);
  if (Math.abs(by) > 1) scrollBy({ top: by, behavior: sweep() });
});

/** A text box that grows with what is written. */
export function textbox({ rows = 1, onInput, ...props } = {}) {
  const t = h('textarea', { class: 'field', rows, spellcheck: 'false', autocapitalize: 'sentences', autocomplete: 'off', ...props });
  const fit = () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
  t.addEventListener('input', () => { fit(); onInput?.(t.value); });
  t.fit = fit;
  t.put = v => { t.value = v; fit(); onInput?.(v); };
  return t;
}

let toastTimer;
/** A short note. Whatever is outside an open dialog is out of reach for the eyes and for a screen reader, so the note goes in it. */
export function toast(text) {
  const box = document.getElementById('toast'), over = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
  if (box.parentNode !== over) over.append(box);
  box.textContent = text;
  box.dataset.on = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { delete box.dataset.on; }, 4500);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the clipboard can be blocked inside a frame */ }
  const t = h('textarea', { style: 'position:fixed;opacity:0' });
  t.value = text;
  document.body.append(t);
  t.select();
  const ok = document.execCommand('copy');
  t.remove();
  return ok;
}

/** A dialog the learner can always close. */
export function dialog(title, ...body) {
  const d = h('dialog', { class: 'dialog', 'aria-label': title });
  const close = () => d.close();
  d.append(h('div', { class: 'dialog-head' }, h('h2', {}, title), button('Fechar', { icon: 'cross', kind: 'quiet', on: close })), ...body.flat().filter(Boolean));
  d.addEventListener('close', () => { const note = document.getElementById('toast'); if (d.contains(note)) document.body.append(note); d.remove(); });
  /** The backdrop belongs to the dialog, and so does its own edge. A selection that starts inside may end out there too. */
  const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let out = false;
  d.addEventListener('pointerdown', e => { out = outside(e); });
  d.addEventListener('click', e => { if (out && outside(e)) close(); });
  document.body.append(d);
  d.showModal();
  return d;
}
