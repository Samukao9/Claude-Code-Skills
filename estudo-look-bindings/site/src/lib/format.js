// Small text helpers shared by the views.
export function pagesLabel(pages) {
  const runs = [];
  for (const p of [...pages].sort((a, b) => a - b)) {
    const r = runs[runs.length - 1];
    if (r && p === r[1] + 1) r[1] = p;
    else runs.push([p, p]);
  }
  const txt = runs.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(', ');
  return pages.length === 1 ? `Manual p.${txt}` : `Manual pp.${txt}`;
}

export const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
