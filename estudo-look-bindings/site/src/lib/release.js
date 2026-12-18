// Release-setting logic for the 2026/27 chart (manual pp.70-72).
import { COLS, ROWS, TORQUE } from '../content/chart.js';

const LIGHT_SKIER_LB = 48;     // p.70: "less than 48 lbs - move one row maximum"
const NO_CORRECTION_LB = 29;   // p.71 note 1
const NO_MINUS_ONE_LB = 38;    // p.71 note 2
// Typo guards, not chart values: real skiers and boot soles stay well inside these.
const MAX_LB = 450;
const SOLE_MM = [150, 420];
const LAST = ROWS.length - 1;

const idxOf = code => ROWS.findIndex(r => r.code === code);
const clampIdx = i => Math.max(0, Math.min(LAST, i));
const inRange = (v, [min, max]) => v >= min && v <= max;

export function codeFromWeight(lb) {
  if (!Number.isFinite(lb)) return null;
  const row = ROWS.find(r => r.lb && inRange(lb, r.lb));
  return row ? row.code : null;
}

export function codeFromHeight(inches) {
  if (!Number.isFinite(inches)) return null;
  const row = ROWS.find(r => r.height && inRange(inches, r.height));
  return row ? row.code : null;
}

export function colForSole(bsl) {
  return COLS.find(c => bsl >= c.min && bsl <= c.max) || null;
}

/** Indicator for a code and column; an empty box moves across the row to the nearest value. */
export function indicatorFor(code, colN) {
  const ind = ROWS[idxOf(code)].ind;
  const want = colN - 1;
  if (ind[want] != null) return { value: ind[want], col: colN, wantedCol: colN, shifted: false };
  for (let d = 1; d < ind.length; d++) {
    for (const j of [want - d, want + d]) {
      if (j >= 0 && j < ind.length && ind[j] != null) {
        return { value: ind[j], col: j + 1, wantedCol: colN, shifted: true };
      }
    }
  }
  return null;
}

/** Reference torque plus inspection (±1 row) and in-use (±2 rows) ranges. */
export function torqueFor(code) {
  const t = idxOf(code) + 1; // TORQUE has one extra row on top
  const pick = (k, a, b) => (TORQUE[a] && TORQUE[b] ? [TORQUE[a][k], TORQUE[b][k]] : null);
  return {
    twist: TORQUE[t].twist,
    fwd: TORQUE[t].fwd,
    inspection: { twist: pick('twist', t - 1, t + 1), fwd: pick('fwd', t - 1, t + 1) },
    inUse: { twist: pick('twist', t - 2, t + 2), fwd: pick('fwd', t - 2, t + 2) },
  };
}

function fail(en, pt, es) {
  return { ok: false, error: en, errorPt: pt, errorEs: es };
}

/** Full five-step trace for one skier. */
export function computeSetting(input) {
  const lb = Number.isFinite(input.lb) ? Math.round(input.lb)
    : Number.isFinite(input.kg) ? Math.round(input.kg * 2.20462) : NaN;
  const inches = Number.isFinite(input.inches) ? Math.round(input.inches)
    : Number.isFinite(input.cm) ? Math.round(input.cm / 2.54) : null;
  const age = Number(input.age);
  const bsl = Number(input.bsl);
  const pref = input.pref || 'I';

  if (!Number.isFinite(lb) || lb <= 0) return fail('Enter the skier weight.', 'Digite o peso do esquiador.', 'Escribe el peso del esquiador.');
  if (lb < 22) return fail('Under 22 lb is below the chart. Ask a senior technician.', 'Abaixo de 22 lb fica fora da tabela. Chame um técnico mais experiente.', 'Menos de 22 lb queda fuera de la tabla. Llama a un técnico con más experiencia.');
  if (lb > MAX_LB) return fail('That weight looks wrong. Check the number and the unit (lb or kg).', 'Esse peso parece errado. Confira o número e a unidade (lb ou kg).', 'Ese peso parece incorrecto. Revisa el número y la unidad (lb o kg).');
  if (!Number.isFinite(age) || age <= 0) return fail('Enter the skier age.', 'Digite a idade do esquiador.', 'Escribe la edad del esquiador.');
  if (!Number.isFinite(bsl) || bsl <= 0) return fail('Enter the boot sole length in mm (printed on the side of the boot heel).', 'Digite o comprimento da sola em mm (vem gravado na lateral do calcanhar da bota).', 'Escribe la longitud de la suela en mm (viene grabada en el lateral del talón de la bota).');
  if (Math.round(bsl) < SOLE_MM[0] || Math.round(bsl) > SOLE_MM[1]) return fail('That boot sole length looks wrong. Check the number printed on the side of the boot heel (in mm).', 'Esse comprimento de sola parece errado. Confira o número gravado na lateral do calcanhar da bota (em mm).', 'Esa longitud de suela parece incorrecta. Revisa el número grabado en el lateral del talón de la bota (en mm).');
  if (pref === '-I' && lb <= NO_MINUS_ONE_LB) return fail('(-I) is not appropriate for skiers 38 lb and under (p.71, note 2).', '(-I) não é apropriado para esquiadores de 38 lb ou menos (p.71, nota 2).', '(-I) no es apropiado para esquiadores de 38 lb o menos (p.71, nota 2).');

  const steps = [];
  // Step 1: weight and height
  const weightCode = codeFromWeight(lb);
  const heightCode = codeFromHeight(inches);
  const baseIdx = heightCode == null ? idxOf(weightCode) : Math.min(idxOf(weightCode), idxOf(heightCode));
  const baseCode = ROWS[baseIdx].code;
  steps.push({
    n: 1,
    en: heightCode == null
      ? `Weight ${lb} lb → code ${weightCode}.`
      : `Weight ${lb} lb → ${weightCode}; height ${inches} in → ${heightCode}. Use the one nearer the top: ${baseCode}.`,
    pt: heightCode == null
      ? `Peso ${lb} lb → código ${weightCode}.`
      : `Peso ${lb} lb → ${weightCode}; altura ${inches} pol → ${heightCode}. Usa o mais perto do topo: ${baseCode}.`,
    es: heightCode == null
      ? `Peso ${lb} lb → código ${weightCode}.`
      : `Peso ${lb} lb → ${weightCode}; altura ${inches} pulg → ${heightCode}. Usa el que esté más arriba: ${baseCode}.`,
  });

  const noCorrection = lb <= NO_CORRECTION_LB;
  // Step 2: release preference (type I = chart as printed)
  const prefType = pref === '-I' ? 'I' : pref === 'III+' ? 'III' : pref;
  let move = noCorrection ? 0 : { I: 0, II: 1, III: 2 }[prefType] ?? 0;
  let capped = false;
  if (lb < LIGHT_SKIER_LB && move > 1) { move = 1; capped = true; }
  // III+ only adds a heel row; under 48 lb the one-row maximum is already used up by type III.
  const plusCapped = capped && pref === 'III+';
  const prefIdx = clampIdx(baseIdx + move);
  steps.push({
    n: 2,
    en: noCorrection ? `29 lb and under: no further correction (p.71 note 1). Stay at ${baseCode}.`
      : `Type ${plusCapped ? 'III+' : prefType}: move down ${move} row${move === 1 ? '' : 's'}${capped ? ` (under 48 lb: one row maximum${plusCapped ? ', so the heel goes no further' : ''})` : ''} → ${ROWS[prefIdx].code}.`,
    pt: noCorrection ? `29 lb ou menos: nenhuma outra correção (p.71 nota 1). Fica em ${baseCode}.`
      : `Tipo ${plusCapped ? 'III+' : prefType}: desce ${move} linha${move === 1 ? '' : 's'}${capped ? ` (abaixo de 48 lb: no máximo uma linha${plusCapped ? ', então o calcanhar não desce mais' : ''})` : ''} → ${ROWS[prefIdx].code}.`,
    es: noCorrection ? `29 lb o menos: ninguna otra corrección (p.71 nota 1). Se queda en ${baseCode}.`
      : `Tipo ${plusCapped ? 'III+' : prefType}: baja ${move} fila${move === 1 ? '' : 's'}${capped ? ` (menos de 48 lb: como máximo una fila${plusCapped ? ', así que la talonera no baja más' : ''})` : ''} → ${ROWS[prefIdx].code}.`,
  });

  // Step 3: age
  const ageMove = noCorrection ? 0 : (age >= 50 || age <= 9) ? -1 : 0;
  const finalIdx = clampIdx(prefIdx + ageMove);
  const finalCode = ROWS[finalIdx].code;
  steps.push({
    n: 3,
    en: ageMove ? `Age ${age} (${age >= 50 ? '50 or over' : '9 or younger'}): move up 1 row → ${finalCode}.` : `Age ${age}: no change → ${finalCode}.`,
    pt: ageMove ? `Idade ${age} (${age >= 50 ? '50 ou mais' : '9 ou menos'}): sobe 1 linha → ${finalCode}.` : `Idade ${age}: não muda → ${finalCode}.`,
    es: ageMove ? `Edad ${age} (${age >= 50 ? '50 o más' : '9 o menos'}): sube 1 fila → ${finalCode}.` : `Edad ${age}: no cambia → ${finalCode}.`,
  });

  // Step 4: boot sole length
  const col = colForSole(Math.round(bsl));
  const indicator = indicatorFor(finalCode, col.n);
  steps.push({
    n: 4,
    en: `Sole ${Math.round(bsl)} mm → column ${col.n} (${col.label}). Code ${finalCode} → indicator ${indicator.value}${indicator.shifted ? ` (empty box: moved across the row to column ${indicator.col})` : ''}.`,
    pt: `Sola ${Math.round(bsl)} mm → coluna ${col.n} (${col.label}). Código ${finalCode} → indicador ${indicator.value}${indicator.shifted ? ` (quadrado vazio: andou na linha até a coluna ${indicator.col})` : ''}.`,
    es: `Suela ${Math.round(bsl)} mm → columna ${col.n} (${col.label}). Código ${finalCode} → indicador ${indicator.value}${indicator.shifted ? ` (casilla vacía: se movió por la fila hasta la columna ${indicator.col})` : ''}.`,
  });

  // Step 5: torque ranges
  const tq = torqueFor(finalCode);
  steps.push({
    n: 5,
    en: `Reference torque: twist ${tq.twist} Nm, forward lean ${tq.fwd} Nm. Inspection = one row above/below; in-use = two rows above/below.`,
    pt: `Torque de referência: torção ${tq.twist} Nm, flexão ${tq.fwd} Nm. Inspeção = uma linha acima/abaixo; em uso = duas linhas acima/abaixo.`,
    es: `Torque de referencia: torsión ${tq.twist} Nm, flexión ${tq.fwd} Nm. Inspección = una fila arriba/abajo; en uso = dos filas arriba/abajo.`,
  });

  const result = {
    ok: true, lb, inches, age, bsl: Math.round(bsl), pref,
    weightCode, heightCode, baseCode, finalCode, col, indicator,
    twist: tq.twist, fwd: tq.fwd, inspection: tq.inspection, inUse: tq.inUse,
    steps, split: null,
  };

  // Discretionary settings (p.72): different codes for toe (twist) and heel (forward lean)
  if (!noCorrection && (pref === '-I' || (pref === 'III+' && !plusCapped))) {
    const otherIdx = clampIdx(finalIdx + (pref === '-I' ? -1 : 1));
    const make = i => ({ code: ROWS[i].code, indicator: indicatorFor(ROWS[i].code, col.n), ...torqueFor(ROWS[i].code) });
    result.split = pref === '-I'
      ? { toe: make(otherIdx), heel: make(finalIdx) }
      : { toe: make(finalIdx), heel: make(otherIdx) };
  }
  return result;
}
