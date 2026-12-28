// What to bring back in a review. Distance is counted in answered activities ("clock"), never in time.

const GAP = [4, 12, 40, 120, 300, 800];

/** @param {'1'|'2'|'0'|'s'|'n'|'k'} code evidence: first try, helped, missed, self-marked yes, self-marked no, skipped */
export function touch(mem, id, code, clock) {
  if (code === 'k') return mem;
  const old = mem[id] ?? { s: 0, n: 0, x: 0 };
  const missed = code === '0' || code === 'n';
  const s = missed ? Math.max(0, old.s - 2) : code === '2' ? Math.max(1, old.s) : Math.min(code === 's' ? 3 : 5, old.s + 1);
  return { ...mem, [id]: { s, at: clock, n: old.n + 1, x: old.x + (missed ? 1 : 0) } };
}

/** Items asking for review, most urgent first. `atLeast` fills up with the next ones in line. */
export function queue(mem, clock, { atLeast = 0, limit = Infinity } = {}) {
  const ranked = Object.entries(mem)
    .map(([id, m]) => ({ id, ...m, need: (clock - m.at) / GAP[m.s] + (m.s < 2 ? m.x * 0.1 : 0) }))
    .sort((a, b) => b.need - a.need);
  return ranked.filter((m, i) => m.need >= 1 || i < atLeast).slice(0, limit);
}
