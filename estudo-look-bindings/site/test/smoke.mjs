// End-to-end check of dist/index.html on a phone-sized screen (390×844). Run: node test/smoke.mjs
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EXAMS } from '../src/content/exams.js';
import { GLOSSARY } from '../src/content/glossary.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const url = pathToFileURL(`${root}dist/index.html`).href;
const shots = `${root}dist/shots`;
await mkdir(shots, { recursive: true });

const fails = [];
const check = (name, ok, detail = '') => { if (!ok) fails.push(`${name}${detail ? `: ${detail}` : ''}`); };

const browser = await chromium.launch();
const errors = [];
async function phone(colorScheme) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${colorScheme} pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${colorScheme} console: ${m.text()}`); });
  return page;
}
const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForTimeout(120); };
const width = page => page.evaluate(() => document.documentElement.scrollWidth);

const page = await phone('light');
await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();

// 1. home
check('home title', (await page.textContent('h1')) === 'Rental Attendant');
check('home picture', await page.isVisible('.hero-fig svg'));
check('tab bar', (await page.$$('.tabs a[data-tab]')).length === 5);
await page.screenshot({ path: `${shots}/home-light.png` });

// 2. lesson from the Learn list, and a term shows its Portuguese
await page.click('.tabs a[data-tab="learn"]');
await page.click('a.lrow[href="#learn-anatomy"]');
await page.waitForTimeout(120);
check('lesson opens', (await page.textContent('h1')) === 'Know the parts of a binding');
const term = await page.$('.inshort .term');
const termIdx = Number(await term.getAttribute('data-term'));
await term.click();
check('term sheet opens', await page.isVisible('#sheet'));
check('term sheet shows Portuguese', (await page.textContent('#sheet-pt')) === GLOSSARY[termIdx].pt, await page.textContent('#sheet-pt'));
await page.screenshot({ path: `${shots}/lesson-term.png` });
await page.keyboard.press('Escape');
check('term sheet closes', !(await page.isVisible('#sheet')));

// 3. PT toggle on a paragraph
const para = await page.$('.lesson .para');
check('Portuguese hidden before toggle', !(await (await para.$('.pt')).isVisible()));
await (await para.$('.pt-btn')).click();
check('PT toggle shows the translation', await (await para.$('.pt')).isVisible());
check('PT toggle state', (await (await para.$('.pt-btn')).getAttribute('aria-expanded')) === 'true');

// quick check: a right answer is kept
const q0 = await page.$('.checks .q');
await (await q0.$('.opt[data-check="0"]')).click();
check('quick check verdict', await (await q0.$('.verdict.ok')).isVisible());

// 4. calculator: the p.70 example (100 lb, 4'8", age 30, type I, sole 280 mm) gives code H, indicator 3, 31 Nm
await go(page, '#calc');
await page.click('[data-calc-act="clear"]');
await page.click('[data-calc-act="example"]');
const windows = await page.$$eval('.window b', els => els.map(e => e.textContent));
check('calculator code H', windows[0] === 'H', windows.join(','));
check('calculator indicator 3', windows[1] === '3', windows.join(','));
check('calculator torque 31 Nm', (await page.textContent('.tq tbody tr td')) === '31');
const hit = await page.$$eval('.chart .hit', els => els.map(e => [e.closest('tr').querySelector('.code').textContent, e.textContent]));
check('chart lights the H row at value 3', hit.length === 1 && hit[0][0] === 'H' && hit[0][1] === '3', JSON.stringify(hit));
check('chart lights column 4', (await page.$$eval('.chart thead .col-on', els => els.map(e => e.textContent))).join() === '271–290');
// height: only the boxes of the chosen unit show, wide enough to read the number
check('ft/in chosen: the cm box is hidden', (await page.isVisible('#ft')) && !(await page.isVisible('#cm')));
const ftWidth = await page.$eval('#ft', e => e.clientWidth);
check('the feet box is wide enough to read', ftWidth >= 56, `${ftWidth}px`);
await page.click('label:has(input[name="hu"][value="cm"])');
check('cm chosen: the ft/in boxes are hidden', (await page.isVisible('#cm')) && !(await page.isVisible('#ft')));
check('4\'8" turns into 142 cm', (await page.inputValue('#cm')) === '142', await page.inputValue('#cm'));
await page.click('label:has(input[name="hu"][value="ft"])');
check('back to ft/in gives 4\'8" again', `${await page.inputValue('#ft')}'${await page.inputValue('#inch')}"` === '4\'8"');
await page.fill('#w', '45');
await page.fill('#ft', '');
await page.fill('#inch', '');
await page.click('label:has(input[name="pref"][value="III"])');
await page.fill('#age', '30');
await page.fill('#bsl', '260');
await page.waitForTimeout(80);
check('light skier moves one row only (45 lb, type III → D)', (await page.$$eval('.window b', els => els[0].textContent)) === 'D');
await page.click('[data-calc-act="example"]');
await page.screenshot({ path: `${shots}/calc.png`, fullPage: true });

// 5. Rental mock exam: one critical miss fails, all right passes
const rental = EXAMS.find(e => e.id === 'rental');
async function takeExam(wrongN) {
  for (const q of rental.questions) {
    const pick = q.n === wrongN ? (q.answer + 1) % q.options.length : q.answer;
    await page.click(`.opt[data-pick="${pick}"]`);
    await page.click(q.n === rental.questions.length ? '[data-ex="finish"]' : '[data-ex="next"]');
  }
}
await go(page, '#practice-rental');
await page.click('[data-ex="start"]');
await takeExam(8);
check('19 of 20 with question 8 wrong', (await page.textContent('.score .big')).replace(/\s/g, '') === '19/20');
check('a missed must-be-right question fails', (await page.textContent('.score .vd')).includes('Not passed'));
check('the wrong answer shows the manual page', await page.isVisible('.review .r-no .pg'));
await page.screenshot({ path: `${shots}/exam-fail.png` });
await page.click('[data-ex="restart"]');
await takeExam(0);
check('all right passes', (await page.textContent('.score .vd')).includes('Passed'));

// drills, flashcards and glossary search
await go(page, '#practice-drills');
await page.click('.opt[data-drill="0"]');
check('drill shows the five steps', (await page.$$('#dres .steps li')).length === 5);
await go(page, '#practice-cards');
await page.click('[data-card="show"]');
check('flashcard shows Portuguese', await page.isVisible('.flash .f-pt'));
await page.click('[data-card="1"]');
await go(page, '#glossary');
await page.fill('#gq', 'freio');
const found = await page.$$eval('.gl > li:not([hidden]) .gh b', els => els.map(e => e.textContent));
check('glossary finds brake from Portuguese', found.includes('brake'), found.join(','));

// progress is kept after a reload
await page.reload();
await go(page, '#home');
const lessonsDone = await page.textContent('.stats .stat b');
check('progress survives a reload', (await page.textContent('.stats a[href="#practice-rental"] b')).replace(/\s/g, '') === '20/20', lessonsDone);

// no sideways scroll on any view
for (const h of ['#home', '#learn', '#learn-anatomy', '#learn-release-chart', '#learn-quick-reference', '#calc', '#practice', '#practice-drills', '#practice-rental', '#practice-retail', '#practice-cards', '#glossary']) {
  await go(page, h);
  const w = await width(page);
  check(`no sideways scroll on ${h}`, w <= 390, `${w}px`);
}

// dark theme: the same views read on a dark ground
const dark = await phone('dark');
await dark.goto(url);
await dark.screenshot({ path: `${shots}/home-dark.png` });
await go(dark, '#learn-release-chart');
await dark.screenshot({ path: `${shots}/lesson-dark.png` });
const bg = await dark.evaluate(() => getComputedStyle(document.body).backgroundColor);
check('dark theme ground', bg === 'rgb(10, 20, 32)', bg);

check('zero console errors', errors.length === 0, errors.join(' | '));
await browser.close();

if (fails.length) {
  console.log(`FAILED (${fails.length}):\n- ${fails.join('\n- ')}`);
  process.exit(1);
}
console.log('ALL OK');
