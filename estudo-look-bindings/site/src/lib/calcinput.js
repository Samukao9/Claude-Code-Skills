// Turns the calculator form fields (strings) into the input of computeSetting.
export function calcInput(s) {
  const n = v => (String(v ?? '').trim() === '' ? NaN : Number(v));
  const pos = v => (Number.isFinite(n(v)) && n(v) > 0 ? n(v) : 0);
  const input = { age: n(s.age), pref: s.pref, bsl: n(s.bsl) };
  if (s.wu === 'kg') input.kg = n(s.w); else input.lb = n(s.w);
  if (s.hu === 'cm') {
    if (pos(s.cm)) input.cm = n(s.cm);
  } else if (pos(s.ft) + pos(s.inch) > 0) {
    // Feet and inches, feet only, or the whole height typed in the inches box.
    input.inches = pos(s.ft) * 12 + pos(s.inch);
  }
  return input;
}
