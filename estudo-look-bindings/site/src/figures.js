// Lesson illustrations: small inline SVG drawings, one function per figure.
// Labels stay in English (the real terms to learn); the Portuguese help lives in each caption.
// Colours are CSS variables so the drawings follow the light and dark themes; the fallbacks
// keep a drawing readable on its own. The front of the ski is always on the LEFT.
import { ROWS } from './content/chart.js';
import { torqueFor } from './lib/release.js';

const C = {
  ski: 'var(--fig-ski,#e3e8ed)',
  boot: 'var(--fig-boot,#c7cfd8)',
  sole: 'var(--fig-sole,#8e99a6)',
  part: 'var(--fig-part,#a9c8ec)',
  paper: 'var(--fig-paper,#ffffff)',
  hl: 'var(--fig-hl,#d22630)',
  hlSoft: 'var(--fig-hl-soft,#f7d4d6)',
  ok: 'var(--fig-ok,#1d7f46)',
  okSoft: 'var(--fig-ok-soft,#d3eedd)',
  useSoft: 'var(--fig-use-soft,#fbe5b6)',
  refSoft: 'var(--fig-ref-soft,#bcd5f3)',
};
const YELLOW = '#f2c200'; // forward pressure tabs really are yellow
const WHITE = '#ffffff'; // the Pivot 2.0 tab really is white

const r1 = v => Math.round(v * 10) / 10;
const deg = d => (d * Math.PI) / 180;

function svg(w, h, label, parts) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" class="fig" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>${label}</title>${parts.join('')}</svg>`;
}

function text(x, y, s, { anchor, bold, size = 12, color = 'currentColor', faded } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}"${anchor ? ` text-anchor="${anchor}"` : ''}${bold ? ' font-weight="700"' : ''}${faded ? ' opacity=".55"' : ''} fill="${color}" stroke="none">${s}</text>`;
}

function leader(x1, y1, x2, y2) {
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke-width="1"/><circle cx="${x2}" cy="${y2}" r="2.5" fill="currentColor" stroke="none"/>`;
}

// Arrowhead with its tip at (x, y), pointing along `angle` (radians).
function head(x, y, angle, color = 'currentColor', size = 8) {
  const bx = x - size * Math.cos(angle), by = y - size * Math.sin(angle);
  const ox = (size / 2) * Math.sin(angle), oy = (size / 2) * Math.cos(angle);
  return `<polygon points="${r1(x)},${r1(y)} ${r1(bx + ox)},${r1(by - oy)} ${r1(bx - ox)},${r1(by + oy)}" fill="${color}" stroke="none"/>`;
}

function arrow(x1, y1, x2, y2, { color = 'currentColor', width = 2, size = 8, both = false } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), back = size - 1;
  const sx = both ? x1 + back * Math.cos(a) : x1, sy = both ? y1 + back * Math.sin(a) : y1;
  const line = `<path d="M${r1(sx)} ${r1(sy)}L${r1(x2 - back * Math.cos(a))} ${r1(y2 - back * Math.sin(a))}" stroke="${color}" stroke-width="${width}"/>`;
  return line + head(x2, y2, a, color, size) + (both ? head(x1, y1, a + Math.PI, color, size) : '');
}

function bindingOverview() {
  return svg(360, 230, 'Ski binding system seen from the side: toe piece and AFD at the front, the boot in the middle, heel piece and brake at the back', [
    `<path d="M352 180H44C26 180 16 172 8 158L4 160C12 178 24 190 44 190H352Z" fill="${C.ski}"/>`,
    `<rect x="52" y="172" width="92" height="8" fill="${C.part}"/>`,
    `<rect x="108" y="167" width="34" height="5" fill="${C.paper}"/>`,
    `<rect x="206" y="172" width="48" height="8" fill="${C.part}"/>`,
    `<rect x="246" y="174" width="84" height="6" fill="${C.part}"/>`,
    `<rect x="212" y="167" width="46" height="5" fill="${C.part}"/>`,
    `<path d="M112 153C112 140 118 132 132 128L166 112L174 46L240 40L246 96C250 120 254 138 256 153Z" fill="${C.boot}"/>`,
    `<rect x="104" y="153" width="160" height="14" fill="${C.sole}"/>`,
    `<path d="M56 172V156Q56 142 72 142H100Q112 142 114 148V151H102V172Z" fill="${C.part}"/>`,
    `<rect x="49" y="150" width="7" height="10" rx="1.5" fill="${C.boot}"/>`,
    `<path d="M266 174V151H252V146Q256 132 274 128H300Q322 128 326 148V174Z" fill="${C.part}"/>`,
    `<path d="M300 132L338 108Q344 105 346 111Q347 116 342 119L310 140Z" fill="${C.part}"/>`,
    `<path d="M236 177L318 187" stroke-width="3.5"/>`,
    text(14, 118, 'Toe piece'), leader(42, 122, 72, 146),
    text(118, 74, 'Boot'), leader(148, 71, 182, 76),
    text(262, 92, 'Heel piece'), leader(290, 96, 288, 132),
    text(18, 216, 'Ski'), leader(28, 205, 30, 184),
    text(110, 216, 'AFD'), leader(122, 205, 125, 170),
    text(276, 216, 'Brake'), leader(290, 205, 284, 183),
  ]);
}

function toePiece() {
  return svg(360, 220, 'Toe piece seen from above holding the boot toe: two wings around the toe, indicator window on top, adjustment screw at the front, AFD under the boot toe', [
    `<rect x="0" y="46" width="360" height="128" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 46H360M0 174H360"/>`,
    text(10, 64, 'Ski', { size: 11 }),
    `<path d="M360 66H200A30 44 0 0 0 200 154H360Z" fill="${C.boot}"/>`,
    text(290, 114, 'Boot'),
    `<rect x="182" y="86" width="46" height="48" rx="5" stroke-dasharray="4 3"/>`,
    `<path d="M74 82H150Q166 82 166 98V122Q166 138 150 138H74Q58 138 58 122V98Q58 82 74 82Z" fill="${C.part}"/>`,
    `<path d="M169 93.9A33 47 0 0 1 184.5 68.5L180.8 61.4A41 55 0 0 0 161.5 91.2Z" fill="${C.part}"/>`,
    `<path d="M169 126.1A33 47 0 0 0 184.5 151.5L180.8 158.6A41 55 0 0 1 161.5 128.8Z" fill="${C.part}"/>`,
    `<rect x="86" y="98" width="48" height="24" rx="3" fill="${C.paper}"/>`,
    `<path d="M92 102V108M100 102V106M108 102V108M116 102V106M124 102V108" stroke-width="1"/>`,
    `<path d="M108 100V120" stroke="${C.hl}" stroke-width="2.5"/>`,
    `<rect x="46" y="102" width="12" height="16" rx="2" fill="${C.boot}"/>`,
    `<path d="M50 105V115M54 105V115" stroke-width="1"/>`,
    text(30, 30, 'Indicator window'), leader(78, 35, 104, 104),
    text(176, 30, 'Wing'), leader(186, 35, 172, 76),
    text(8, 206, 'Adjustment screw'), leader(40, 196, 50, 118),
    text(124, 206, 'Wing'), leader(146, 196, 172, 144),
    text(204, 206, 'AFD (under the boot toe)'), leader(226, 196, 214, 134),
  ]);
}

function heelPiece() {
  let ticks = '';
  for (let x = 158; x <= 342; x += 8) ticks += `M${x} 172V175.5`;
  return svg(360, 228, 'Heel piece seen from the side: heel cup over the boot heel, lever, indicator window, forward pressure indicator and the track it slides on', [
    `<rect x="0" y="180" width="360" height="10" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 180H360M0 190H360"/>`,
    `<rect x="150" y="172" width="196" height="8" fill="${C.part}"/>`,
    `<path d="${ticks}" stroke-width="1"/>`,
    `<rect x="96" y="166" width="56" height="14" fill="${C.part}"/>`,
    `<rect x="100" y="160" width="70" height="6" fill="${C.part}"/>`,
    `<path d="M0 146H166C160 120 152 80 146 40L144 18H0Z" fill="${C.boot}"/>`,
    `<rect x="0" y="146" width="172" height="14" fill="${C.sole}"/>`,
    text(40, 100, 'Boot'),
    `<path d="M176 172V144H160V138Q164 120 186 116H262Q300 116 306 146V172Z" fill="${C.part}"/>`,
    `<path d="M266 118L326 84Q334 80 338 88Q340 94 334 98L282 132Z" fill="${C.part}"/>`,
    `<rect x="198" y="128" width="44" height="16" rx="2" fill="${C.paper}"/>`,
    `<path d="M204 131V137M211 131V135M218 131V137M225 131V135M232 131V137" stroke-width="1"/>`,
    `<path d="M220 130V142" stroke="${C.hl}" stroke-width="2.5"/>`,
    `<rect x="312" y="160" width="26" height="10" rx="2" fill="${C.paper}"/>`,
    `<rect x="313" y="161" width="12" height="8" fill="${YELLOW}" stroke="none"/>`,
    text(176, 30, 'Heel cup'), leader(192, 35, 168, 130),
    text(316, 50, 'Lever'), leader(330, 54, 316, 100),
    text(214, 72, 'Indicator window'), leader(236, 77, 232, 132),
    text(128, 206, 'Track (fits the boot length)'), leader(170, 196, 166, 176),
    text(356, 222, 'Forward pressure indicator', { anchor: 'end' }), leader(330, 211, 325, 167),
  ]);
}

function afd() {
  return svg(360, 214, 'AFD seen from above: the boot toe rests on the AFD and slides sideways on it when the toe piece releases', [
    `<rect x="0" y="36" width="360" height="128" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 36H360M0 164H360"/>`,
    `<path d="M40 72H96Q110 72 110 86V114Q110 128 96 128H40Q24 128 24 114V86Q24 72 40 72Z" fill="${C.part}"/>`,
    `<rect x="122" y="76" width="56" height="48" rx="5" fill="${C.hlSoft}" stroke="${C.hl}"/>`,
    `<path d="M360 56H164A34 44 0 0 0 164 144H360Z" fill="${C.boot}" fill-opacity=".55"/>`,
    `<path d="M360 56H164A34 44 0 0 0 164 144H360" stroke-dasharray="5 4" transform="rotate(-6 520 100)"/>`,
    `<path d="M118 90Q108 118 120 146" stroke="${C.hl}" stroke-width="2.5"/>`,
    head(121.4, 149.2, Math.atan2(28, 12), C.hl, 9),
    text(24, 26, 'Toe piece'), leader(50, 31, 56, 74),
    text(150, 26, 'AFD'), leader(160, 31, 150, 82),
    text(232, 26, 'Boot'), leader(244, 31, 250, 62),
    text(236, 190, 'dashed = after release', { size: 11 }),
    text(8, 206, 'The toe slides sideways on the AFD'),
  ]);
}

function brake() {
  return svg(360, 204, 'Brake seen from the front: the ski waist must fit the brake range and the arms must reach at least 30 mm below the base; a brake narrower than the ski waist hits the ski', [
    // left: a brake that fits
    `<path d="M72 13l5 5 9-10" stroke="${C.ok}" stroke-width="3"/>`,
    text(92, 20, 'Fits', { bold: true, color: C.ok }),
    text(110, 42, 'B90 brake: 80–90 mm', { anchor: 'middle', size: 11 }),
    `<path d="M86 64C70 64 62 68 62 78V118M134 64C150 64 158 68 158 78V118" stroke-width="4"/>`,
    `<circle cx="62" cy="118" r="3.5" fill="currentColor"/><circle cx="158" cy="118" r="3.5" fill="currentColor"/>`,
    `<rect x="70" y="70" width="80" height="14" fill="${C.ski}"/>`,
    `<rect x="80" y="56" width="60" height="14" rx="3" fill="${C.part}"/>`,
    `<path d="M70 86V102M150 86V102" stroke-width="1"/>`,
    arrow(70, 96, 150, 96, { both: true, size: 6, width: 1.5 }),
    text(110, 111, 'ski waist 85 mm', { anchor: 'middle', size: 11 }),
    `<path d="M38 84H56M38 118H56" stroke-width="1"/>`,
    arrow(44, 84, 44, 118, { both: true, size: 6, width: 1.5 }),
    text(36, 100, '30 mm', { anchor: 'end', size: 11 }),
    text(36, 113, 'min.', { anchor: 'end', size: 11 }),
    // divider
    `<path d="M190 8V150" stroke-width="1" stroke-dasharray="3 4" opacity=".4"/>`,
    // right: the same brake on a wider ski
    `<path d="M243 12l9 9M252 12l-9 9" stroke="${C.hl}" stroke-width="3"/>`,
    text(258, 20, 'Too narrow', { bold: true, color: C.hl }),
    text(280, 42, 'B90 brake: 80–90 mm', { anchor: 'middle', size: 11 }),
    `<path d="M256 64C242 64 236 66 234 70M304 64C318 64 324 66 326 70" stroke-width="4"/>`,
    `<rect x="230" y="70" width="100" height="14" fill="${C.ski}"/>`,
    `<rect x="250" y="56" width="60" height="14" rx="3" fill="${C.part}"/>`,
    `<path d="M229 63l10 10M239 63l-10 10M321 63l10 10M331 63l-10 10" stroke="${C.hl}" stroke-width="2.5"/>`,
    `<path d="M230 86V102M330 86V102" stroke-width="1"/>`,
    arrow(230, 96, 330, 96, { both: true, size: 6, width: 1.5 }),
    text(280, 111, 'ski waist 100 mm', { anchor: 'middle', size: 11 }),
    text(280, 134, 'the arms hit the ski', { anchor: 'middle', size: 11, color: C.hl }),
    text(180, 178, 'Choose the brake whose range includes the ski waist.', { anchor: 'middle' }),
    text(180, 196, 'The arms must reach at least 30 mm below the base.', { anchor: 'middle' }),
  ]);
}

function bslMeasure() {
  return svg(360, 212, 'Boot seen from the side: the boot sole length is measured from the toe end to the heel end of the sole, and the number in mm is printed on the side of the sole', [
    `<path d="M44 132C44 116 52 108 70 104L118 90L126 44L236 38L246 90C262 110 290 126 318 132Z" fill="${C.boot}"/>`,
    `<rect x="30" y="132" width="300" height="18" fill="${C.sole}"/>`,
    `<rect x="252" y="135" width="62" height="12" rx="2" fill="${C.paper}"/>`,
    text(283, 144.5, '310 mm', { anchor: 'middle', size: 10, bold: true }),
    `<path d="M30 154V184M330 154V184" stroke-width="1"/>`,
    arrow(30, 178, 330, 178, { both: true, color: C.hl, size: 9 }),
    text(180, 171, 'Boot sole length (BSL)', { anchor: 'middle', bold: true }),
    text(180, 200, 'from the toe end to the heel end, in mm', { anchor: 'middle', size: 11 }),
    text(356, 24, 'Printed on the side of the sole', { anchor: 'end', size: 11 }),
    leader(310, 29, 306, 140),
  ]);
}

function indicatorWindow() {
  const X = v => 128 + (v - 3) * 28;
  const nums = [];
  let ticks = '';
  for (let v = 3; v <= 10; v++) nums.push(text(X(v), 84, String(v), { anchor: 'middle', size: 13, bold: v === 6 }));
  for (let v = 3; v <= 10; v += 0.5) ticks += `M${X(v)} 92V${Number.isInteger(v) ? 108 : 100}`;
  const R = 28, a1 = deg(-140), a2 = deg(-40);
  const p1 = [50 + R * Math.cos(a1), 100 + R * Math.sin(a1)], p2 = [50 + R * Math.cos(a2), 100 + R * Math.sin(a2)];
  return svg(360, 176, 'Indicator window: the scale shows the indicator values and the red indicator line reads 6; turning the adjustment screw moves the line', [
    `<rect x="108" y="58" width="236" height="84" rx="10" fill="${C.paper}"/>`,
    ...nums,
    `<path d="${ticks}" stroke-width="1.5"/>`,
    `<path d="M${X(6)} 90V126" stroke="${C.hl}" stroke-width="3"/>`,
    `<polygon points="${X(6)},122 ${X(6) - 6},133 ${X(6) + 6},133" fill="${C.hl}" stroke="none"/>`,
    text(226, 46, 'Indicator window', { anchor: 'middle', bold: true }),
    text(X(6), 162, 'Indicator line: reads 6', { anchor: 'middle' }),
    `<circle cx="50" cy="100" r="18" fill="${C.boot}"/>`,
    `<path d="M41 100H59M50 91V109" stroke-width="3"/>`,
    `<path d="M${r1(p1[0])} ${r1(p1[1])}A${R} ${R} 0 0 1 ${r1(p2[0])} ${r1(p2[1])}" stroke="${C.hl}"/>`,
    head(p2[0], p2[1], a2 + Math.PI / 2, C.hl), head(p1[0], p1[1], a1 - Math.PI / 2, C.hl),
    text(50, 144, 'Adjustment', { anchor: 'middle', size: 11 }),
    text(50, 158, 'screw', { anchor: 'middle', size: 11 }),
  ]);
}

function forwardPressure() {
  const minis = [
    [0, 162, 'Pivot 2.0', 'white tab on the arrows', (x, y) => [
      `<rect x="${x + 24}" y="${y + 42}" width="132" height="22" rx="3" fill="${C.part}"/>`,
      `<rect x="${x + 82}" y="${y + 46}" width="16" height="14" rx="2" fill="${WHITE}"/>`,
      `<polygon points="${x + 78},${y + 53} ${x + 68},${y + 47} ${x + 68},${y + 59}" fill="currentColor" stroke="none"/>`,
      `<polygon points="${x + 102},${y + 53} ${x + 112},${y + 47} ${x + 112},${y + 59}" fill="currentColor" stroke="none"/>`,
    ]],
    [180, 162, 'SPX · Metrix', 'yellow covers half', (x, y) => [
      `<rect x="${x + 30}" y="${y + 42}" width="120" height="22" rx="4" fill="${C.paper}"/>`,
      `<rect x="${x + 31}" y="${y + 43}" width="59" height="20" rx="3" fill="${YELLOW}" stroke="none"/>`,
      `<rect x="${x + 30}" y="${y + 42}" width="120" height="22" rx="4"/>`,
      `<path d="M${x + 90} ${y + 38}V${y + 68}" stroke-width="1" stroke-dasharray="3 3"/>`,
    ]],
    [0, 238, 'NX · NX RTL', 'mark in the middle', (x, y) => [
      `<rect x="${x + 30}" y="${y + 42}" width="120" height="22" rx="4" fill="${C.paper}"/>`,
      `<path d="M${x + 90} ${y + 37}V${y + 42}M${x + 90} ${y + 64}V${y + 69}" stroke-width="1.5"/>`,
      `<path d="M${x + 90} ${y + 45}V${y + 61}" stroke-width="3"/>`,
    ]],
    [180, 238, 'Konect', 'stud end inside horseshoe', (x, y) => [
      `<rect x="${x + 30}" y="${y + 49}" width="94" height="8" rx="2" fill="${C.boot}"/>`,
      `<path d="M${x + 98} ${y + 40}H${x + 128}A13 13 0 0 1 ${x + 128} ${y + 66}H${x + 98}" stroke-width="6"/>`,
    ]],
    [0, 314, 'Xpress', 'yellow in the front half', (x, y) => [
      text(x + 12, y + 58, '← front', { size: 10.5 }),
      `<rect x="${x + 56}" y="${y + 42}" width="104" height="22" rx="4" fill="${C.paper}"/>`,
      `<rect x="${x + 62}" y="${y + 45}" width="30" height="16" rx="2" fill="${YELLOW}"/>`,
      `<path d="M${x + 108} ${y + 38}V${y + 68}" stroke-width="1" stroke-dasharray="3 3"/>`,
    ]],
    [180, 314, 'Kid 4 · Team 4', 'line within the marks', (x, y) => [
      `<rect x="${x + 30}" y="${y + 38}" width="120" height="30" rx="3" fill="${C.part}"/>`,
      `<path d="M${x + 82} ${y + 40}V${y + 47}M${x + 98} ${y + 40}V${y + 47}" stroke-width="2"/>`,
      `<rect x="${x + 60}" y="${y + 50}" width="60" height="12" rx="2" fill="${C.boot}"/>`,
      `<path d="M${x + 90} ${y + 48}V${y + 64}" stroke-width="2.5"/>`,
    ]],
  ];
  return svg(360, 392, 'Forward pressure: the heel piece pushes the boot toward the toe piece; the OK sign is different for each binding family', [
    text(12, 20, '← front of the ski', { size: 11 }),
    text(354, 40, 'Forward pressure', { anchor: 'end', bold: true, color: C.hl }),
    arrow(330, 54, 252, 54, { color: C.hl, width: 3, size: 10 }),
    `<rect x="0" y="118" width="360" height="8" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 118H360M0 126H360"/>`,
    `<rect x="18" y="110" width="70" height="8" fill="${C.part}"/>`,
    `<path d="M22 110V96Q22 84 36 84H62Q72 84 76 90V98H66V110Z" fill="${C.part}"/>`,
    `<path d="M76 100C76 90 82 84 94 82L118 72L122 28L178 24L184 64C188 80 210 94 236 100Z" fill="${C.boot}"/>`,
    `<rect x="68" y="100" width="176" height="10" fill="${C.sole}"/>`,
    `<rect x="226" y="110" width="110" height="8" fill="${C.part}"/>`,
    `<path d="M248 110V98H234V93Q238 80 256 78H292Q314 78 318 98V110Z" fill="${C.part}"/>`,
    `<path d="M292 82L322 64Q328 62 330 68Q331 72 327 75L300 92Z" fill="${C.part}"/>`,
    text(12, 152, 'OK signs by binding', { bold: true }),
    ...minis.flatMap(([x, y, name, sign, draw]) => [
      `<rect x="${x + 4}" y="${y}" width="172" height="72" rx="8" stroke-width="1" stroke-opacity=".3"/>`,
      text(x + 14, y + 16, name, { bold: true }),
      text(x + 14, y + 31, sign, { size: 11.5 }),
      ...draw(x, y),
    ]),
  ]);
}

function soleNorms() {
  const rows = [
    ['ISO 5355 · Alpine', 'flat hard sole (A adult, C child)'],
    ['ISO 23223 · GripWalk', 'rocker + rubber, marked GW'],
    ['WTR · Walk To Ride', 'rocker + rubber, stamped WTR'],
    ['ISO 9523 · Touring', 'never in an alpine binding'],
  ];
  const bottoms = [
    y => `M24 ${y + 30}H336V${y + 44}H24Z`,
    y => `M24 ${y + 30}H336V${y + 38}Q328 ${y + 52} 296 ${y + 52}H76Q34 ${y + 52} 24 ${y + 38}Z`,
    y => `M24 ${y + 30}H336V${y + 39}Q330 ${y + 50} 300 ${y + 50}H82Q36 ${y + 50} 24 ${y + 39}Z`,
    y => `M24 ${y + 30}H336V${y + 38}Q330 ${y + 54} 296 ${y + 54}H104Q44 ${y + 54} 24 ${y + 34}Z`,
  ];
  const treads = [null, [52, 84, 290, 3, 14], [50, 90, 294, 2.5, 12], [54, 110, 292, 5, 16]];
  const parts = [];
  rows.forEach(([name, note], i) => {
    const y = 6 + i * 74;
    const danger = i === 3 ? ` fill="${C.hl}"` : '';
    parts.push(`<text x="12" y="${y + 12}" font-size="12" fill="currentColor" stroke="none"><tspan font-weight="700">${name}</tspan><tspan${danger}> — ${note}</tspan></text>`);
    parts.push(`<path d="M40 ${y + 30}Q44 ${y + 20} 62 ${y + 20}H298Q316 ${y + 20} 320 ${y + 30}Z" fill="${C.boot}"/>`);
    parts.push(`<path d="${bottoms[i](y)}" fill="${C.sole}"/>`);
    if (treads[i]) {
      const [dy, from, to, depth, step] = treads[i];
      let d = '';
      for (let x = from; x + 8 <= to; x += step) d += `M${x} ${y + dy}v${depth}h8v${-depth}`;
      parts.push(`<path d="${d}" stroke-width="1.5"/>`);
    }
  });
  return svg(360, 302, 'The four boot sole types, side view: ISO 5355 alpine is flat and hard; GripWalk and WTR are rockered rubber soles; ISO 9523 touring has a deep tread and is never used in an alpine binding', parts);
}

function releaseModes() {
  const R = 250, a = deg(11), cx = 370, cy = 100;
  const top = [cx - R * Math.cos(a), cy - R * Math.sin(a)], bot = [cx - R * Math.cos(a), cy + R * Math.sin(a)];
  return svg(360, 352, 'Release modes: in TWIST the toe piece lets the boot toe go out sideways, in both directions; in FORWARD LEAN the heel piece lets the boot heel go up', [
    text(12, 18, 'TWIST — toe piece', { bold: true }),
    text(12, 34, 'the boot toe goes out sideways, both directions', { size: 11.5 }),
    `<rect x="0" y="56" width="360" height="88" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 56H360M0 144H360"/>`,
    `<path d="M38 80H94Q108 80 108 94V106Q108 120 94 120H38Q24 120 24 106V94Q24 80 38 80Z" fill="${C.part}"/>`,
    `<path d="M360 70H140A30 30 0 0 0 140 130H360Z" fill="${C.boot}"/>`,
    `<path d="M${r1(top[0])} ${r1(top[1])}A${R} ${R} 0 0 0 ${r1(bot[0])} ${r1(bot[1])}" stroke="${C.hl}" stroke-width="2.5"/>`,
    head(top[0], top[1], deg(-79), C.hl, 9), head(bot[0], bot[1], deg(79), C.hl, 9),
    text(12, 194, 'FORWARD LEAN — heel piece', { bold: true }),
    text(12, 210, 'the boot heel goes up', { size: 11.5 }),
    `<rect x="0" y="330" width="360" height="8" fill="${C.ski}" stroke="none"/>`,
    `<path d="M0 330H360M0 338H360"/>`,
    `<rect x="34" y="322" width="64" height="8" fill="${C.part}"/>`,
    `<path d="M38 322V312Q38 300 52 300H78Q90 300 92 306V310H80V322Z" fill="${C.part}"/>`,
    `<g transform="rotate(-10 82 322)"><path d="M90 312C90 302 96 296 108 294L136 284L140 232L196 228L202 268C206 286 226 304 242 312Z" fill="${C.boot}"/><rect x="82" y="312" width="168" height="10" fill="${C.sole}"/></g>`,
    `<rect x="236" y="322" width="100" height="8" fill="${C.part}"/>`,
    `<path d="M254 322V310H240V305Q244 292 262 290H296Q318 290 322 310V322Z" fill="${C.part}"/>`,
    `<path d="M296 294L326 276Q332 274 334 280Q335 284 331 287L304 304Z" fill="${C.part}"/>`,
    arrow(272, 282, 272, 244, { color: C.hl, width: 2.5, size: 9 }),
    text(282, 258, 'heel goes up', { size: 11 }),
  ]);
}

// Data-driven: the rows come from the release chart, so the numbers always match the calculator.
function inspectionRange(code = 'H', title = `Example: Skier Code ${code}`) {
  const i = ROWS.findIndex(r => r.code === code);
  const t = torqueFor(code);
  const looks = [
    { fill: C.refSoft, label: 'reference', strong: true },
    { fill: C.okSoft, label: 'inspection range' },
    { fill: C.useSoft, label: 'in-use range' },
    { fill: 'none', label: 'outside', faded: true },
  ];
  const parts = [
    text(12, 22, title, { bold: true }),
    text(30, 50, 'Code', { anchor: 'middle', size: 11 }),
    text(118, 50, 'Twist Nm', { anchor: 'end', size: 11 }),
    text(206, 50, 'Fwd lean Nm', { anchor: 'end', size: 11 }),
    text(232, 50, 'Range', { size: 11 }),
  ];
  for (let d = -3; d <= 3; d++) {
    const r = ROWS[i + d];
    if (!r) continue;
    const y = 58 + (d + 3) * 28, s = looks[Math.min(Math.abs(d), 3)], o = { faded: s.faded };
    parts.push(`<rect x="8" y="${y + 2}" width="344" height="24" rx="6" fill="${s.fill}" stroke-width="${s.strong ? 2.5 : 1}"${s.faded ? ' stroke-opacity=".25"' : ''}/>`);
    parts.push(text(30, y + 19, r.code, { ...o, anchor: 'middle', bold: true }));
    parts.push(text(118, y + 19, r.twist, { ...o, anchor: 'end' }));
    parts.push(text(206, y + 19, r.fwd, { ...o, anchor: 'end' }));
    parts.push(text(232, y + 19, s.label, { ...o, bold: s.strong }));
  }
  // Code A has only one torque row above it, so its in-use range is not printed on the chart.
  const line = (name, r) => (r.twist && r.fwd ? `${name}: twist ${r.twist[0]}–${r.twist[1]} · lean ${r.fwd[0]}–${r.fwd[1]} Nm` : `${name}: not printed on the chart (p.71)`);
  parts.push(text(12, 274, line('Inspection range', t.inspection)));
  parts.push(text(12, 292, line('In-use range', t.inUse)));
  return svg(360, 302, `Skier Code ${code}: reference torque ${t.twist} Nm twist and ${t.fwd} Nm forward lean; the inspection range is one row up and down, the in-use range two rows`, parts);
}

// The shop's rental form (Cascade Mountain Rental Reissue) as five numbered parts.
function shopForm() {
  const box = (x, y, w, h, fill = C.paper) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}" stroke-width="1.5"/>`;
  const num = (x, y, n) => `<circle cx="${x}" cy="${y}" r="9" fill="${C.hl}" stroke="none"/>${text(x, y + 4, n, { anchor: 'middle', bold: true, size: 11, color: '#ffffff' })}`;
  const line = (x1, y, x2) => `<path d="M${x1} ${y}H${x2}" stroke-width="1" stroke-opacity=".5"/>`;
  const tick = (x, y) => `<rect x="${x}" y="${y}" width="10" height="10" rx="2" stroke-width="1.5" fill="${C.paper}"/>`;
  const parts = [text(8, 16, 'Cascade Mountain Rental Reissue form', { bold: true, size: 13 })];
  parts.push(box(8, 26, 206, 128, C.ski), num(22, 42, '1'), text(36, 46, 'Customer (shaded)', { bold: true }));
  ['Name', 'Address', 'Phone · Email', 'Sex · Age'].forEach((t, k) => { const y = 70 + k * 18; parts.push(text(16, y, t, { size: 10 }), line(90, y + 2, 204)); });
  parts.push(tick(16, 136), text(30, 145, 'First time', { size: 10 }), tick(100, 136), text(114, 145, 'Helmet yes / no', { size: 10 }));
  parts.push(box(220, 26, 132, 128), num(234, 42, '2'), text(248, 46, 'Shop (you)', { bold: true }));
  [['Boot ID#', false], ['DIN', true], ['Ski ID#', false], ['Issued By', false], ['Helmet #', false]].forEach(([t, hot], k) => {
    const y = 66 + k * 18;
    if (hot) parts.push(`<rect x="226" y="${y - 12}" width="120" height="17" rx="4" fill="${C.hlSoft}" stroke="none"/>`);
    parts.push(text(232, y, t, { size: 10, bold: hot }), line(290, y + 2, 344));
  });
  parts.push(box(8, 162, 120, 150), num(22, 178, '3'), text(36, 182, 'Check ONE', { bold: true, size: 11 }));
  [['TYPE I', 'lighter'], ['TYPE II', 'average'], ['TYPE III', 'higher']].forEach(([t, d], k) => {
    const y = 210 + k * 34;
    parts.push(tick(16, y - 9), text(32, y, t, { bold: true, size: 11 }), text(32, y + 13, `${d} settings`, { size: 9, faded: true }));
  });
  parts.push(box(134, 162, 218, 150), num(148, 178, '4'), text(162, 182, 'Circle weight + height', { bold: true, size: 11 }));
  parts.push(text(142, 198, 'DIN by boot group', { size: 9, faded: true }));
  const cols = ['10-12', '13-2', '3-4', '5-6', '7-8', 'RED', 'BLK', 'WHT'];
  const gx = 142, gw = 26, gy = 206;
  parts.push(`<rect x="${gx}" y="${gy + 14 + 2 * 18}" width="${gw * 8}" height="18" fill="${C.refSoft}" stroke="none"/>`);
  parts.push(`<rect x="${gx + 5 * gw}" y="${gy}" width="${gw}" height="${14 + 5 * 18}" fill="${C.okSoft}" stroke="none" opacity=".85"/>`);
  cols.forEach((c, k) => parts.push(text(gx + k * gw + gw / 2, gy + 10, c, { anchor: 'middle', size: 8, bold: true })));
  for (let r = 0; r <= 5; r++) parts.push(line(gx, gy + 14 + r * 18, gx + gw * 8));
  parts.push(`<ellipse cx="${gx + 5.5 * gw}" cy="${gy + 14 + 2.5 * 18}" rx="12" ry="9" stroke="${C.hl}" stroke-width="2"/>`);
  parts.push(box(8, 320, 220, 96), num(22, 336, '5'), text(36, 340, 'Signatures', { bold: true }));
  parts.push(line(16, 370, 220), text(16, 382, 'Skier · date', { size: 9 }), line(16, 400, 220), text(16, 412, 'Parent / adult if under 18 · date', { size: 9 }));
  parts.push(box(234, 320, 118, 96, C.hlSoft), text(242, 340, 'DO NOT adjust', { bold: true, size: 11 }), text(242, 354, 'your bindings.', { bold: true, size: 11 }));
  parts.push(text(242, 374, 'Come back to the', { size: 10 }), text(242, 388, 'rental area for', { size: 10 }), text(242, 402, 'any adjustment.', { size: 10 }));
  return svg(360, 424, 'The rental form in five parts: 1 customer area, shaded; 2 shop area with Boot ID, DIN, Ski ID, Issued By and Helmet number; 3 one skier type; 4 the chart, read in the column of the boot group; 5 signatures, and the warning not to adjust the bindings', parts);
}

export const FIGS = {
  bindingOverview, toePiece, heelPiece, brake, afd,
  bslMeasure, indicatorWindow, forwardPressure,
  soleNorms, releaseModes, inspectionRange, shopForm,
};
