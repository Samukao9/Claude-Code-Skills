// Light, dark or the one of the system, and the size of the letters. index.html reads the same key before the first paint.
const KEY = 'teresa:look';
export const LOOKS = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']];
export const SIZES = [['', 'Normal'], ['large', 'Grande'], ['larger', 'Maior']];

const root = document.documentElement;
const night = matchMedia('(prefers-color-scheme: dark)');
export const isDark = () => (root.dataset.look ?? root.dataset.theme ?? (night.matches ? 'dark' : 'light')) === 'dark';

const listeners = new Set();
/** Runs `fn` when the page changes between light and dark for any reason. */
export function onLook(fn) { listeners.add(fn); return () => listeners.delete(fn); }
let last = isDark();
const tell = () => { if (isDark() !== last) { last = isDark(); listeners.forEach(fn => fn(last)); } };
night.addEventListener('change', tell);
new MutationObserver(tell).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-look'] });

/** @param {{look?: string, size?: string}} [prefs] what the learner chose, or nothing for the system's */
export function applyLook({ look = 'auto', size = '' } = {}) {
  if (look === 'auto') delete root.dataset.look; else root.dataset.look = look;
  if (size) root.dataset.size = size; else delete root.dataset.size;
  try { localStorage.setItem(KEY, JSON.stringify({ look, size })); } catch { /* it holds for this visit */ }
}
