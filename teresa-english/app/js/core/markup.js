// "{It's|It is} cold." marks what the learner fills in. The first option is the best one.

/** -> [["It's", "It is"], " cold."] */
export function gapsIn(s) {
  const out = [];
  let last = 0;
  for (const m of s.matchAll(/\{([^}]*)\}/g)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1].split('|').map(x => x.trim()));
    last = m.index + m[0].length;
  }
  return last < s.length ? [...out, s.slice(last)] : out;
}

/** -> "It's cold." */
export const bare = s => s.replace(/\{([^}|]+)(?:\|[^}]*)?\}/g, '$1');
