// Help language: the site is in English; the help under each text is Portuguese or Spanish.
import { ES } from '../content/es.js';

export const LANGS = {
  pt: { code: 'PT', name: 'Português', tag: 'pt-BR', show: 'show Portuguese', word: 'Portuguese' },
  es: { code: 'ES', name: 'Español', tag: 'es', show: 'show Spanish', word: 'Spanish' },
};

// x is { pt, es? } or a Portuguese string. Spanish: the text's own es, else the dictionary, else Portuguese.
export function pick(x, lang, dict = ES) {
  if (x == null) return '';
  const pt = typeof x === 'string' ? x : x.pt;
  if (lang !== 'es') return pt ?? '';
  return (typeof x === 'object' && x.es) || dict[pt] || pt || '';
}
