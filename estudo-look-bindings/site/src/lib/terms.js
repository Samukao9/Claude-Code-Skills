// Finds glossary terms inside lesson text: longest term first, whole words, plurals allowed,
// each term linked once per text. Returns plain segments; the UI sets them with textContent.
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ');

export function makeMatcher(glossary) {
  const terms = [...glossary].sort((a, b) => b.en.length - a.en.length);
  const alt = terms.map(t => esc(t.en).replace(/'/g, "['’]").replace(/\s+/g, '\\s+')).join('|');
  return {
    re: new RegExp(`\\b(?:${alt})(?:e?s)?\\b`, 'gi'),
    byKey: new Map(terms.map(t => [norm(t.en), t])),
  };
}

function lookup(s, byKey) {
  const k = norm(s);
  return byKey.get(k) || byKey.get(k.replace(/s$/, '')) || byKey.get(k.replace(/es$/, ''));
}

export function linkTerms(text, { re, byKey }) {
  const out = [];
  const used = new Set();
  let last = 0;
  for (const m of String(text).matchAll(re)) {
    const term = lookup(m[0], byKey);
    if (!term || used.has(term)) continue;
    used.add(term);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], term });
    last = m.index + m[0].length;
  }
  if (last < text.length || !out.length) out.push({ text: text.slice(last) });
  return out;
}
