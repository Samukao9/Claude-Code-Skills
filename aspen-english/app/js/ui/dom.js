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
export function toast(text) {
  const box = document.getElementById('toast');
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
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', e => { if (e.target === d) close(); });
  document.body.append(d);
  d.showModal();
  return d;
}
