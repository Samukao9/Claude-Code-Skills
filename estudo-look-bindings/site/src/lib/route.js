// Hash routes. The artifact host passes only a plain #name (letters, digits, hyphens).
export const PRACTICE_MODES = ['drills', 'rental', 'retail', 'cards'];
const TOP = ['learn', 'calc', 'practice', 'glossary'];

export function parseRoute(hash) {
  const h = String(hash || '').replace(/^#/, '');
  if (!/^[a-z0-9-]*$/.test(h)) return { view: 'home' };
  if (TOP.includes(h)) return { view: h };
  if (h.startsWith('learn-')) {
    const id = h.slice(6);
    return id ? { view: 'lesson', id } : { view: 'learn' };
  }
  if (h.startsWith('practice-')) {
    const mode = h.slice(9);
    return PRACTICE_MODES.includes(mode) ? { view: 'practice', mode } : { view: 'practice' };
  }
  return { view: 'home' };
}

export function routeHash(r) {
  if (r.view === 'lesson') return `#learn-${r.id}`;
  if (r.view === 'practice' && r.mode) return `#practice-${r.mode}`;
  return `#${r.view}`;
}
