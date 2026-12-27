// Drives the built app like a learner would. Usage: npm run build && npm run e2e
// ASPEN_BOOKS=<folder with essential.pdf and azar.pdf> also checks the book step with the real files.
// AXE_DIR=<folder with axe.min.js> also runs the accessibility checker on every screen.
// DELAY=<milliseconds> makes every file of data arrive late, as on a slow connection.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const { AsyncLocalStorage } = require('node:async_hooks');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const PORT = 4300 + (process.pid % 500), URL = `http://127.0.0.1:${PORT}/`;
const PDFJS = process.env.PDFJS_DIR;
/** The pages of the case that is running, to tell what was on them when it fails. */
const opened = new AsyncLocalStorage();

/**
 * What claude.ai gives a page, reduced to what the app uses. `docs` survives between contexts to play a second device; `slow` is how long the database takes.
 * `reply.wait` holds each answer until __let() is called; `reply.deaf` ignores a cancelled request, as a late answer would.
 * `voice` turns Claude's voice on: `said` is what it read, `refuse` the code of its next refusals. `voice.ear` gives it a microphone too, `window.__ear`:
 * `hear(now, last)` puts words on the page, and `last` is what they become when it closes. The voice is refused while it is not closed.
 */
const FAKE = ({ docs, reply, voice, slow = 0 }) => {
  window.__reply = reply;
  window.__voice = voice;
  window.__held = [];
  window.__let = () => window.__held.splice(0).forEach(go => go());
  window.__spoken = [];
  SpeechSynthesis.prototype.speak = u => { window.__spoken.push(u.text); setTimeout(() => u.onend?.(), 5); };
  const snap = (id, d) => ({ id, exists: !!d, data: () => d });
  const reach = () => { if (!navigator.onLine) throw Object.assign(new Error('no network'), { code: 'unavailable' }); };
  window.__docs = docs;
  const event = () => { const all = new Set(); return Object.assign(fn => { all.add(fn); return () => all.delete(fn); }, { tell: e => [...all].forEach(fn => fn(e)) }); };
  const ear = window.__ear = {
    state: 'idle', last: '', onPartial: event(), onFinal: event(), onState: event(),
    be(state, reason) { this.state = state; this.onState.tell({ state, ...(reason && { reason }) }); },
    hear(now, last = now) { this.last = last; this.onPartial.tell({ text: now }); },
    async start() { await this.closing; this.be('starting'); await new Promise(ok => setTimeout(ok, 5)); this.be('listening'); },
    async stop() { if (this.state !== 'idle') await (this.closing ??= (async () => { this.be('finishing'); await new Promise(ok => setTimeout(ok, 60)); if (this.last) this.onFinal.tell({ text: this.last }); this.last = ''; this.closing = null; this.be('idle', 'stopped'); })()); },
  };
  const kinds = {
    dictation: voice?.ear && ear,
    user: { id: async () => 'u1' },
    db: {
      collection: () => ({ get: async () => (reach(), await new Promise(ok => setTimeout(ok, slow)), { metadata: { fromCache: false }, docs: Object.entries(window.__docs).map(([id, d]) => snap(id, d)) }) }),
      doc: p => { const id = p.split('/').pop(); return { get: async () => snap(id, window.__docs[id]), set: async d => { reach(); window.__docs[id] = d; } }; },
    },
    sample: Object.assign(async (input, opts) => {
      window.__asked = [...(window.__asked ?? []), input];
      window.__images = opts?.images?.map(b => b.size) ?? [];
      if (reply.wait) await new Promise((ok, no) => { window.__held.push(ok); if (!reply.deaf) opts?.signal?.addEventListener('abort', () => no(Object.assign(new Error('cancelled'), { code: 'cancelled' }))); });
      if (reply.fail) throw Object.assign(new Error(reply.fail), { code: reply.fail });
      const text = typeof input === 'string' ? input : input.map(m => m.content).join('\n');
      return { text: /role play/i.test(text) && !/JSON/.test(text) ? 'No kidding! Is this your first winter?' : reply.text, truncated: false };
    }, { limits: async () => ({ maxPromptBytes: 262144, ...(reply.images && { images: { maxCount: reply.images } }) }) }),
    tts: voice && {
      speak: async lines => { if (ear.state !== 'idle') throw Object.assign(new Error('the microphone is on'), { code: 'busy' }); if (voice.refuse) throw Object.assign(new Error(voice.refuse), { code: voice.refuse }); voice.said.push(...lines.map(l => l.text)); return { playedMs: 1 }; },
      stop: async () => {}, onLine: () => () => {}, onSound: () => () => {},
    },
  };
  window.claude = { use: async name => kinds[name] ?? null };
};

/** An asterisk on the screen is a mark that some page forgot to draw. Every page of every case is watched, and one is an error of the run. */
const STRAY = () => {
  const said = new Set();
  const see = (text, where) => { if (/\*/.test(text ?? '') && !said.has(text)) { said.add(text); console.error(`an asterisk in ${where}: ${text.slice(0, 140)}`); } };
  const look = node => {
    if (node.nodeType === 3 && !node.parentElement?.closest('textarea, script, style')) see(node.data, node.parentElement?.className || node.parentElement?.tagName);
    if (node.nodeType !== 1) return;
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) see(node.getAttribute(a), a);
    node.childNodes.forEach(look);
  };
  new MutationObserver(all => { for (const m of all) (m.type === 'childList' ? [...m.addedNodes] : [m.target]).forEach(look); })
    .observe(document, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title', 'placeholder', 'alt'] });
};

/** Every kind of page of the guide. */
const GUIDE = ['guia', 'guia/auxiliares', 'guia/auxiliares/do', 'guia/auxiliares/to', 'guia/gramatica', 'guia/gramatica/g001', 'guia/tempos', 'guia/verbos', 'guia/sons', 'guia/lugares', 'guia/listas', 'guia/listas/plurais', 'guia/sondagem', 'guia/sondagem/presente', 'guia/conversas/g001', 'guia/livre', 'guia/palavras', 'guia/livros'];

async function run() {
  const server = spawn(process.execPath, [path.join(__dirname, '../tools/serve.mjs'), String(PORT)], { stdio: 'ignore' });
  const browser = await chromium.launch();
  const log = [];
  const screen = async ({ width = 1280, height = 900, dark = false, claude, storage, touch = false, from = browser } = {}) => {
    const context = await from.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce', hasTouch: touch });
    if (PDFJS) await context.route('https://cdnjs.cloudflare.com/**', r => r.fulfill({ path: path.join(PDFJS, r.request().url().split('/').pop()), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    if (process.env.DELAY) await context.route('**/data/**', async r => { await new Promise(ok => setTimeout(ok, +process.env.DELAY)); await r.fallback().catch(() => {}); });
    await context.addInitScript(STRAY);
    if (claude) await context.addInitScript(FAKE, { docs: {}, reply: {}, ...claude });
    if (storage) await context.addInitScript(s => { for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, storage);
    const page = await context.newPage();
    opened.getStore()?.push(page);
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => log.push(`${e.message} ${(e.stack ?? '').split('\n')[1] ?? ''}`));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_FAILED/.test(m.text() + m.location().url)) log.push(`console: ${m.text()} ${m.location().url}`); });
    page.go = async hash => { await page.goto(`${URL}#${hash}`); await page.waitForSelector(hash === 'aula' ? '.stage .act' : 'main h1'); };
    page.stored = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    return page;
  };

  const A4 = [595.28, 841.89], LETTER = [612, 792], PAPER = { 299: [516, 728.16], 319: A4, 387: A4, 567: [548.9, 710.9] };
  /**
   * A PDF with that many pages, on the paper of the book that has them: that is how the app knows which book it is.
   * `scan(page)` puts on each page pictures that get darker from their top to their foot, and says where: [left, top, width, height] in points.
   */
  const pdfOf = async (pages, { paper = PAPER[pages] ?? LETTER, scan } = {}) => {
    const context = await browser.newContext(), page = await context.newPage(), [w, h] = paper;
    const ladder = scan && await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 20, height: 500 }), g = c.getContext('2d'); for (let y = 0; y < 500; y++) { g.fillStyle = `rgb(${[0, 0, 0].fill(250 - y / 2)})`; g.fillRect(0, y, 20, 1); } return c.toDataURL(); });
    const inside = n => (scan ? scan(n).map(([x, y, sw, sh]) => `<img src="${ladder}" style="left:${x}pt;top:${y}pt;width:${sw}pt;height:${sh}pt">`).join('') : 'x');
    await page.setContent(`<style>@page { size: ${w}pt ${h}pt; margin: 0 } body { margin: 0 } p { margin: 0; position: relative; overflow: hidden; height: ${h - 1}pt; break-after: page } p:last-child { break-after: auto } img { position: absolute }</style>${Array.from({ length: pages }, (_, i) => `<p>${inside(i + 1)}</p>`).join('')}`);
    const buffer = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    await context.close();
    return { name: 'book.pdf', mimeType: 'application/pdf', buffer };
  };

  /** The activity on screen, with its answer, built by the app's own code. */
  const current = page => page.evaluate(async () => {
    const [{ buildStep, optionsOf }, { solutionOf }, { STEPS }, data] = await Promise.all(['core/steps', 'core/attempt', 'core/plan', 'data'].map(m => import(`/js/${m}.js`)));
    const index = await data.loadIndex(), title = document.querySelector('.lesson-head h1').textContent, id = index.units.find(u => u.title === title).id;
    const step = STEPS.find(s => s.en === document.querySelector('.rail [aria-current]').textContent.split(',')[0]).key;
    const [, i, n] = /, (\d+) de (\d+)$/.exec(document.querySelector('.act-head .origin')?.textContent ?? '') ?? [];
    if (!i) return { end: true, step, id };
    const unit = await data.loadUnit(id);
    const env = { sounds: await data.loadSounds(), books: await data.loadBooks(), units: {}, review: [], errors: [], mine: {} };
    const a = step === 'review' ? null : buildStep(unit, step, env)[i - 1];
    return { step, id, i: +i, n: +n, kind: a?.kind, answerLang: a?.answerLang, q: a?.q, options: a?.q?.options && optionsOf(a), answer: a?.q && solutionOf(a.q), label: document.querySelector('.act-head h2').textContent };
  });
  const press = (page, name) => page.locator('.stage').getByRole('button', { name, exact: true }).first().click();

  async function answer(page, a) {
    const stage = page.locator('.stage');
    if (a.kind === 'question') {
      if (a.q.k === 'gap') { const blanks = a.q.stem.filter(Array.isArray); for (const [k, b] of blanks.entries()) await stage.locator('.gap').nth(k).fill(b[0]); }
      if (a.q.k === 'full') await stage.locator('textarea').first().fill(a.q.answers[0]);
      if (a.q.k === 'order') for (const w of a.answer.replace(/[.!?]$/, '').split(' ')) await stage.locator('.pieces:not(.answer) .piece', { hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
      if (a.q.k === 'pick') await stage.locator('.option').nth(a.options.indexOf(a.q.options[0])).click();
      else await press(page, a.step === 'final' ? 'Responder' : 'Conferir');
    } else if (a.kind === 'pair') await stage.locator('.option').first().click();
    else if (a.kind === 'open') {
      await stage.locator('textarea').first().fill("It's cold here, but I'm happy. My boss isn't angry, and she's 30.");
      await press(page, a.step === 'final' ? 'Entregar' : /português|suas palavras$/.test(a.label) && a.answerLang === 'pt' ? 'Comparar' : 'Corrigir');
      await page.locator('.stage').getByRole('button', { name: /Está como eu queria|Diz a mesma coisa|mesma razão/ }).click();
    } else if (a.kind === 'role') {
      await press(page, 'Começar a cena');
      for (let t = 0; t < 8 && await stage.locator('textarea').count(); t++) { await stage.locator('textarea').first().fill("I'm new here. Maya isn't here right now."); await press(page, 'Responder'); await page.waitForTimeout(30); }
      await press(page, 'Encerrar e corrigir');
      await press(page, 'Está como eu queria');
    } else if (a.kind === 'book') {
      const paper = stage.getByRole('button', { name: 'Estou com o livro em papel' });
      if (await paper.count()) await paper.click();
      if (!await stage.locator('textarea').count()) return;
      await stage.locator('textarea').first().fill("she's");
      await press(page, 'Conferir');
      await page.waitForTimeout(30);
      const marks = stage.getByRole('button', { name: 'Certo', exact: true });
      if (await marks.count()) { for (let k = await marks.count() - 1; k >= 0; k--) await marks.nth(k).click(); await press(page, 'Concluir a conferência'); assert.equal(await page.locator('.stage').getByRole('button', { name: 'Concluir a conferência' }).count(), 0, 'once is enough'); }
    } else if (['say', 'shadow', 'readaloud'].includes(a.kind)) await stage.getByRole('button', { name: /Saiu como eu queria|Sim, junto com o modelo|Li sem travar/ }).click();
  }
  const forward = page => page.locator('.stage .foot .btn.main:visible').click();
  /** Leaves one activity after another without answering, until `there` finds something. */
  const skipTo = async (page, there) => { for (let k = 0; k < 60 && !await page.evaluate(there); k++) await page.evaluate(() => { [...document.querySelectorAll('.stage .foot button')].find(b => b.offsetParent).click(); return new Promise(ok => setTimeout(ok, 20)); }); };
  /** Units open with the reasons. This goes past them, to the first question. */
  const pastRoot = async page => { if ((await current(page)).kind === 'root') { await forward(page); await page.waitForSelector('.stage .option, .stage .gap, .stage textarea'); } };

  /** Answers everything in the unit on screen, up to its report. Returns the kinds of activity met on the way. */
  async function finishUnit(page) {
    const kinds = new Set();
    for (let guard = 0; guard < 160; guard++) {
      const a = await current(page);
      if (a.end) {
        if (a.step === 'final') return kinds;
        await page.locator('.stage .btn.main').click();
        await page.waitForSelector('.act-head .origin');
        continue;
      }
      kinds.add(a.kind ?? a.step);
      if (a.step === 'review') { await press(page, 'Pular por enquanto'); await page.waitForTimeout(20); continue; }
      await answer(page, a);
      await forward(page);
      await page.waitForTimeout(20);
    }
    throw new Error('the unit never ended');
  }

  /** Opens the list of its stretch on the map, then the unit. */
  async function onMap(page, unit) {
    await page.go('mapa');
    const [seg, title] = await page.evaluate(id => import('/js/data.js').then(d => d.loadIndex()).then(x => [x.byId[id].segment, x.byId[id].title]), unit);
    await page.locator(`.run-tabs button[data-run="${seg.split('-')[0]}"]`).click();
    await page.locator(`#seg-${seg} > summary`).click();
    await page.locator(`#seg-${seg} .units a`, { hasText: title }).first().click();
    await page.waitForSelector('.dialog');
  }
  async function openUnit(page, unit) {
    await onMap(page, unit);
    await page.locator('.dialog').getByRole('button', { name: /Estudar esta unidade|Continuar daqui/ }).click();
    await page.waitForSelector('.stage .act');
  }

  /** Progress made before, as this browser keeps it, or on some other device, as the database holds it. */
  const parts = async state => {
    const [{ split }, { newState }] = await Promise.all(['store', 'progress'].map(m => import(`../app/js/core/${m}.js`)));
    return Object.entries(split({ ...newState(), saved: 1, ...state })).map(([k, v]) => [k, JSON.stringify(v)]);
  };
  const here = async state => { const all = await parts(state); return { 'teresa:parts': JSON.stringify(all.map(([k]) => k)), ...Object.fromEntries(all.map(([k, v]) => [`teresa:${k}`, v])) }; };
  const elsewhere = async state => Object.fromEntries((await parts(state)).map(([k, json]) => [k, { json }]));
  const unitNow = async page => (await current(page)).id;
  const toStep = async (page, name) => { await page.locator('.rail button', { hasText: name }).click(); await page.waitForFunction(n => document.querySelector('.rail [aria-current]').textContent.startsWith(n), name); };
  const saved = async page => { const all = await page.stored(); return Object.fromEntries(JSON.parse(all['teresa:parts'] ?? '[]').map(k => [k, JSON.parse(all[`teresa:${k}`])])); };
  const FIXED = JSON.stringify({ praise: '', corrected: "I'm 22.", natural: '', fixes: [{ mine: 'I have 22 years.', fix: "I'm 22.", why: 'Idade usa be.', tag: 'idade', kind: 'error' }], retry: '' });

  const cases = {
    async 'first visit: a wrong answer gets a hint, a second try, and reload comes back to the same place'() {
      const page = await screen();
      await page.go('mapa');
      await page.getByRole('button', { name: 'Começar a primeira aula' }).click();
      await page.waitForSelector('.stage .root');
      assert.match(await page.locator('.stage').innerText(), /Uso quando o sujeito é I/, 'the lesson opens with the reasons');
      await pastRoot(page);
      const a = await current(page);
      assert.equal(a.step, 'grammar');
      await page.locator('.option').nth(a.options.findIndex(o => o !== a.q.options[0])).click();
      assert.match(await page.locator('.fb').innerText(), /Ainda não/);
      assert.ok(await page.locator('.idea details').evaluate(d => d.open), 'the Portuguese note opens after a mistake');
      await page.locator('.option:not([disabled])').nth(0).click();
      if (await page.locator('.option:not([disabled])').count()) await page.locator('.option:not([disabled])').nth(0).click();
      await forward(page);
      const second = await current(page);
      assert.equal(second.i, 3);
      await page.locator('.gap').first().fill('He');
      await press(page, 'Conferir');
      await press(page, 'Pista');
      await page.reload();
      await page.waitForSelector('.stage .act');
      assert.equal((await current(page)).i, 3);
    },
    async 'a whole unit, thirteen steps, ends in a report and only opens the next one when authorized'() {
      const page = await screen();
      await page.go('aula');
      const kinds = await finishUnit(page);
      assert.deepEqual([...kinds].sort(), ['book', 'info', 'open', 'pair', 'question', 'readaloud', 'review', 'role', 'root', 'say', 'shadow', 'transcript']);
      const report = await page.locator('.stage').innerText();
      assert.match(report, /Domino/);
      assert.match(report, /O teste, item por item/);
      assert.ok(!/Para rever/.test(report), 'every test answer was right');
      await press(page, 'Autorizar a próxima unidade');
      await page.waitForFunction(() => document.querySelector('.lesson-head h1').textContent !== 'am, is, are');
      const state = JSON.parse((await page.stored())[Object.keys(await page.stored()).find(k => /teresa/.test(k) && !/profile/.test(k))]);
      assert.ok(JSON.stringify(state).includes('g001'));
      await page.go('progresso');
      assert.match(await page.locator('main').innerText(), /1 de \d+ unidades/);
      assert.equal(await page.getByRole('columnheader', { name: 'Últimas respostas' }).count(), 2, 'only the last twenty of each step are kept, and the count says so');
    },
    async 'the last unit has no book and no next one: it says so, and it can still be closed'() {
      const page = await screen();
      await openUnit(page, 'd032');
      await page.locator('.rail button', { hasText: 'PDF Exercises' }).click();
      await page.waitForFunction(() => /Unidade sem livro/.test(document.querySelector('.act-head h2')?.textContent ?? ''));
      await toStep(page, 'Grammar');
      await page.waitForSelector('.stage .act-head .origin');
      await finishUnit(page);
      assert.match(await page.locator('.stage').innerText(), /última unidade da montanha/);
      await press(page, 'Encerrar a unidade');
      assert.match(await page.locator('.stage').innerText(), /Você encerrou a última unidade da montanha/);
      await page.go('progresso');
      assert.match(await page.locator('main').innerText(), /1 de 32 unidades/);
    },
    async 'commands: detours keep the resume point and the register carries it to another browser'() {
      const page = await screen();
      await page.go('aula');
      await forward(page);
      const type = async t => { await page.locator('.cmd textarea').fill(t); await page.locator('.cmd textarea').press('Enter'); await page.waitForTimeout(150); };
      await type('listening');
      assert.equal((await current(page)).step, 'listening');
      assert.ok(await page.locator('.detour').isVisible());
      await type('teste');
      assert.equal((await current(page)).step, 'final');
      await type('CONTINUAR');
      const back = await current(page);
      assert.deepEqual([back.step, back.i], ['grammar', 2]);
      await type('aprofundar');
      assert.match(await page.locator('.detour').innerText(), /Aprofundar/);
      await type('finalizar');
      const register = await page.locator('.dialog textarea').inputValue();
      assert.match(register, /REGISTRO DA ASPEN/);
      await page.keyboard.press('Escape');
      await type('progresso');
      await page.waitForSelector('text=As quatro pistas');
      const other = await screen();
      await other.go('mapa');
      await other.getByRole('button', { name: 'Cole seu último registro' }).click();
      await other.locator('.dialog textarea').fill('hello');
      await other.getByRole('button', { name: 'Retomar daqui' }).click();
      assert.match(await other.locator('.dialog [role=alert]').innerText(), /não parece um registro/);
      await other.locator('.dialog textarea').fill(register);
      await other.getByRole('button', { name: 'Retomar daqui' }).click();
      await other.go('aula');
      assert.equal((await current(other)).step, 'grammar');
    },
    async 'with Claude: the text is corrected, the mistake goes to the notebook, and a side question keeps the place'() {
      const text = JSON.stringify({ praise: 'Clear and friendly.', corrected: "I'm 22. My boss is nice.", natural: "I'm 22, and my boss is great.", fixes: [{ mine: 'I have 22 years.', fix: "I'm 22.", why: 'Idade usa be.', tag: 'idade', kind: 'error' }], retry: 'Tell me how old your best friend is.' });
      const page = await screen({ claude: { reply: { text } } });
      await page.go('aula');
      await page.locator('.rail button', { hasText: 'Writing' }).click();
      await page.waitForSelector('.stage textarea');
      await page.locator('.stage textarea').first().fill('I have 22 years. My boss is nice.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=Idade usa be.');
      const asked = JSON.stringify(await page.evaluate(() => window.__asked));
      assert.match(asked, /I have 22 years/);
      await page.locator('.cmd textarea').fill('Why not have?');
      await page.locator('.cmd textarea').press('Enter');
      await page.waitForSelector('.side .bubble');
      assert.equal((await current(page)).step, 'writing');
      await page.go('caderno');
      assert.match(await page.locator('main').innerText(), /I have 22 years/);
    },
    async 'when Claude refuses, nothing written is lost and the manual check takes over'() {
      const page = await screen({ claude: { reply: { fail: 'rate_limited' } } });
      await page.go('aula');
      await page.locator('.rail button', { hasText: 'Writing' }).click();
      await page.waitForSelector('.stage textarea');
      await page.locator('.stage textarea').first().fill('My first day was long.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=/limite de uso/');
      await press(page, 'Conferir eu mesmo');
      await press(page, 'Está como eu queria');
      await page.waitForTimeout(700);
      await page.reload();
      await page.waitForSelector('.stage .act');
      await page.go('caderno');
      assert.match(await page.locator('main').innerText(), /My first day was long/);
    },
    async 'an answer that comes late neither takes the screen nor counts for something else'() {
      const page = await screen({ claude: { reply: { wait: true, deaf: true, text: FIXED } } });
      await page.go('aula');
      await toStep(page, 'Writing');
      await page.locator('.stage textarea').first().fill('I have 22 years.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=A Aspen está lendo o seu texto');
      await toStep(page, 'Grammar');
      await page.evaluate(() => window.__let());
      await page.waitForTimeout(150);
      assert.equal(await page.locator('.stage .btn.main', { hasText: 'Continuar' }).isVisible(), false, 'the question on screen is still open');
      let state = await saved(page);
      assert.equal(state.g001?.steps.grammar?.ev ?? '', '');
      await page.locator('.cmd textarea').fill('aprofundar');
      await page.locator('.cmd textarea').press('Enter');
      await page.waitForSelector('text=A Aspen está escrevendo exercícios novos');
      await toStep(page, 'Listening');
      await page.evaluate(() => { window.__reply.text = JSON.stringify({ items: [{ instr: 'Corrija', stem: 'He are cold.', answers: ["He's cold."], hint: '', why: '' }] }); window.__let(); });
      await page.waitForTimeout(150);
      assert.deepEqual([(await current(page)).step, await page.locator('.detour').count()], ['listening', 0]);
      assert.equal((await saved(page)).main.pos.step, 'listening');
      await toStep(page, 'Speaking');
      await press(page, 'Começar a cena');
      await toStep(page, 'Reading');
      await page.evaluate(() => window.__let());
      await page.waitForTimeout(150);
      assert.deepEqual(await page.evaluate(() => window.__spoken), [], 'nobody speaks after the scene is gone');
    },
    async 'looking at another page and coming back finds the activity as it was, with the answer that arrived meanwhile'() {
      const page = await screen({ claude: { reply: { wait: true, text: FIXED } } });
      await page.go('aula');
      await toStep(page, 'Writing');
      await page.locator('.stage textarea').first().fill('I have 22 years.');
      await press(page, 'Corrigir');
      await page.go('caderno');
      const title = await page.title();
      await page.evaluate(() => { scrollTo({ top: 200 }); window.__let(); });
      await page.waitForTimeout(150);
      assert.equal(await page.title(), title);
      await page.go('aula');
      assert.match(await page.locator('.stage').innerText(), /Idade usa be/);
      assert.equal(await page.locator('.stage textarea').first().inputValue(), 'I have 22 years.');
      assert.ok(await page.locator('.stage .btn.main', { hasText: 'Continuar' }).isVisible());
    },
    async 'one request at a time: the shortcut does not send twice, and a second question waits in its field'() {
      const page = await screen({ claude: { reply: { wait: true, text: FIXED } } });
      await page.go('aula');
      await toStep(page, 'Writing');
      await page.locator('.stage textarea').first().fill('I have 22 years.');
      await page.locator('.stage textarea').first().press('Control+Enter');
      await page.locator('.stage textarea').first().press('Control+Enter');
      assert.equal(await page.evaluate(() => window.__asked.length), 1);
      await page.evaluate(() => window.__let());
      await page.waitForSelector('text=Idade usa be.');
      await page.evaluate(() => { window.__reply.text = 'Because age uses be.'; });
      await page.locator('.cmd textarea').fill('Why not have?');
      await page.locator('.cmd textarea').press('Enter');
      await page.locator('.side textarea').fill('And hunger?');
      await page.locator('.side textarea').press('Enter');
      assert.equal(await page.evaluate(() => window.__asked.length), 2);
      assert.equal(await page.locator('.side textarea').inputValue(), 'And hunger?');
      await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
      await page.locator('.cmd textarea').fill('And thirst?');
      await page.locator('.cmd textarea').press('Enter');
      assert.equal(await page.locator('.side textarea').inputValue(), 'And thirst?', 'the question waits its turn');
      await page.evaluate(() => window.__let());
      await page.waitForSelector('.side .bubble:not(.me) >> text=Because age uses be.');
      assert.equal(await page.locator('.side .bubble').count(), 2);
    },
    async 'a double click on Continuar goes one activity ahead, not two'() {
      const page = await screen();
      await page.go('aula');
      await answer(page, await current(page));
      await page.locator('.stage .foot .btn.main:visible').dblclick();
      await page.waitForTimeout(100);
      assert.equal((await current(page)).i, 2);
      assert.equal((await saved(page)).g001.pend, undefined, 'nothing was skipped');
      await toStep(page, 'Shadowing');
      await page.getByRole('button', { name: 'Pular por enquanto' }).dblclick();
      await page.waitForTimeout(100);
      assert.equal((await saved(page)).g001.pend.length, 1, 'only one was skipped');
      const other = await screen();
      await other.go('aula');
      const second = detail => other.evaluate(async n => {
        const rail = name => [...document.querySelectorAll('.rail button')].find(b => b.textContent.startsWith(name)).click();
        rail('Writing');
        await new Promise(ok => setTimeout(ok, 60));
        rail('Vocabulary');
        await new Promise(ok => setTimeout(ok, 60));
        document.querySelector('.stage .option').firstChild.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: n }));
        return document.querySelectorAll('.stage .fb').length;
      }, detail);
      assert.equal(await second(2), 0, 'the second click does not answer the question that has just arrived');
      assert.equal(await second(1), 1);
    },
    async 'pending items: doing one takes it off the list, an unreadable one of the book included'() {
      const page = await screen();
      await page.go('aula');
      await toStep(page, 'Listening');
      const a = await current(page);
      await press(page, 'Pular por enquanto');
      await page.go('progresso');
      await page.getByRole('button', { name: 'Fazer agora' }).click();
      await page.waitForSelector('.detour');
      assert.deepEqual([(await current(page)).step, (await current(page)).i], ['listening', a.i]);
      await answer(page, a);
      await page.go('progresso');
      assert.match(await page.locator('main').innerText(), /Nada pulado nem ilegível/);

      await page.go('aula');
      await toStep(page, 'PDF Exercises');
      const id = await page.evaluate(() => Promise.all(['core/steps', 'data'].map(m => import(`/js/${m}.js`))).then(async ([{ buildStep }, d]) => buildStep(await d.loadUnit('g001'), 'book', { books: await d.loadBooks(), sounds: {}, units: {}, review: [], errors: [], mine: {} })[0].id));
      const other = await screen({ storage: await here({ pos: { unit: 'g002', step: 'grammar', i: 0 }, pend: [{ unit: 'g001', step: 'book', id: `${id}:Item 3 ilegível`, why: 'Item 3 ilegível', at: 0 }] }) });
      await other.go('progresso');
      await other.getByRole('button', { name: 'Fazer agora' }).click();
      await other.waitForSelector('.detour');
      assert.deepEqual([await unitNow(other), (await current(other)).i], ['g001', 1]);
      await answer(other, { kind: 'book' });
      while (await other.getByText('Respostas guardadas').count()) { await forward(other); await answer(other, { kind: 'book' }); }
      await other.go('progresso');
      assert.match(await other.locator('main').innerText(), /Nada pulado nem ilegível/);
    },
    async 'mistakes can be reviewed straight from the progress page, right after opening the app there'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g002', step: 'grammar', i: 0 }, errors: [{ unit: 'g001', mine: 'I have 22 years.', fix: "I'm 22.", why: 'Idade usa be.', tag: 'idade', n: 1, fixed: 0, open: true, at: 1 }] }) });
      await page.go('progresso');
      await page.getByRole('button', { name: 'Revisar agora' }).click();
      await page.waitForSelector('.detour >> text=Revisão');
      assert.match(await page.locator('.stage').innerText(), /I have 22 years/);
    },
    async 'right English that is not the form in training comes back without counting, and a test says why too'() {
      const at = (step, i) => here({ clock: 9, pos: { unit: 'g015', step, i }, units: { g015: { steps: { grammar: { done: ['g015:grammar:root'], ev: '' } } } } });
      const page = await screen({ storage: await at('grammar', 1) });
      await page.go('aula');
      const gap = page.locator('.stage .gap'), fb = page.locator('.stage .fb');
      await gap.fill('left');
      await press(page, 'Conferir');
      assert.match(await fb.innerText(), /Também é inglês certo\s+Não conta como erro\. Aqui o treino é com outra forma/);
      assert.equal(await page.locator('.stage .hint').count(), 0);
      assert.equal(await page.locator('.stage').getByRole('button', { name: 'Ver a resposta' }).count(), 0, 'it was not a try');
      assert.equal(await gap.evaluate(e => e.classList.contains('wrong')), false);
      await gap.fill('has left');
      await press(page, 'Conferir');
      await page.waitForSelector('.stage .fb.right');
      assert.equal((await saved(page)).g015.steps.grammar.ev, '1', 'a first try');

      const test = await screen({ storage: await at('final', 0) });
      await test.go('aula');
      await test.locator('.stage .gap').fill('sold');
      await press(test, 'Responder');
      assert.match(await test.locator('.stage .fb').innerText(), /Também é inglês certo\s+Aqui a pergunta é sobre a forma que a unidade treina: escreva de novo com ela/);
      await test.locator('.stage .gap').fill("'ve sold");
      await press(test, 'Responder');
      await test.waitForSelector('text=Resposta registrada');
    },
    async 'whatever makes the whole sentence right comes back without counting in its gap, and what does not is wrong'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g063', step: 'review', i: 0 } }) });
      await page.go('aula');
      const stage = page.locator('.stage'), gap = stage.locator('.gap');
      assert.match(await stage.innerText(), /Complete a frase[^]*Estamos todos/);
      await gap.fill("Dev's house");
      await press(page, 'Conferir');
      assert.match(await stage.locator('.fb').innerText(), /Também é inglês certo\s+Não conta como erro\. Aqui o treino é com outra forma/);
      await gap.fill('Dev');
      await press(page, 'Conferir');
      assert.doesNotMatch(await stage.locator('.fb').innerText(), /inglês certo/);
      await gap.fill("Dev's");
      await press(page, 'Conferir de novo');
      await page.waitForSelector('.stage .fb.right');
    },
    async 'a button that is speaking or listening can be read, in both themes'() {
      for (const [step, dark] of [['listening', false], ['reading', false], ['listening', true], ['reading', true]]) {
        const page = await screen({ width: 390, height: 749, touch: true, dark, storage: await here({ clock: 9, pos: { unit: 'g012', step, i: 0 } }), claude: { voice: { said: [], ear: true } } });
        await page.go('aula');
        const seen = await page.evaluate(() => [...document.querySelectorAll('.stage .btn')].map(b => {
          b.style.transition = 'none';
          b.classList.add('live');
          const { color, backgroundColor } = getComputedStyle(b), rgb = c => c.match(/[\d.]+/g).map(Number), light = c => c.slice(0, 3).map(x => x / 255).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((n, x, i) => n + x * [0.2126, 0.7152, 0.0722][i], 0);
          let under = b; while (rgb(getComputedStyle(under).backgroundColor)[3] === 0) under = under.parentElement;
          const [a, z] = [color, getComputedStyle(under).backgroundColor].map(c => light(rgb(c))).sort((x, y) => y - x);
          return [b.textContent, b.className, +((a + 0.05) / (z + 0.05)).toFixed(2), backgroundColor];
        }));
        assert.ok(seen.some(([text, name]) => /main/.test(name) && (step === 'listening' ? /^Ouvir/ : /voz alta/).test(text)), `the main button of ${step} is on the page: ${seen.map(x => x[0])}`);
        assert.deepEqual(seen.filter(([, , ratio]) => ratio < 4.5), []);
      }
    },
    async 'a gap grows with what is typed, so that a long answer is seen whole'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.go('guia/listas/incontaveis');
      await page.getByRole('button', { name: 'Treinar a lista' }).click();
      const gap = page.locator('.act .gap').first(), wide = async () => (await gap.boundingBox()).width, before = await wide();
      await gap.fill('internationalization');
      assert.ok(await gap.evaluate(x => x.scrollWidth <= x.clientWidth), 'the end of the word is hidden');
      await gap.fill('a');
      assert.equal(await wide(), before);
    },
    async 'an order that is right English and is not the one in training comes back without counting'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g092', step: 'final', i: 0 } }) });
      await page.go('aula');
      for (const w of ['they', 'play', 'a', 'game', 'every', 'Sunday', 'in', 'the', 'park']) await page.locator('.stage .pieces').last().getByRole('button', { name: w, exact: true }).click();
      await press(page, 'Responder');
      assert.match(await page.locator('.stage .fb').innerText(), /Também é inglês certo\s+Aqui a pergunta é sobre a ordem que a unidade treina: monte de novo com ela\./);
    },
    async 'a synonym of the word that is asked comes back without counting, and the card shows only the word of the unit'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g001', step: 'vocab', i: 0 }, units: { g001: { steps: { vocab: { done: ['afraid', 'interested', 'heavy'].map(w => `g001:vocab:meet:${w}`), ev: '' } } } } }) });
      await page.go('aula');
      const fb = page.locator('.stage .fb'), gap = page.locator('.stage .gap');
      await gap.fill('scared');
      await press(page, 'Conferir');
      assert.match(await fb.innerText(), /Também é inglês certo\s+Não conta como erro\. Aqui o treino é com a palavra da unidade: tente de novo\./);
      await gap.fill('afraid');
      await press(page, 'Conferir');
      await page.waitForSelector('.stage .fb.right .card');
      const card = await page.locator('.stage .fb .card').innerText();
      assert.match(card, /I'm afraid of that steep slope\./);
      assert.ok(!/scared|[|~{}]/.test(card), card);
      assert.equal((await saved(page)).g001.steps.vocab.ev, '1', 'a first try');
    },
    async 'a translation in other words for the same thing is right, with the expected sentence beside it, and only what is wrong is underlined'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g052', step: 'translation', i: 0 } }) });
      const write = async s => { await page.locator('.stage textarea').first().fill(s); await page.locator('.stage').getByRole('button', { name: /^Conferir/ }).click(); return page.locator('.stage .fb').innerText(); };
      await page.go('aula');
      await write('I want you meet my mom.');
      assert.deepEqual(await page.locator('.stage .fb .mine u').allInnerTexts(), [], '"mom" is not what is missing');
      assert.equal(await page.locator('.stage .fb .mine .hole').count(), 1);
      assert.match(await write('I want you to meet my mom.'), /Também se diz\s+I want you to meet my mother\./);

      const spoken = await screen({ storage: await here({ clock: 9, pos: { unit: 'g027', step: 'translation', i: 0 } }) });
      await spoken.go('aula');
      await spoken.locator('.stage textarea').first().fill("I'm gonna tell you something, and you're not gonna like it.");
      await press(spoken, 'Conferir');
      assert.match(await spoken.locator('.stage .fb').innerText(), /Certo, do jeito que se fala\s+gonna\s+going to\s/, 'once for each word');
      assert.equal(await spoken.locator('.stage .fb .fix dt .en[lang=en]').filter({ hasText: 'gonna' }).count(), 1, 'the word typed is English, in the letter of English');
    },
    async 'a sentence the app does not recognise is compared, not condemned, and it is the learner or Aspen who calls it a mistake'() {
      const at = await here({ clock: 9, pos: { unit: 'g015', step: 'translation', i: 0 } });
      const said = page => page.locator('.stage .fb').innerText(), write = async (page, s) => { await page.locator('.stage textarea').first().fill(s); await page.locator('.stage').getByRole('button', { name: /^Conferir/ }).click(); };
      const page = await screen({ storage: at });
      await page.go('aula');
      for (const s of ['Banana boats sing.', 'Oh no. I forgot my wallet in home.', 'Oh no. My wallet stayed in the house.', "Oh no. I've lost my wallet at home."]) await write(page, s);
      const close = await said(page);
      assert.match(close, /Quase: só uma palavra difere/);
      assert.match(close, /O sublinhado é o que difere da resposta esperada\. O traço mostra onde falta uma palavra\./);
      assert.match(close, /Se a sua frase também está certa, toque em "Minha resposta também vale"/);
      await write(page, 'Banana boats sing.');
      assert.match(await said(page), /Ainda não bate com a resposta esperada/);
      assert.doesNotMatch(await said(page), /precisa mudar|Ainda não saiu/);
      await write(page, 'Oh no. I left my wallet at home.');
      assert.match(await said(page), /Certo|Isso mesmo|Perfeito|Boa/);
      assert.equal((await saved(page)).g015.errors?.length ?? 0, 0, 'the app cannot tell whether the first one was wrong');
      assert.equal(await page.locator('.stage').getByRole('button', { name: 'Guardar meu erro para revisar' }).count(), 0, 'and it has nothing to do with the answer');

      await forward(page);
      await write(page, 'You changed the hair? It looks great.');
      await press(page, 'Ver a resposta');
      assert.match(await said(page), /Compare com a resposta esperada/);
      await press(page, 'Guardar meu erro para revisar');
      await page.locator('.stage').getByText('Guardado no caderno.').waitFor();
      const [error] = (await saved(page)).g015.errors;
      assert.deepEqual([error.mine, error.fix, error.tag], ['You changed the hair? It looks great.', 'Have you changed your hair? It looks great.', 'g015:s2']);

      const judged = await screen({ storage: at, claude: { reply: { text: JSON.stringify({ accept: false, why: 'Em casa é *at home*.', better: '' }) } } });
      await judged.go('aula');
      await write(judged, 'Oh no. I left my wallet in home.');
      await press(judged, 'Minha resposta também vale');
      await judged.locator('.stage').getByText('Em casa é').waitFor();
      await write(judged, 'Oh no. I left my wallet at home.');
      await judged.waitForSelector('.stage .fb.right');
      const kept = (await saved(judged)).g015.errors;
      assert.deepEqual(kept.map(e => [e.mine, e.why]), [['Oh no. I left my wallet in home.', 'Em casa é *at home*.']]);
      assert.equal(await judged.locator('.stage').getByRole('button', { name: 'Guardar meu erro para revisar' }).count(), 0, 'it is already there');
    },
    async 'the test of the unit keeps the result of each gap to itself until the end'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g015', step: 'final', i: 0 } }) });
      await page.go('aula');
      await page.locator('.stage .gap').fill('sell');
      await press(page, 'Responder');
      await page.waitForSelector('text=Resposta registrada');
      assert.equal(await page.locator('.stage .gap').getAttribute('class'), 'gap');
    },
    async 'the answer that goes to Aspen is the one on the screen, even when it changed after the last check'() {
      const page = await screen({ storage: await here({ clock: 9, pos: { unit: 'g015', step: 'translation', i: 0 } }), claude: { reply: { text: JSON.stringify({ accept: true, why: '', better: '' }) } } });
      await page.go('aula');
      const field = page.locator('.stage textarea').first();
      await field.fill('Oh no. My wallet stayed.');
      await press(page, 'Conferir');
      await field.fill('Darn. I went out without my wallet.');
      await press(page, 'Minha resposta também vale');
      await page.waitForSelector('text=Aceita: também está certa');
      const [asked] = await page.evaluate(() => window.__asked);
      assert.match(JSON.stringify(asked), /I went out without my wallet/);
      assert.doesNotMatch(JSON.stringify(asked), /My wallet stayed/);

      const right = await screen({ storage: await here({ clock: 9, pos: { unit: 'g015', step: 'translation', i: 0 } }), claude: { reply: { text: '{}' } } });
      await right.go('aula');
      await right.locator('.stage textarea').first().fill('Oh no. My wallet stayed.');
      await press(right, 'Conferir');
      await right.locator('.stage textarea').first().fill('Oh no. I left my wallet at home.');
      await press(right, 'Minha resposta também vale');
      await right.waitForSelector('.stage .fb.right');
      assert.equal(await right.evaluate(() => window.__asked), undefined, 'the app knows this one');
    },
    async 'a dialog closes with a tap outside of it, and not with a tap on its edge or a selection that ends outside'() {
      const page = await screen();
      await page.go('mapa');
      await page.getByRole('button', { name: 'Cole seu último registro' }).click();
      const d = page.locator('dialog[open]'), box = await d.boundingBox(), text = d.locator('textarea');
      await text.fill('REGISTRO DA ASPEN');
      await page.mouse.click(box.x + 6, box.y + 60);
      assert.equal(await d.count(), 1, 'the edge is part of the dialog');
      const t = await text.boundingBox();
      await page.mouse.move(t.x + 40, t.y + 15);
      await page.mouse.down();
      await page.mouse.move(box.x - 40, t.y + 15, { steps: 5 });
      await page.mouse.up();
      assert.equal(await d.count(), 1, 'what was being selected is still there');
      await page.mouse.click(box.x - 40, box.y + 60);
      assert.equal(await d.count(), 0);
    },
    async 'an answer the test of the unit refused can be defended, and its mark is given back'() {
      const mine = { 'g015:final:q1': "I've misplaced my passport. I can't travel.", 'g015:final:q2': 'She bought this car last year.' };
      const at = await here({ clock: 9, pos: { unit: 'g015', step: 'final', i: 5 }, mine, units: { g015: { steps: { final: { done: ['g015:final:q0', 'g015:final:q1', 'g015:final:q2', 'g015:final:q3', 'g015:final:open'], ev: '10111' } } } } });
      for (const [claude, title, ev] of [[undefined, 'Contada como certa por você', '1s111'], [{ reply: { text: JSON.stringify({ accept: true, why: '', better: '' }) } }, 'Aceita: também está certa', '11111'], [{ reply: { text: JSON.stringify({ accept: false, why: 'Falta uma parte.', better: '' }) } }, 'Falta uma parte.', '10111']]) {
        const page = await screen({ storage: at, claude });
        await page.go('aula');
        const rows = page.locator('.stage .errs > li');
        assert.equal(await rows.count(), 2);
        assert.equal(await page.locator('.stage').getByRole('button', { name: 'Minha resposta também vale' }).count(), 1, 'only where an answer was refused');
        await rows.first().getByRole('button', { name: 'Minha resposta também vale' }).click();
        await rows.first().getByText(title).waitFor();
        assert.equal((await saved(page)).g015.steps.final.ev, ev);
        await page.reload();
        await page.waitForSelector('.stage .errs > li');
        assert.equal(await page.locator('.stage').getByText(title).count(), ev.includes('0') ? 0 : 1, 'the page remembers it');
      }
    },
    async 'what the learner tells about themselves goes to the other devices, and what was kept before still counts'() {
      const about = page => page.getByLabel('Sobre você'), kept = text => ({ 'teresa:profile': JSON.stringify({ name: 'Bia', level: 'A2', about: text }) });
      const phone = await screen({ claude: {}, storage: kept('Cozinho em um navio.') });
      await phone.go('ajustes');
      assert.equal(await about(phone).inputValue(), 'Cozinho em um navio.');
      await about(phone).fill('Agora cozinho em um hotel.');
      await phone.getByRole('button', { name: 'Salvar', exact: true }).click();
      await phone.waitForFunction(() => /cozinho em um hotel/.test(window.__docs.main?.json));
      const docs = await phone.evaluate(() => window.__docs);
      const laptop = await screen({ claude: { docs }, storage: kept('Cozinho em um navio.') });
      await laptop.go('ajustes');
      await laptop.waitForFunction(() => /hotel/.test([...document.querySelectorAll('main textarea')].map(x => x.value).join()));
      await laptop.go('progresso');
      assert.match(await laptop.locator('.pass').innerText(), /Bia/);
      const older = await screen({ claude: { docs: { profile: { name: 'Rui', level: 'B1', about: 'Dirijo um ônibus.' } } } });
      await older.go('ajustes');
      await older.waitForFunction(() => /ônibus/.test([...document.querySelectorAll('main textarea')].map(x => x.value).join()));
      await older.waitForFunction(() => /ônibus/.test(window.__docs.main?.json), null, { timeout: 4000 });
    },
    async 'a verdict that arrives after the learner gave up on the answer changes nothing'() {
      const page = await screen({ claude: { reply: { wait: true, deaf: true, text: JSON.stringify({ accept: true, why: 'Também serve.', better: '' }) } } });
      await page.go('aula');
      let a = await current(page);
      while (a.q?.k !== 'full') { if (a.kind === 'root') await forward(page); else await press(page, 'Pular por enquanto'); a = await current(page); }
      await page.locator('.stage textarea').first().fill('Banana boats sing.');
      await press(page, 'Conferir');
      await press(page, 'Minha resposta também vale');
      await page.waitForSelector('text=A Aspen está avaliando a sua resposta');
      await press(page, 'Ver a resposta');
      await page.evaluate(() => window.__let());
      await page.waitForTimeout(150);
      const said = await page.locator('.stage .fb').innerText();
      assert.match(said, /Compare com a resposta esperada/);
      assert.doesNotMatch(said, /Também serve|cancelado/);
    },
    async 'a new device opens where the other one stopped, whether the database is quick or slow'() {
      const docs = await elsewhere({ clock: 40, pos: { unit: 'g005', step: 'grammar', i: 0 }, closed: ['g001', 'g002', 'g003', 'g004'] });
      const [quick, slow] = await Promise.all([screen({ claude: { docs, slow: 300 } }), screen({ claude: { docs, slow: 8000 } })]);
      await Promise.all([
        quick.go('aula').then(async () => assert.equal(await unitNow(quick), 'g005', 'the first thing on screen is already the right unit')),
        slow.go('aula').then(async () => {
          assert.equal(await unitNow(slow), 'g001');
          await slow.waitForFunction(() => /outro aparelho/.test(document.getElementById('toast').textContent), null, { timeout: 15000 });
          await slow.waitForFunction(() => document.querySelector('.lesson-head h1').textContent !== 'am, is, are');
          assert.equal(await unitNow(slow), 'g005');
        }),
      ]);
      const later = await elsewhere({ clock: 50, saved: Date.now() + 1000, pos: { unit: 'g007', step: 'grammar', i: 0 }, closed: ['g001', 'g002', 'g003', 'g004', 'g005', 'g006'] });
      const back = () => quick.evaluate(docs => { Object.assign(window.__docs, docs); document.dispatchEvent(new Event('visibilitychange')); }, later);
      await toStep(quick, 'Writing');
      await quick.locator('.stage textarea').first().fill('Half of a message');
      await back();
      await quick.waitForFunction(() => /outro aparelho/.test(document.getElementById('toast').textContent));
      assert.equal(await quick.locator('.stage textarea').first().inputValue(), 'Half of a message', 'nobody takes a text away from who is writing it');
      await quick.go('mapa');
      await quick.go('aula');
      await quick.locator('.stage textarea').first().fill('');
      await quick.waitForTimeout(600);
      later.main.json = later.main.json.replace(/"saved":\d+/, `"saved":${Date.now() + 5000}`).replace('g007', 'g006');
      await back();
      await quick.waitForFunction(() => document.querySelector('.lesson-head h1').textContent !== '' && document.querySelector('.rail [aria-current]').textContent.startsWith('Grammar'));
      assert.equal(await unitNow(quick), 'g006');

      await quick.go('ajustes');
      await quick.getByLabel('Sobre você').fill('Half of a profile');
      later.main.json = later.main.json.replace(/"saved":\d+/, `"saved":${Date.now() + 9000}`).replace('g006', 'g003');
      await back();
      await quick.waitForFunction(() => JSON.parse(localStorage.getItem('teresa:main')).pos.unit === 'g003');
      assert.equal(await quick.getByLabel('Sobre você').inputValue(), 'Half of a profile');
      await quick.locator('#nav a', { hasText: 'Aula' }).click();
      await quick.waitForSelector('.stage .act');
      assert.equal(await unitNow(quick), 'g003');
    },
    async 'the network drops in the middle of a lesson: it goes on, and what was done goes out when the network is back'() {
      const page = await screen({ claude: {} });
      const says = text => page.waitForFunction(t => document.getElementById('sync').textContent === t, text);
      await page.go('aula');
      await says('Salvo e sincronizado');
      await pastRoot(page);
      await says('Salvo e sincronizado');
      await page.context().setOffline(true);
      await answer(page, await current(page));
      await forward(page);
      await says('Salvo neste aparelho, sem sincronizar');
      const { i } = await current(page);
      assert.equal(i, 3);
      assert.equal(await page.evaluate(() => /g001:t0/.test(window.__docs.g001?.json ?? '')), false);
      await page.context().setOffline(false);
      await says('Salvo e sincronizado');
      assert.equal(await page.evaluate(() => /g001:t0/.test(window.__docs.g001.json)), true);
      assert.equal((await current(page)).i, i, 'the lesson stays where it was');
    },
    async 'a microphone that is refused leaves a note in its place, and the activity goes on without it'() {
      const page = await screen();
      await page.addInitScript(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onerror({ error: 'not-allowed' }); this.onend(); }, 5); } stop() {} }; });
      await page.go('aula');
      await toStep(page, 'Shadowing');
      const stage = page.locator('.stage'), note = stage.getByText('Sem microfone nesta página: repita em voz alta e compare de ouvido.');
      await press(page, 'Falar e ver o que ele entendeu');
      await page.waitForFunction(() => /não está liberado/.test(document.getElementById('toast').textContent));
      assert.ok(!/digit/.test(await page.locator('#toast').textContent()), 'there is nothing to type here');
      await press(page, 'Gravar e comparar');
      await note.waitFor();
      assert.equal(await stage.getByRole('button', { name: /Falar e ver|Gravar/ }).count(), 0);
      await press(page, 'Sim, junto com o modelo');
      await forward(page);
      await note.waitFor();
      await toStep(page, 'Reading');
      await page.waitForSelector('.stage .act');
      assert.equal(await stage.getByRole('button', { name: 'Ler em voz alta' }).count(), 0);
      await toStep(page, 'Writing');
      await page.locator('.stage textarea').first().fill("I'm new here.");
    },
    async 'the learner records, plays it back beside the model, and the microphone closes each time'() {
      const own = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
      try {
        const page = await screen({ from: own });
        await page.addInitScript(() => {
          window.__tracks = [];
          window.__heard = [];
          const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices), Real = window.Audio;
          navigator.mediaDevices.getUserMedia = async what => { const s = await ask(what); window.__tracks.push(...s.getTracks()); return s; };
          window.Audio = function (url) { const a = new Real(url); window.__heard.push(a); return a; };
        });
        await page.go('aula');
        await toStep(page, 'Shadowing');
        const stage = page.locator('.stage'), mic = () => page.evaluate(() => window.__tracks.map(t => t.readyState));
        await press(page, 'Gravar e comparar');
        await stage.getByRole('button', { name: 'Terminar gravação' }).waitFor();
        assert.deepEqual(await mic(), ['live']);
        await page.waitForTimeout(500);
        await press(page, 'Terminar gravação');
        await stage.getByRole('button', { name: 'Minha gravação' }).waitFor();
        assert.deepEqual(await mic(), ['ended']);
        assert.equal(await stage.getByRole('button', { name: 'Modelo', exact: true }).count(), 1);
        await press(page, 'Minha gravação');
        await page.waitForFunction(() => window.__heard[0]?.currentTime > 0);
        await press(page, 'Gravar de novo');
        await stage.getByRole('button', { name: 'Terminar gravação' }).waitFor();
        assert.ok(await page.evaluate(() => window.__heard[0].paused), 'the old recording does not get into the new one');
        await toStep(page, 'Reading');
        await page.waitForFunction(() => window.__tracks.every(t => t.readyState === 'ended'));
      } finally { await own.close(); }
    },
    async 'a note in English, the word that was heard and what is copied from a book come without a foreign mark'() {
      const first = await screen();
      await first.go('mapa');
      /** A page that stopped at one activity, with everything before it done. */
      const at = async (id, step, wanted) => {
        const acts = await first.evaluate(async ([id, step]) => {
          const [{ buildStep }, data] = await Promise.all(['core/steps', 'data'].map(m => import(`/js/${m}.js`)));
          return buildStep(await data.loadUnit(id), step, { sounds: await data.loadSounds(), books: await data.loadBooks(), units: {}, review: [], errors: [], mine: {} }).map(({ id, kind, pair, answer }) => ({ id, kind, pair, right: pair?.[answer] }));
        }, [id, step]), i = acts.findIndex(a => a.id === wanted || a.kind === wanted);
        return { ...acts[i], page: await screen({ storage: await here({ clock: 9, pos: { unit: id, step, i }, units: { [id]: { steps: { [step]: { done: acts.slice(0, i).map(a => a.id), ev: '' } } } } }) }) };
      };
      const { page: note } = await at('b067', 'grammar', 'b067:grammar:usuk');
      await note.go('aula');
      assert.equal(await note.locator('.stage .idea p.en[lang=en]', { hasText: 'in a café everybody counts cups' }).count(), 1, 'an accent does not make it Portuguese');

      const { page: heard, pair, right } = await at('g001', 'pron', 'pair');
      await heard.go('aula');
      await heard.locator('.stage .option').nth(pair.indexOf(right) ? 0 : 1).click();
      assert.equal(await heard.locator('.stage .verdict [lang=en]').textContent(), right);

      const { page: book } = await at('k002', 'book', 'k002:book:azar:2.3:0');
      await book.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await book.go('aula');
      await press(book, 'Estou com o livro em papel');
      await book.locator('.stage textarea').first().fill('He is reading now.');
      await press(book, 'Conferir');
      await press(book, 'Copiar o pedido de correção');
      await book.waitForSelector('#toast:has-text("Copiado")');
      assert.match(await book.evaluate(() => navigator.clipboard.readText()), /\n\nHe is reading now\.$/, 'a free answer has no number');
    },
    async 'one of a thing is counted in the singular, and the title of a unit in a Portuguese sentence is in English'() {
      const firm = { s: 4, at: 1, n: 4, x: 0 }, storage = await here({ clock: 9, pos: { unit: 'g002', step: 'grammar', i: 0 }, mem: { 'list:ing-ou-to:admit doing': firm, 'verb:go': firm, 'g001:w:angry': { ...firm, s: 1 } } }), page = await screen({ storage }), main = page.locator('main');
      await page.go('guia/listas');
      await main.locator('a[href="#guia/listas/ing-ou-to"]', { hasText: /, 1 firme$/ }).waitFor();
      await page.go('guia/listas/ing-ou-to');
      await main.getByText(/itens em 9 grupos, 1 já firme\.$/).waitFor();
      await page.go('guia/verbos');
      await main.getByText(/famílias, 1 já firme\.$/).waitFor();
      await page.go('caderno');
      await main.getByText('1 de 1 palavra.', { exact: true }).waitFor();
      await page.go('mapa');
      await page.locator('.groves summary').first().click();
      await page.locator('.groves .units a').first().click();
      const title = await page.evaluate(async () => (await (await import('/js/data.js')).loadIndex()).byId.g002.title);
      assert.equal(await page.locator('.dialog p.muted [lang=en]').textContent(), title);
    },
    async 'in a scene, the name of who speaks is in the language it belongs to'() {
      const page = await screen({ claude: { reply: { wait: true } } }), stage = page.locator('.stage');
      await page.go('aula');
      await toStep(page, 'Speaking');
      await press(page, 'Começar a cena');
      assert.equal(await stage.locator('[role=status]', { hasText: 'está respondendo' }).locator('[lang=en]').count(), 1);
      await page.evaluate(() => window.__let());
      await stage.locator('textarea').first().fill("I'm new here.");
      await press(page, 'Responder');
      assert.equal(await stage.locator('.bubble.me .who').getAttribute('lang'), 'pt-BR');
    },
    async 'the recognition of speech has its own way to write, and only what it heard as something else is named'() {
      const page = await screen();
      await page.addInitScript(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { setTimeout(() => { const r = [{ transcript: window.__says }]; r.isFinal = true; this.onresult({ results: [r] }); this.onend(); }, 5); } stop() {} }; });
      await page.go('aula');
      await toStep(page, 'Shadowing');
      const stage = page.locator('.stage'), said = (await stage.locator('.chunks').innerText()).replace(/[‿\n]+/g, ' ').replace(/\s+/g, ' ').trim();
      const talk = async text => { await page.evaluate(t => { window.__says = t; }, text); await press(page, 'Falar e ver o que ele entendeu'); await stage.getByText('Ele ouviu: ').waitFor(); return stage.locator('.fb').last().innerText(); };
      const plain = said.toLowerCase().replace(/[.,!?]/g, '').replace(/\bi'm\b/, 'i am').replace(/\bit's\b/, 'it is');
      assert.match(await talk(plain), /entendeu tudo/);
      const words = plain.split(' '), last = words.pop();
      const other = await talk([...words, 'banana'].join(' '));
      assert.match(other, /entendeu outra coisa/);
      assert.match(other, new RegExp(`Capriche em: ${last}`, 'i'));
    },
    async 'a voice stopped in the middle of a scene stays quiet until the learner asks for it, and the browser does not talk over that'() {
      const page = await screen({ claude: { voice: { said: [] } } });
      await page.go('aula');
      await toStep(page, 'Speaking');
      const stage = page.locator('.stage'), box = stage.getByRole('checkbox', { name: 'Ouvir as falas em voz alta' });
      const heard = async () => [await page.evaluate(() => window.__voice.said.length), await page.evaluate(() => window.__spoken.length), await box.isChecked()];
      await press(page, 'Começar a cena');
      await box.waitFor();
      assert.deepEqual(await heard(), [1, 0, true]);
      await page.evaluate(() => { window.__voice.refuse = 'no_gesture'; });
      for (let i = 0; i < 2; i++) { await stage.locator('textarea').first().fill("I'm new here."); await press(page, 'Responder'); await box.waitFor(); }
      assert.deepEqual(await heard(), [1, 0, true]);
      await page.evaluate(() => { window.__voice.refuse = null; });
      await box.uncheck();
      await box.check();
      assert.deepEqual(await heard(), [2, 0, true]);
    },
    async 'an answer checked with the microphone on is judged with its last words, and the microphone goes off with it'() {
      const page = await screen({ claude: { voice: { said: [], ear: true } } });
      await page.go('aula');
      await toStep(page, 'Translation');
      const stage = page.locator('.stage'), field = stage.locator('textarea').first(), a = await current(page), right = a.q.answers[0], ear = () => page.evaluate(() => window.__ear.state);
      const talk = async (now, last) => { await press(page, 'Falar'); await page.waitForFunction(() => window.__ear.state === 'listening'); await page.evaluate(said => window.__ear.hear(...said), [now, last]); };
      await talk(right.replace(/\w+[.?!]$/, 'banana'), right);
      await press(page, 'Conferir');
      await stage.locator('.fb').waitFor();
      assert.equal(await field.inputValue(), right, 'the last words are in the field');
      assert.match(await stage.locator('.fb').innerText(), /^(Certo|Boa|Isso|Perfeito)/);
      assert.equal(await ear(), 'idle');
      await forward(page);
      const b = await current(page);
      await field.fill('Well,');
      await talk('it is sunny', 'it is Sunday.');
      await press(page, 'Parar de ouvir');
      await page.waitForFunction(() => window.__ear.state === 'idle');
      assert.equal(await field.inputValue(), 'Well, it is Sunday.', 'the last words take the place of the ones that were there');
      await field.fill('Banana');
      await press(page, 'Conferir');
      await talk('What I say now', 'What I say now is nothing');
      await press(page, 'Ver a resposta');
      await page.waitForFunction(() => window.__ear.state === 'idle');
      assert.ok(!/is nothing/.test(await field.inputValue()), 'an answer that is closed does not change any more');
      assert.ok((await stage.locator('.fb').innerText()).includes(b.q.answers[0]));
    },
    async 'what is typed over a dictation stays, and a text is sent with the words that were still coming'() {
      const reply = { text: JSON.stringify({ praise: '', corrected: 'My boss is nice.', natural: '', fixes: [], retry: '' }) };
      const page = await screen({ claude: { voice: { said: [], ear: true }, reply } });
      await page.go('aula');
      await toStep(page, 'Writing');
      const field = page.locator('.stage textarea').first(), listening = async () => { await press(page, 'Falar'); await page.waitForFunction(() => window.__ear.state === 'listening'); };
      await listening();
      await page.evaluate(() => window.__ear.hear('My boss is nine', 'My boss is nine.'));
      await field.press('End');
      for (const k of ['Backspace', 'Backspace']) await field.press(k);
      await field.pressSequentially('ce.');
      await page.waitForFunction(() => window.__ear.state === 'idle');
      assert.equal(await field.inputValue(), 'My boss is nice.');
      await listening();
      await page.evaluate(() => window.__ear.hear('She is thirsty', 'She is thirty.'));
      await press(page, 'Corrigir');
      await page.waitForFunction(() => window.__asked?.length);
      assert.equal(await field.inputValue(), 'My boss is nice. She is thirty.');
      assert.ok(JSON.stringify(await page.evaluate(() => window.__asked)).includes('My boss is nice. She is thirty.'), 'and not what was on the screen when the button was pressed');
    },
    async 'in a scene answered by voice, the next line comes from the same voice as the others'() {
      const page = await screen({ claude: { voice: { said: [], ear: true } } });
      await page.go('aula');
      await toStep(page, 'Speaking');
      const stage = page.locator('.stage'), field = stage.locator('textarea').first();
      await press(page, 'Começar a cena');
      await field.waitFor();
      await press(page, 'Falar');
      await page.waitForFunction(() => window.__ear.state === 'listening');
      await page.evaluate(() => window.__ear.hear("I'm new", "I'm new here."));
      await field.press('Enter');
      await page.waitForFunction(() => window.__voice.said.length === 2 || window.__spoken.length);
      assert.deepEqual(await page.evaluate(() => [window.__voice.said.length, window.__spoken.length]), [2, 0]);
      assert.match(await stage.locator('.bubble').nth(1).innerText(), /I'm new here\.$/);
      assert.equal(await field.inputValue(), '');
    },
    async 'Escape closes one thing at a time, the word card before the pane, and only an idle one is left for the voice to stop'() {
      const page = await screen({ width: 1440, claude: { reply: { text: 'Because age uses be.' } } });
      const open = async () => [await page.locator('.lookup').count(), await page.locator('.side').count()];
      await page.go('aula');
      await page.evaluate(() => { window.__left = []; addEventListener('keydown', e => { if (e.key === 'Escape') window.__left.push(!e.defaultPrevented); }); });
      await toStep(page, 'Reading');
      await page.locator('.cmd textarea').fill('Why not have?');
      await page.locator('.cmd textarea').press('Enter');
      await page.waitForSelector('.side .bubble');
      await page.locator('.stage .text p').first().click({ position: { x: 30, y: 12 } });
      assert.deepEqual(await open(), [1, 1]);
      await page.keyboard.press('Escape');
      assert.deepEqual(await open(), [0, 1]);
      await page.keyboard.press('Escape');
      assert.deepEqual(await open(), [0, 0]);
      await page.keyboard.press('Escape');
      assert.deepEqual(await page.evaluate(() => window.__left), [false, false, true]);
    },
    async 'a touched word keeps the sentence it was in, and its card is all on the screen'() {
      const page = await screen({ width: 390, height: 749, touch: true, storage: await here({ clock: 9, pos: { unit: 'g001', step: 'reading', i: 0 } }) });
      await page.go('aula');
      /** Touches the nth place where the word is, with that place at a height of the window from 0 to 1. */
      const touch = async (word, n, height) => {
        const at = await page.evaluate(([word, n, height]) => {
          const walk = document.createTreeWalker(document.querySelector('.stage .text'), NodeFilter.SHOW_TEXT), all = [];
          for (let t = walk.nextNode(); t; t = walk.nextNode()) for (const m of t.data.matchAll(new RegExp(`\\b${word}\\b`, 'g'))) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + word.length); all.push(r); }
          scrollBy(0, all[n].getBoundingClientRect().top - innerHeight * height);
          const b = all[n].getBoundingClientRect();
          return [b.x + b.width / 2, b.y + b.height / 2];
        }, [word, n, height]);
        await page.mouse.click(...at);
        await page.locator('.lookup').waitFor();
      };
      const kept = async word => { await page.locator('.lookup').getByRole('button', { name: 'Guardar' }).click(); return (await saved(page)).main.mine[`w:${word}`].ex; };
      await touch('he', 0, 0.3);
      assert.equal(await kept('he'), "It's his first winter, and he isn't ready for minus ten.", 'and not the first one with these letters');
      await touch('seven', 0, 0.3);
      assert.equal(await kept('seven'), "It's seven in the morning, and the rental shop is already loud.", 'without the title');
      await touch('penguin', 0, 0.8);
      const card = await page.locator('.lookup').boundingBox(), foot = await page.evaluate(() => Math.min(...[...document.querySelectorAll('nav, .cmd')].map(n => n.getBoundingClientRect()).filter(r => r.height && r.top > innerHeight / 2).map(r => r.top)));
      assert.ok(card.y >= 0 && card.y + card.height <= foot, `from ${card.y} to ${card.y + card.height}, and the bar begins at ${foot}`);
    },
    async 'a word with two readings shows the one of its class, and the voice says it in company'() {
      const page = await screen({ claude: { voice: { said: [] } } });
      await page.go('guia');
      const seen = async q => {
        await page.getByRole('button', { name: 'Buscar no curso' }).click();
        await page.locator('.dialog input').fill(q);
        await page.locator('.dialog .found button', { has: page.locator('.what .en', { hasText: new RegExp(`^${q}$`) }) }).first().click();
        const card = page.locator('.dialog', { hasText: 'Palavra do curso' }).locator('.card');
        await card.getByRole('button', { name: 'Ouvir a palavra' }).click();
        const out = [await card.locator('.ipa').first().innerText(), await card.locator('.muted').filter({ hasText: 'Também' }).innerText(), await page.evaluate(() => window.__voice.said.at(-1))];
        await page.keyboard.press('Escape');
        return out;
      };
      assert.deepEqual(await seen('excuse'), ['/ɪkˈskjus/', 'Também /ɪkˈskjuz/, verbo: desculpar.', 'the excuse']);
      assert.deepEqual(await seen('tear'), ['/tɪr/', 'Também /tɛr/, verbo: rasgar.', 'the tear']);
      assert.deepEqual(await seen('increase'), ['/ɪnˈkris/', 'Também /ˈɪnˌkris/, substantivo: aumento.', 'to increase']);
      // A touch on the word inside a text has no class to go by, so it says when each one is used.
      await page.evaluate(async () => { const { showWord } = await import('/js/ui/word.js'); showWord('use', { pageX: 200, pageY: 200 }, 'It is no use.', { helpers: [], onKeep() {}, onAsk() {} }); });
      assert.match(await page.locator('.lookup').innerText(), /\/juz\/[\s\S]*verbo: usar[\s\S]*Também \/jus\/, substantivo: "no use"\./);
      await page.locator('.lookup').getByRole('button', { name: 'Ouvir' }).click();
      assert.equal(await page.evaluate(() => window.__voice.said.at(-1)), 'to use');
      // The words of a sound show and say the same thing.
      await page.go('guia/sons/shifting-stress');
      const row = page.locator('#som-shifting-stress .soundwords li').nth(1);
      assert.match(await row.innerText(), /to record\s*\/tu rɪˈkɔrd\//);
      await row.getByRole('button').click();
      assert.equal(await page.evaluate(() => window.__voice.said.at(-1)), 'to record');
    },
    async 'a damaged document in the database does not keep the app from opening'() {
      const page = await screen({ claude: { docs: { main: { json: '{"errors":5,"pos":7}' } } } });
      await page.go('aula');
      assert.equal(await unitNow(page), 'g001');
    },
    async 'when the course does not load, the first page says so, and trying again draws the page once'() {
      const page = await screen();
      await page.route('**/data/index.json', r => r.abort());
      await page.goto(`${URL}#guia`);
      await page.waitForSelector('text=A montanha não carregou');
      for (let turn = 0; turn < 2; turn++) {
        await page.getByRole('button', { name: 'Tentar de novo' }).click();
        await page.waitForSelector('text=A montanha não carregou');
      }
      await page.unroute('**/data/index.json');
      await page.getByRole('button', { name: 'Tentar de novo' }).click();
      await page.waitForSelector('main .page h1:not(:text("A montanha não carregou"))');
      assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#brand svg').length, document.querySelectorAll('body > svg').length, document.querySelectorAll('#tools .btn').length]), [1, 1, 3]);
      await page.keyboard.press('?');
      assert.equal(await page.locator('dialog[open]').count(), 1);
    },
    async 'when a unit does not load, the lesson says so and tries again'() {
      const page = await screen();
      await page.go('aula');
      await page.route('**/data/units/green-02.json', r => r.abort());
      const first = await page.evaluate(() => import('/js/data.js').then(d => d.loadIndex()).then(x => x.units.find(u => u.segment === 'green-02').id));
      await onMap(page, first);
      await page.getByRole('button', { name: /Estudar esta unidade/ }).click();
      await page.waitForSelector('text=A aula não carregou');
      await page.unroute('**/data/units/green-02.json');
      await page.getByRole('button', { name: 'Tentar de novo' }).click();
      await page.waitForSelector('.stage .act-head .origin');
      assert.equal(await unitNow(page), first);

      const slow = await screen();
      await slow.route('**/data/units/green-01.json', async r => { await new Promise(ok => setTimeout(ok, 1500)); await r.continue(); });
      await slow.goto(`${URL}#aula`);
      await slow.waitForFunction(() => /Abrindo a aula/.test(document.getElementById('toast').textContent));
      await slow.waitForSelector('.stage .act');

      const other = await screen({ storage: await here({ clock: 9, pos: { unit: 'g001', step: 'grammar', i: 0 }, mem: { [`${first}:s0`]: { s: 0, at: 1, n: 1, x: 1 } } }) });
      await other.go('aula');
      await other.route('**/data/units/green-02.json', r => r.abort());
      await other.locator('.cmd textarea').fill('revisar');
      await other.locator('.cmd textarea').press('Enter');
      await other.waitForSelector('text=A aula não carregou');
      await other.getByRole('button', { name: 'Voltar para a aula' }).click();
      assert.equal(await unitNow(other), 'g001');
      await other.unroute('**/data/units/green-02.json');
      await other.locator('.cmd textarea').fill('revisar');
      await other.locator('.cmd textarea').press('Enter');
      await other.waitForSelector('.detour >> text=Revisão');

      // Practice asked for in the guide before any lesson could open: trying again brings the practice, not the lesson.
      const early = await screen();
      await early.route('**/data/units/*.json', r => r.abort());
      await early.go('guia/verbos');
      await early.getByRole('button', { name: 'Treinar todas' }).click();
      await early.waitForSelector('text=A aula não carregou');
      await early.unroute('**/data/units/*.json');
      await early.getByRole('button', { name: 'Tentar de novo' }).click();
      await early.waitForSelector('.detour >> text=Verbos irregulares');
      assert.equal(await early.locator('.detour a').getAttribute('href'), '#guia/verbos');
    },
    async 'a browser that keeps nothing: the answers go to the private space, and the pages say where they are'() {
      const block = page => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
      const page = await screen({ claude: {} });
      await block(page);
      await page.go('aula');
      await pastRoot(page);
      await answer(page, await current(page));
      await page.waitForFunction(() => window.__docs.g001 && document.getElementById('sync').textContent === 'Salvo e sincronizado');
      await page.go('ajustes');
      assert.match(await page.locator('main').innerText(), /não guarda nada desta página\. O progresso fica só no seu espaço particular/);

      const alone = await screen();
      await block(alone);
      await alone.go('ajustes');
      assert.match(await alone.locator('main').innerText(), /não guarda nada desta página\. Baixe a cópia ou gere o registro antes de sair/);
      assert.match(await alone.locator('#sync').textContent(), /Nada fica salvo/);
    },
    async 'with reduced motion the page does not sweep down to a stretch of the map: it is just there'() {
      const page = await screen();
      await page.go('mapa');
      await page.locator('.stop').last().dispatchEvent('click');
      const [at, then] = await page.evaluate(async () => { const y = scrollY; await new Promise(ok => setTimeout(ok, 250)); return [y, scrollY]; });
      assert.ok(at > 500, 'far down the page');
      assert.equal(then, at);
      assert.ok(await page.locator('.seg').last().evaluate(d => d.open && d.contains(document.activeElement)));
    },
    async 'the map shows one run at a time, the one of the learner first, and a stop of another run brings it'() {
      const page = await screen({ width: 390, height: 749, touch: true, storage: await here({ pos: { unit: 'b012', step: 'listening', i: 0 }, closed: ['b001', 'b002'], units: { b012: { steps: {} } } }) });
      await page.go('mapa');
      const runs = () => page.locator('.runblock').evaluateAll(all => all.map(x => x.dataset.run)), pressed = () => page.locator('.run-tabs [aria-pressed="true"]').innerText();
      assert.deepEqual([await runs(), await page.locator('.runblock .grove.at-now .flagpin').count()], [['blue'], 1]);
      assert.match(await pressed(), /B1 e B2/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollHeight) < 4500, 'a run is not an endless page');
      await page.locator('.run-tabs').getByRole('button', { name: 'Pista verde' }).click();
      assert.deepEqual(await runs(), ['green']);
      await page.go('guia');
      await page.go('mapa');
      assert.deepEqual(await runs(), ['green'], 'the run on show stays while the app is open');
      await page.locator('.stop').last().dispatchEvent('click');
      assert.deepEqual(await runs(), ['double']);
      assert.ok(await page.locator('.seg').last().evaluate(d => d.open && d.contains(document.activeElement)));
      // The unit where the learner is opens from its stretch.
      await onMap(page, 'b012');
      await page.locator('.dialog').getByRole('button', { name: 'Continuar daqui' }).waitFor();
    },
    async 'on a phone the settings speak of the phone, and what a finger touches is big enough'() {
      const page = await screen({ width: 390, height: 749, touch: true, storage: await here({ pos: { unit: 'g001', step: 'shadowing', i: 0 } }) }), desk = await screen();
      assert.ok(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'the screen is touched');
      for (const p of [page, desk]) await p.go('ajustes');
      const [phone, computer] = await Promise.all([page, desk].map(p => p.locator('main').innerText()));
      assert.doesNotMatch(phone, /Atalhos do teclado|Chrome ou no Edge/);
      assert.match(computer, /Atalhos do teclado/);
      assert.match(phone, /volume e o modo silencioso/);
      for (const at of ['guia', 'guia/gramatica', 'guia/listas', 'guia/listas/preposicoes', 'guia/verbos', 'guia/palavras']) {
        await page.go(at);
        const field = page.locator('.ask-field input').first();
        if (!(await field.count())) continue;
        const [hint, room] = await field.evaluate(f => { const pen = document.createElement('canvas').getContext('2d'), st = getComputedStyle(f); pen.font = st.font; return [f.placeholder, f.offsetWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight) - pen.measureText(f.placeholder).width]; });
        assert.ok(room > 0, `the hint of the search fits in the field of ${at}: "${hint}" ${room}`);
      }
      const tall = async what => { await page.waitForSelector(`.stage ${what}`); return page.locator(`.stage ${what}`).evaluateAll(all => Math.min(...all.map(x => x.getBoundingClientRect().height))); };
      await page.go('aula');
      assert.ok(await tall('.chunk') >= 44, 'the pieces of a sentence to imitate');
      await page.go('guia/verbos');
      await page.getByRole('button', { name: 'Treinar todas' }).click();
      assert.ok(await tall('.gap') >= 44, 'the gaps to fill');
    },
    async 'only the lift moves by itself, on a small layer of its own, and it rests when nobody sees it'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.go('mapa');
      await page.waitForSelector('.scene .run-name');
      const lift = () => page.evaluate(() => {
        const moving = document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity), chairs = document.querySelector('.scene .chairs'), layer = chairs.closest('svg');
        return { moving: moving.map(a => a.effect.target.getAttribute('class')), drawn: layer.querySelectorAll('*').length, woods: document.querySelectorAll('.scene *').length, state: getComputedStyle(chairs).animationPlayState, links: document.querySelectorAll('.scene .stop').length };
      });
      const seen = await lift();
      assert.deepEqual([...new Set(seen.moving)], ['chairs']);
      assert.ok(seen.woods > 1000 && seen.drawn < 60, `the chairs move without redrawing the ${seen.woods} pieces of the mountain: ${seen.drawn}`);
      assert.deepEqual([seen.state, seen.links], ['running', 57]);
      await page.evaluate(() => scrollTo(0, 1400));
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.scene .chairs')).animationPlayState === 'paused');
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.scene .chairs')).animationPlayState === 'running');
      // The stops stay on top of everything: a finger on one of them opens its stretch.
      await page.locator('.stop').nth(3).locator('.hit').click();
      assert.ok(await page.locator('.seg').nth(3).evaluate(d => d.open));
      // A finger is thicker than a stop: what it touches opens the nearest one.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.go('guia');
      await page.go('mapa');
      await page.waitForSelector('.scene .stop');
      // Going back lands on the stretch that was opened above, and the mountain is at the top.
      await page.evaluate(() => scrollTo(0, 0));
      const [x, y, name] = await page.evaluate(() => {
        const all = [...document.querySelectorAll('.stop')].map(a => { const r = a.querySelector('.hit').getBoundingClientRect(); return { a, x: r.x + r.width / 2, y: r.y + r.height / 2 }; }), last = all.at(-1), at = [last.x + 24, last.y + 3];
        return [...at, all.toSorted((p, q) => Math.hypot(p.x - at[0], p.y - at[1]) - Math.hypot(q.x - at[0], q.y - at[1]))[0].a.getAttribute('aria-label').split(',')[0]];
      });
      await page.touchscreen.tap(x, y);
      const open = page.locator('.seg[open]').last();
      assert.ok((await open.locator('summary').innerText()).startsWith(name), `${name} opens`);
      assert.equal(await page.locator('.run-tabs [aria-pressed="true"]').getAttribute('data-run'), 'double');
    },
    async 'an address that arrives cut in the middle opens the nearest page'() {
      const page = await screen();
      await page.go('guia/listas/%E0%A4%A');
      assert.equal(await page.locator('main h1').textContent(), 'Listas');
      await page.go('%');
      assert.equal(await page.locator('.here').count(), 1, 'the map');
    },
    async 'two devices: answers from both survive'() {
      const one = await screen({ claude: {} });
      await one.go('aula');
      await answer(one, await current(one));
      await forward(one);
      await one.waitForFunction(() => Object.keys(window.__docs).length >= 2, null, { timeout: 15000 });
      await one.waitForTimeout(1500);
      const docs = await one.evaluate(() => window.__docs);
      const two = await screen({ claude: { docs } });
      await two.go('aula');
      await two.waitForFunction(() => /1 de|2 de/.test(document.querySelector('.act-head .origin')?.textContent ?? ''));
      await two.go('mapa');
      await two.waitForTimeout(400);
      assert.match(await two.locator('.here').innerText(), /Continuar/);
    },
    async 'the pane beside the lesson: Escape closes it from anywhere, and on a phone nothing behind it takes the focus'() {
      const ask = async page => { await page.go('aula'); await page.locator('.cmd textarea').fill('Why not have?'); await page.locator('.cmd textarea').press('Enter'); await page.waitForSelector('.side .bubble:not(.me)'); };
      const inside = (page, box) => page.evaluate(b => !!document.activeElement?.closest(b), box);
      const claude = { reply: { text: 'Because age uses be.' } };
      const phone = await screen({ width: 390, height: 844, touch: true, claude });
      await ask(phone);
      assert.ok(await inside(phone, '.side'), 'the pane covers the phone, so the focus goes into it');
      for (let k = 0; k < 8; k++) { await phone.keyboard.press('Tab'); assert.ok(!await inside(phone, 'header, main'), 'the page behind stays out of reach'); }
      await phone.keyboard.press('Escape');
      assert.equal(await phone.locator('.side').count(), 0);
      assert.ok(await inside(phone, '.cmd'), 'the focus is back where the question was typed');
      const desk = await screen({ width: 1440, claude });
      await ask(desk);
      assert.ok(await inside(desk, '.cmd'), 'beside the lesson there is room for both, so the focus stays');
      await desk.locator('.cmd button').first().click();
      await desk.keyboard.press('Escape');
      assert.equal(await desk.locator('.side').count(), 1, 'the first Escape belongs to the dialog');
      await desk.keyboard.press('Escape');
      assert.equal(await desk.locator('.side').count(), 0);
    },
    async 'the notebook shows a few words at a time, in the colour of the run the learner is on'() {
      const empty = await screen();
      await empty.go('caderno');
      await empty.waitForSelector('text=As palavras aparecem aqui depois que você as encontra');

      const met = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/units/green-01.json'), 'utf8')).slice(0, 3), total = met.flatMap(u => u.words).length;
      const saved = { main: { v: 1, clock: 1, pos: { unit: 'b012', step: 'vocab', i: 0 } }, ...Object.fromEntries(met.map(u => [u.id, { steps: {}, mem: Object.fromEntries(u.words.map(w => [`${u.id}:w:${w.w}`, { s: 1, at: 1 }])), mine: {} }])) };
      const page = await screen({ storage: { 'teresa:parts': JSON.stringify(Object.keys(saved)), ...Object.fromEntries(Object.entries(saved).map(([k, v]) => [`teresa:${k}`, JSON.stringify(v)])) } });
      await page.go('caderno');
      const cards = page.locator('.wordlist .card');
      await cards.first().waitFor();
      assert.equal(await cards.count(), 8);
      assert.match(await page.locator('main').innerText(), new RegExp(`8 de ${total} palavras`));
      await page.getByRole('button', { name: 'Mostrar mais palavras' }).click();
      await cards.nth(8).waitFor();
      assert.ok(await cards.nth(8).evaluate(el => el === document.activeElement), 'the focus goes to the first new word');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.run), 'blue');
    },
    async 'light and dark: the button changes it, the choice stays after a reload and wins over what the viewer sets, and the settings give it back to the system'() {
      const page = await screen({ dark: true }), back = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const dark = async () => { const [r, g, b] = (await back()).match(/[\d.]+/g).map(Number); return r + g + b < 300; };
      await page.go('mapa');
      assert.equal(await dark(), true, 'it follows the system');
      await page.locator('#tools').getByRole('button', { name: /modo claro/i }).click();
      assert.equal(await dark(), false);
      await page.reload();
      await page.waitForSelector('main h1');
      assert.equal(await dark(), false);
      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
      assert.equal(await dark(), false);
      await page.evaluate(() => { delete document.documentElement.dataset.theme; });
      await page.go('ajustes');
      await page.getByRole('button', { name: 'Automático' }).click();
      assert.equal(await dark(), true);
      await page.getByRole('button', { name: 'Maior' }).click();
      const size = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
      assert.ok(await size() > 17);
      await page.getByRole('button', { name: 'Claro', exact: true }).click();
      await page.reload();
      await page.waitForSelector('main h1');
      assert.deepEqual([await dark(), await size() > 17], [false, true]);
    },
    async 'the search finds a reason, a verb by its past and a word, and takes the learner there'() {
      const page = await screen();
      await page.go('mapa');
      await page.keyboard.press('/');
      const field = page.locator('.dialog input');
      await field.fill('por que are');
      await page.locator('.dialog .found a').first().click();
      await page.waitForSelector('.ask[open]');
      assert.equal(await page.locator('dialog[open]').count(), 0);
      assert.match(await page.locator('.ask[open]').innerText(), /are/);
      await page.keyboard.press('/');
      await field.fill('went');
      await page.locator('.dialog .found a').first().click();
      await page.waitForSelector('#verbo-go.reached');
      await page.keyboard.press('/');
      await field.fill('zzzz');
      await page.waitForSelector('text=Nada com essas palavras');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog[open]').count(), 0, 'one Escape leaves the search, even with something written');
      await page.keyboard.press('/');
      await field.fill('atrasado');
      await page.locator('.dialog .found button').first().click();
      await page.waitForSelector('.dialog .word');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog[open]').count(), 0);
    },
    async 'the search knows the pages, the subjects, the lists and their groups by the names a learner would type'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.go('mapa');
      const first = await page.evaluate(async asked => {
        const [{ search }, { loadFind }] = await Promise.all([import('/js/core/find.js'), import('/js/data.js')]), rows = await loadFind();
        return Object.fromEntries(asked.map(q => { const [r] = search(rows, q); return [q, r && `${r.k}:${r.at}`]; }));
      }, ['pontuação', 'falsos amigos', 'números', 'conectivos', 'condicional', 'voz passiva', 'gerúndio', 'reported speech', 'orações relativas', 'artigos', 'tempos verbais', 'verbos irregulares', 'verbos auxiliares', 'vocabulário', 'sondagem', 'conversas', 'phrasal verbs', 'modo escuro', 'gírias', 'falsos cognatos', 'contrações', 'inglês britânico', 'incontáveis']);
      assert.deepEqual(first, {
        'pontuação': 'lists:pontuacao', 'falsos amigos': 'lists:falsos-amigos', 'números': 'lists:numeros', conectivos: 'topic:conectivos', condicional: 'topic:condicoes', 'voz passiva': 'topic:passiva', 'gerúndio': 'topic:formas',
        'reported speech': 'topic:relato', 'orações relativas': 'topic:relativas', artigos: 'topic:artigos', 'tempos verbais': 'page:guia/tempos', 'verbos irregulares': 'page:guia/verbos', 'verbos auxiliares': 'aux:', 'vocabulário': 'page:guia/palavras',
        sondagem: 'page:guia/sondagem', conversas: 'page:guia/conversas', 'falsos cognatos': 'lists:falsos-amigos', 'contrações': 'lists:formas-curtas', 'inglês britânico': 'lists:britanico', 'incontáveis': 'lists:incontaveis', 'phrasal verbs': 'topic:phrasal', 'modo escuro': 'page:ajustes', 'gírias': 'lists:frases',
      });
      await page.getByRole('button', { name: 'Buscar no curso' }).click();
      await page.locator('.dialog input').fill('pontuação');
      assert.ok(await page.locator('.dialog .found a').first().evaluate(a => a.getBoundingClientRect().height) < 100, 'a result is short enough to compare with the next one');
      await page.keyboard.press('Escape');
      const go = async q => { await page.getByRole('button', { name: 'Buscar no curso' }).click(); await page.locator('.dialog input').fill(q); await page.locator('.dialog .found a').first().click(); };
      const second = await page.evaluate(async asked => {
        const [{ answers }, { loadFind }] = await Promise.all([import('/js/core/find.js'), import('/js/data.js')]), rows = await loadFind();
        return asked.map(q => { const [r] = answers(rows, q).rows; return r && `${r.k}:${r.at}`; });
      }, ['som do th', 'como pronunciar o th', 'r caipira', 'ritmo', 'sílaba tônica', 'connected speech', 'letra muda', 'verbo to be', 'to be', 'verbo do', 'verbo to have', 'modal can', 'passado do go', 'pronúncia de schedule', 'verbo to', 'preposição']);
      assert.deepEqual(second, ['sound:th-voiced', 'sound:th-voiced', 'sound:r-final', 'sound:thought-groups', 'sound:shifting-stress', 'sound:linking', 'sound:silent-letters', 'aux:be', 'aux:be', 'aux:do', 'aux:have', 'aux:can', 'verb:go', 'word:g026', 'aux:to', 'lists:preposicoes']);
      await go('gerúndio');
      await page.waitForSelector('#assunto-formas[open] summary.reached');
      assert.equal(await page.locator('#assunto-formas .ways a').count(), 24);
      assert.match(await page.locator('#assunto-formas').innerText(), /gerúndio/, 'the subject says the names it has in other books');
      await go('vírgula mostra');
      const group = page.locator('.family', { has: page.locator('h2.reached') });
      await group.waitFor();
      assert.equal(await group.locator('.family-name').getAttribute('aria-expanded'), 'true');
      assert.equal(await group.locator('.family-name span').first().innerText(), 'A vírgula mostra o que está fora da frase');
      await page.waitForFunction(() => { const r = document.querySelector('.family h2.reached').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight / 2; }, null, { timeout: 2000 });
    },
    async 'on a slow connection the search says that it is opening, and a word that does not come can be asked for again'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      let go, cut = true;
      const late = new Promise(ok => { go = ok; });
      await page.route('**/data/find.json', async r => { await late; await r.fallback(); });
      await page.route('**/data/units/**', r => (cut ? r.abort() : r.fallback()));
      await page.go('mapa');
      const wanted = page.waitForRequest('**/data/find.json');
      await page.getByRole('button', { name: 'Buscar no curso' }).click();
      await wanted;
      const said = page.locator('.dialog').getByRole('status');
      await page.locator('.dialog input').fill('schedule');
      await page.waitForFunction(() => document.querySelector('.dialog [role=status]').textContent === 'Abrindo a busca.');
      go();
      await page.locator('.dialog .found button', { hasText: 'Palavra' }).first().waitFor();
      assert.match(await said.innerText(), /resultado/);
      await page.locator('.dialog .found button', { hasText: 'Palavra' }).first().click();
      const card = page.locator('.dialog', { hasText: 'Palavra do curso' });
      await card.getByText('Esta parte não carregou. Verifique a conexão.').waitFor();
      cut = false;
      await card.getByRole('button', { name: 'Tentar de novo' }).click();
      await card.getByText('Ela é ensinada em').waitFor();
      assert.equal(await page.locator('.dialog').count(), 1);
    },
    async 'a whole question finds the nearest rows, and goes to Aspen from where the learner is'() {
      const page = await screen({ claude: { reply: { text: 'Think of *make* as creating something.' } } });
      await page.go('guia/verbos');
      const box = page.locator('.dialog .finder');
      await page.keyboard.press('/');
      await box.locator('input').fill('maisculas');
      await page.waitForSelector('.dialog .found a >> text=Maiúsculas e pontuação');
      assert.equal(await box.getByRole('status').innerText(), 'O mais próximo do que você escreveu:');
      await box.locator('input').fill('qual a diferença entre do e make?');
      await page.waitForSelector('.dialog .found a >> text=do and make');
      assert.match(await box.getByRole('status').innerText(), /resultados/);
      await box.locator('input').press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement === document.querySelector('.dialog .found a')), true, 'Enter leaves the field for the first answer');
      await box.getByRole('button', { name: /Perguntar à Aspen/ }).click();
      await page.waitForSelector('.side .bubble:not(.me) >> text=creating something');
      assert.equal(await page.locator('dialog[open]').count(), 0);
      let asked = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.match(asked, /qual a diferença entre do e make\?/);
      assert.match(asked, /Verbos irregulares/, 'she knows the page');
      assert.doesNotMatch(asked, /still open/);
      await openUnit(page, 'g001');
      await pastRoot(page);
      await page.keyboard.press('/');
      await box.locator('input').fill('why is it are');
      await box.getByRole('button', { name: /Perguntar à Aspen/ }).click();
      await page.waitForFunction(() => window.__asked.length === 2);
      asked = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.match(asked, /That activity is still open: do not give the answer/, 'a question from the search does not open a way around the activity');

      const phone = await screen({ width: 390, height: 749, touch: true });
      await phone.go('mapa');
      await phone.getByRole('button', { name: 'Buscar no curso' }).click();
      await phone.locator('.dialog input').fill('since');
      await phone.locator('.dialog input').press('Enter');
      assert.equal(await phone.evaluate(() => document.activeElement.matches('input')), false, 'on a phone the keyboard goes away and the answers stay');
      await phone.locator('.dialog .found a').nth(3).waitFor();
    },
    async 'the guide practises any tense, verb or reason, counts it where it belongs and gives the lesson back as it was'() {
      const page = await screen({ storage: await here({ clock: 3, pos: { unit: 'g002', step: 'vocab', i: 1 } }) });
      await page.go('guia/tempos');
      await page.locator('.bench').getByRole('button', { name: 'They' }).click();
      await page.locator('.bench input').fill('went');
      await page.locator('.bench input').press('Enter');
      assert.match(await page.locator('.bench').innerText(), /forma de go/);
      await page.locator('.bench').getByRole('button', { name: 'Negativa' }).click();
      await page.locator('[data-tense=present-perfect]').click();
      assert.match(await page.locator('.tense-detail').innerText(), /They have not gone[\s\S]*They haven't gone/);
      await page.go('guia/verbos');
      await page.locator('main input').fill('trazer');
      assert.equal(await page.locator('.verbs tbody tr:visible').count(), 1);
      await page.locator('main input').fill('');
      await page.locator('.family-name').first().click();
      await page.locator('.family').first().getByRole('button', { name: 'Treinar esta família' }).click();
      await page.waitForSelector('.detour >> text=Verbos');
      const verb = /particípio de (\w+)/.exec(await page.locator('.act-head h2').innerText())[1];
      for (const i of [0, 1]) await page.locator('.stage .gap').nth(i).fill(verb);
      await press(page, 'Conferir');
      await page.waitForSelector('.fb.right');
      let state = await saved(page);
      assert.equal(state.verb.mem[`verb:${verb}`].s > 0, true);
      assert.equal(state.guia.steps.grammar.ev, '1');
      assert.equal(state.g002, undefined, 'the unit of the lesson has nothing to do with it');
      assert.deepEqual([state.main.pos.unit, state.main.pos.step], ['g002', 'vocab']);
      await page.locator('.stage').getByRole('link', { name: 'Voltar para o guia' }).click();
      await page.waitForSelector('.family');
      await page.go('guia/gramatica/g001');
      await page.getByRole('button', { name: 'Treinar os porquês' }).click();
      await page.waitForSelector('.detour >> text=Porquês');
      await page.keyboard.press('1');
      assert.equal(await page.locator('.stage .fb').count(), 1, 'the number keys pick an option');
      while (await page.locator('.stage .option:not([disabled])').count() && !await page.getByRole('button', { name: 'Por que é assim?' }).count()) await page.locator('.stage .option:not([disabled])').first().click();
      state = await saved(page);
      assert.equal(state.g001.steps.grammar.ev.length, 1);
      await page.locator('.detour').getByRole('button', { name: 'Voltar para a aula' }).click();
      await page.waitForFunction(() => document.querySelector('.rail [aria-current]').textContent.startsWith('Vocabulary'));
      const now = await current(page);
      assert.deepEqual([now.id, now.i], ['g002', 1]);
    },
    async 'the bench of the helper verbs: a chair changes the sentence, by touch or by the arrow keys, and nothing is lost on the way'() {
      const page = await screen();
      await page.go('guia');
      await page.locator('.signpost').getByRole('link', { name: /Verbos auxiliares/ }).click();
      await page.waitForSelector('.lift');
      const chairs = page.getByRole('radiogroup', { name: 'Ajudante' }), told = page.locator('.lift [role=status]'), pick = name => page.locator('.lift').getByRole('button', { name, exact: true }).click();
      const now = () => chairs.getByRole('radio', { checked: true }).innerText(), says = async re => assert.match((await told.allInnerTexts()).join('\n'), re);
      assert.equal(await chairs.getByRole('radio').count(), 17);
      await chairs.getByRole('radio', { name: 'do, does' }).click();
      await pick('She');
      await says(/She works here\.[\s\S]*Ela trabalha aqui\./);
      await pick('nega');
      await says(/She does not work here\.[\s\S]*Na fala: She doesn't work here\.[\s\S]*leva o -s/);
      await chairs.getByRole('radio', { name: 'would' }).click();
      await says(/She would not work here\.[\s\S]*Ela não trabalharia aqui\./);
      await page.keyboard.press('ArrowRight');
      assert.equal(await now(), 'can');
      assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-checked')), 'true', 'the focus goes with the choice');
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('End');
      assert.equal(await now(), 'used to');
      await page.keyboard.press('ArrowRight');
      assert.equal(await now(), 'do, does', 'the cable goes around');
      await pick('responde');
      await says(/Does she work here\?[\s\S]*Yes, she does\.[\s\S]*No, she doesn't\./);
      await chairs.getByRole('radio', { name: 'was, were' }).click();
      await pick('be');
      assert.deepEqual([await chairs.getByRole('radio').count(), await now()], [15, 'was, were'], 'be has no open action here, and the same words stay chosen');
      await pick('insiste');
      await says(/She was here!/);
      await page.getByRole('button', { name: 'Treinar na bancada' }).click();
      await page.waitForSelector('.detour >> text=Auxiliares');
      const a = await page.evaluate(async () => { const { benchDrill } = await import('/js/core/helpers.js'); return benchDrill({}, 1)[0]; });
      assert.equal(await page.locator('.act-head h2').innerText(), a.label);
      await page.locator('.stage textarea').first().fill(a.q.answers[0]);
      await press(page, 'Conferir');
      await page.waitForSelector('.fb.right');
      const state = await saved(page);
      assert.equal(state[a.mem.split(':')[0]].mem[a.mem].s > 0, true);
      assert.equal(state.guia.steps.grammar.ev, '1');
      await page.locator('.stage').getByRole('link', { name: 'Voltar para o guia' }).click();
      await page.waitForSelector('.lift');
      assert.equal(await now(), 'was, were', 'the bench is as it was left');
    },
    async 'each helper word has its page, with its own chairs, its reasons and a practice, and the search, the units and the cards lead to it'() {
      const page = await screen(), title = () => page.locator('main h1').innerText();
      await page.go('guia/auxiliares/zzz');
      assert.equal(await title(), 'Verbos auxiliares');
      await page.go('guia/auxiliares/constructor');
      assert.equal(await title(), 'Verbos auxiliares');
      await page.locator('.helper-words a[href$="/to"]').click();
      await page.waitForSelector('.branches');
      assert.equal(await title(), 'to');
      assert.deepEqual(await page.getByRole('radio').allInnerTexts(), ['going to', 'used to']);
      assert.match(await page.locator('.branches').innerText(), /Uso quando você diz o destino\./);
      for (const name of ['As formas', 'Como soa na fala', 'Tropeços comuns', 'Americano e britânico', 'Nas unidades']) assert.equal(await page.getByRole('heading', { name, exact: true }).count(), 1, name);
      await page.keyboard.press('/');
      await page.locator('.dialog input').fill("didn't");
      await page.locator('.dialog .found a').first().click();
      await page.waitForFunction(() => location.hash === '#guia/auxiliares/do' && document.querySelector('main h1').textContent === 'do');
      await page.keyboard.press('/');
      const doubt = page.locator('.dialog .found a', { hasText: 'O português também tem ajudantes?' });
      await page.locator('.dialog input').fill('português também tem ajudantes');
      await doubt.first().click();
      await page.waitForSelector('.ask.reached[open]');
      assert.equal(await title(), 'Verbos auxiliares');
      await page.go('guia/auxiliares/do');
      await page.waitForSelector('.branches');
      await page.getByRole('button', { name: 'Treinar esta palavra' }).click();
      assert.equal(await page.locator('.detour strong [lang=en]').textContent(), 'do', 'the word is in the letter of English');
      const drill = await page.evaluate(async () => { const [{ helperDrill }, d] = await Promise.all([import('/js/core/drills.js'), import('/js/data.js')]); return helperDrill((await d.loadHelpers()).words.filter(w => w.key === 'do'), {}, 0)[0]; });
      assert.match(drill.mem, /^aux:do:/);
      await page.locator('.detour').getByRole('button', { name: 'Voltar para a aula' }).click();
      const [unit] = await page.evaluate(async () => (await (await import('/js/data.js')).loadHelpers()).words.find(w => w.key === 'do').units);
      await page.go(`guia/gramatica/${unit}`);
      await page.locator('.helper-links a[href="#guia/auxiliares/do"]').click();
      await page.waitForFunction(() => location.hash === '#guia/auxiliares/do' && document.querySelector('main h1')?.textContent === 'do');
      await openUnit(page, unit);
      assert.equal(await page.locator('.stage .helper-links a[href="#guia/auxiliares/do"]').count(), 1, 'the lesson leads there too');
    },
    async 'capitals and marks: the list is practised by choosing the sentence, and a right answer says which capitals are missing'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.go('guia/listas/pontuacao');
      const group = page.locator('.family').first();
      await group.waitFor();
      assert.deepEqual(await page.locator('.family').nth(3).locator('.family-words span').allInnerTexts(), ['late, so', 'knocked, but', 'late. We', 'old. However,'], 'a closed group keeps the marks of its items');
      await group.locator('.family-name').click();
      assert.equal(await group.locator('#item-monday strong, #item-monday .formed').first().innerText(), 'The English class is on Monday.');
      assert.deepEqual(await group.locator('#item-monday .not .en').allInnerTexts(), ['The english class is on Monday.', 'The English class is on monday.'], 'the wrong ways are there');
      assert.deepEqual(await group.locator('#item-monday .not u').allInnerTexts(), ['english', 'monday.'], 'with what is wrong in each one underlined');
      await group.getByRole('button', { name: 'Treinar este grupo' }).click();
      await page.waitForSelector('.stage .option');
      const stem = page.locator('.stage .stem'), options = page.locator('.stage .option');
      assert.equal(await stem.getAttribute('lang'), 'pt-BR', 'the question is the meaning, in Portuguese');
      const right = await page.evaluate(async said => { const l = await (await import('/js/data.js')).loadList('pontuacao'); return l.groups[0].items.find(x => x.tr === said).ex.replace(/[{}]/g, ''); }, await stem.innerText());
      const texts = await options.allInnerTexts(), at = texts.indexOf(right);
      assert.ok(at >= 0 && texts.every((t, i) => i === at || t.toLowerCase() === right.toLowerCase()), 'only the letters change');
      if (texts.length > 2) {
        await options.nth(at ? 0 : 1).click();
        assert.match(await page.locator('.stage .fb').innerText(), /Dia, mês, língua e povo levam maiúscula\./, 'the group is the hint');
      }
      await options.nth(at).click();
      assert.match(await page.locator('.stage .fb.right').innerText(), /Para o inglês, essas palavras são nomes próprios/);

      const lesson = await screen();
      await openUnit(lesson, 'g001');
      await toStep(lesson, 'Translation');
      let a = await current(lesson);
      for (let k = 0; k < 9 && !/\bI\b/.test(a.q?.answers?.[0] ?? ''); k++) { await lesson.evaluate(() => [...document.querySelectorAll('.stage .foot button')].find(b => b.offsetParent).click()); await lesson.waitForTimeout(40); a = await current(lesson); }
      await lesson.locator('.stage textarea').fill(a.q.answers[0].toLowerCase());
      await press(lesson, 'Conferir');
      assert.match(await lesson.locator('.stage .fb.right').innerText(), /maiúscula em inglês: I\b/, 'accepted, and told');
    },
    async 'the groups of a list open with a tap, show what they hold and stay open on the way back'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.go('guia/listas');
      assert.ok(await page.locator('.catalog').count() > 3, 'the lists are on shelves');
      await page.go('guia/listas/falsos-amigos');
      await page.waitForSelector('.family');
      const rows = page.locator('.listing tbody tr:visible'), third = page.locator('.family').nth(2), name = third.locator('.family-name');
      assert.equal(await rows.count(), 0, 'closed at first');
      assert.ok(await page.evaluate(() => document.documentElement.scrollHeight) < 6000, 'a list fits in a few screens');
      assert.deepEqual([await name.getAttribute('aria-expanded'), await third.locator('.family-words').isVisible()], ['false', true]);
      assert.match(await third.locator('.family-words').innerText(), /realize, /);
      await name.click();
      assert.equal(await name.getAttribute('aria-expanded'), 'true');
      const held = await rows.count();
      assert.equal(`${held}`, /\d+/.exec(await name.locator('.count').innerText())[0], 'the name says how many it holds');
      assert.equal(await third.locator('.family-words').isVisible(), false);
      const filter = page.locator('main input[type=search]');
      await filter.fill('empurrar');
      assert.equal(await rows.count(), 1, 'the filter opens what has the word');
      await filter.fill('');
      assert.equal(await rows.count(), held, 'and closes it again');
      await third.getByRole('button', { name: 'Treinar este grupo' }).click();
      await page.waitForSelector('.stage .act');
      assert.equal(await page.locator('.detour strong').evaluate(el => { const name = el.querySelector('.name') ?? el; return name.scrollHeight <= name.clientHeight + 1; }), true, 'the strip of the practice shows the whole name of the group');
      assert.equal(await page.locator('.detour').getByRole('button', { name: 'Voltar para a aula' }).isVisible(), true);
      await page.goBack();
      await page.waitForSelector('.family');
      assert.equal(await page.locator('.family').nth(2).locator('.family-name').getAttribute('aria-expanded'), 'true');
      await page.locator('.family').nth(2).locator('.family-name').click();
      assert.equal(await rows.count(), 0);
    },
    async 'going back lands where the learner was, and going on starts at the top'() {
      const page = await screen({ width: 390, height: 749, touch: true }), y = () => page.evaluate(() => Math.round(scrollY));
      await page.go('guia/listas');
      const link = page.locator('.catalog a').last();
      await link.scrollIntoViewIfNeeded();
      const left = await y();
      assert.ok(left > 1000, `${left}`);
      await link.click();
      await page.waitForSelector('.family');
      assert.equal(await y(), 0, 'a new page starts at the top');
      await page.evaluate(() => scrollTo(0, 700));
      await page.locator('.back').click();
      await page.waitForFunction(() => document.querySelector('main h1').textContent === 'Listas');
      await page.waitForFunction(v => Math.abs(scrollY - v) < 3, left);
      await page.goForward().catch(() => {});
      await page.goBack();
      await page.go('guia/verbos');
      assert.equal(await y(), 0);
      await page.go('guia/listas/plurais');
      await page.waitForSelector('.family');
      await page.locator('.family-name').last().click();
      await page.locator('.family').last().scrollIntoViewIfNeeded();
      const deep = await y();
      await page.locator('.family').last().getByRole('button', { name: 'Treinar este grupo' }).click();
      await page.waitForSelector('.stage .act');
      await page.goBack();
      await page.waitForFunction(v => Math.abs(scrollY - v) < 3, deep, { timeout: 3000 });
    },
    async 'an item of a list is found, shown in its place, filtered, practised and counted'() {
      const page = await screen();
      await page.go('guia/listas');
      await page.locator('.finder input').fill('dentes');
      await page.locator('.found a').first().click();
      await page.waitForSelector('#item-tooth-teeth.reached');
      assert.equal(await page.locator('main h1').innerText(), 'Plurais que fogem da regra');
      const rows = page.locator('.listing tbody tr:visible'), filter = page.locator('main input[type=search]');
      await filter.fill('ganso');
      assert.deepEqual([await rows.count(), await page.locator('.family:visible').count()], [1, 1]);
      await filter.fill('zzz');
      assert.equal(await page.getByText('Nada nesta lista com essas letras').isVisible(), true);
      await filter.fill('');
      assert.equal(await rows.count() > 1, true, 'the group of the item that was looked for is open');
      await page.locator('.family').first().getByRole('button', { name: 'Treinar este grupo' }).click();
      await page.waitForSelector('.detour >> text=Plurais que fogem da regra');
      const { name, answer } = await page.evaluate(async () => {
        const list = await (await import('/js/data.js')).loadList('plurais'), words = s => s.replace(/\{.*?\}/, '').replace(/\W+/g, ' ').trim(), shown = words(document.querySelector('.stage .stem').textContent);
        const x = list.groups[0].items.find(i => words(i.ex ?? i.en) === shown);
        return { name: x.en.replace(/[{}]/g, ''), answer: /\{(.*?)\}/.exec(x.ex ?? x.en)[1] };
      });
      await page.locator('.stage .gap').fill('gooses');
      await press(page, 'Conferir');
      assert.equal(await page.locator('.stage .fb.right').count(), 0, 'a wrong plural is not accepted');
      await page.locator('.stage .gap').fill(answer);
      await press(page, 'Conferir de novo');
      await page.waitForSelector('.fb.right');
      const state = await saved(page);
      assert.equal(state.list.mem[`list:plurais:${name}`].s >= 0, true);
      assert.equal(state.guia.steps.grammar.ev.length, 1);
      await page.locator('.stage').getByRole('link', { name: 'Voltar para o guia' }).click();
      await page.waitForSelector('.listing');
    },
    async 'a subject is probed without hints, shows what is in use and what deserves a lesson, and changes nothing in the course'() {
      const page = await screen(), part = '#guia/sondagem/presente';
      await page.go('guia/sondagem');
      await page.locator(`main a[href="${part}"]`).click();
      await page.getByRole('button', { name: 'Começar a sondagem' }).click();
      await page.waitForSelector('.detour >> text=Sondagem');
      /** The question the app has for this unit, with its answer. */
      const asked = (unit, i) => page.evaluate(async ([unit, i]) => {
        const [{ probeOf }, { loadUnit }, { solutionOf }] = await Promise.all(['core/probe', 'data', 'core/attempt'].map(m => import(`/js/${m}.js`)));
        const { q, label } = probeOf(await loadUnit(unit), 1)[i];
        return { kind: 'question', step: 'final', q, label, answer: solutionOf(q) };
      }, [unit, i]);
      const onStage = async a => assert.equal(await page.locator('.act-head h2').innerText(), a.label);
      for (const i of [0, 1, 2]) {
        const a = await asked('g003', i);
        await onStage(a);
        assert.equal(await page.locator('.stage').getByRole('button', { name: /Pista|Ver a resposta/ }).count(), 0);
        await answer(page, a);
        assert.equal(await page.locator('.stage .fb.right, .stage .fb.miss').count(), 0, 'the result waits for the end');
        await forward(page);
      }
      await press(page, 'Ainda não sei');
      const next = await asked('g005', 0);
      await onStage(next);
      assert.ok((await page.locator('.stage').innerText()).includes(next.q.stem.find(x => typeof x === 'string' && x.trim().length > 3).trim()), 'after a miss comes another unit');
      await page.locator('.stage').getByRole('link', { name: 'Voltar para o guia' }).click();
      await page.waitForSelector('.probed');
      const row = unit => page.locator(`#sonda-${unit}`);
      assert.match(await row('g003').innerText(), /Já uso/);
      assert.match(await row('g004').innerText(), /Vale uma aula/);
      assert.match(await row('g005').innerText(), /Sem resposta ainda/);
      await row('g004').locator('summary').click();
      const first = await asked('g004', 0);
      await row('g004').getByText(first.answer).waitFor();
      let state = await saved(page);
      assert.deepEqual([state.g003.mine['g003:probe'].c, state.g004.mine['g004:probe'].c], ['111', '0']);
      assert.deepEqual([state.g003.steps, state.main.closed, state.main.clock], [{}, [], 0]);
      assert.equal(state.main.pos?.unit ?? 'g001', 'g001');
      await page.getByRole('button', { name: 'Continuar a sondagem' }).click();
      await page.waitForSelector('.detour >> text=Sondagem');
      await onStage(next);
      // The block goes on to its end, and the page of the subject shows what came out.
      for (let guard = 0; guard < 8 && await page.locator('.stage .detour').count(); guard++) { await press(page, 'Ainda não sei'); await page.waitForTimeout(40); }
      await page.waitForSelector('.probed');
      assert.equal(await page.evaluate(() => location.hash), part);
      await page.locator('.start-here').getByRole('button', { name: 'Estudar esta unidade' }).click();
      await page.waitForSelector('.stage .act');
      state = await saved(page);
      assert.equal(state.main.pos.unit, 'g004');
    },
    async 'an answer the diagnosis refused can be defended, and the unit is asked the rest'() {
      const part = '#guia/sondagem/presente', reply = { text: JSON.stringify({ accept: false, why: 'Falta o verbo.', better: '' }) };
      for (const claude of [undefined, { reply }]) {
        const page = await screen({ claude });
        await page.go(part.slice(1));
        await page.getByRole('button', { name: 'Começar a sondagem' }).click();
        await page.waitForSelector('.stage .act .gap, .stage .act textarea, .stage .act input');
        for (const f of await page.locator('.stage .act input, .stage .act textarea').all()) await f.fill('zebra');
        await press(page, 'Responder');
        await forward(page);
        await page.locator('.stage').getByRole('link', { name: 'Voltar para o guia' }).click();
        const row = page.locator('#sonda-g003');
        await row.locator('summary').click();
        await row.getByRole('button', { name: 'Minha resposta também vale' }).click();
        if (claude) {
          await row.getByText('Falta o verbo.').waitFor();
          assert.match(await row.innerText(), /Vale uma aula/);
          assert.ok((await page.evaluate(() => window.__asked.at(-1))).includes(await row.locator('.errs .muted').first().innerText()), 'Aspen knows the meaning that was on the screen');
          continue;
        }
        await page.waitForFunction(() => /Pela metade/.test(document.querySelector('#sonda-g003').innerText));
        await row.locator('summary').click();
        await row.getByText('Contada como certa por você').waitFor();
        assert.equal((await saved(page)).g003.mine['g003:probe'].c, 's');
      }
    },
    async 'a scene chosen in the guide is the one that opens, and the words of a stretch can be practised'() {
      const page = await screen();
      await page.go('guia/conversas/g001');
      const scene = page.locator('#cena-g001'), goal = await scene.locator('.goal').innerText();
      await scene.getByRole('button', { name: 'Conversar' }).click();
      await page.waitForSelector('.detour >> text=Conversa');
      assert.ok((await page.locator('.stage').innerText()).includes(goal));
      await page.go('guia/palavras');
      await page.locator('details.seg').first().locator('summary').click();
      await page.getByRole('button', { name: 'Treinar estas palavras' }).first().click();
      await page.waitForSelector('.detour >> text=Palavras');
      assert.match(await page.locator('.act-head .origin').innerText(), /1 de 10/);
    },
    async 'with Claude, a scene of another unit is played with the language of that unit, and not with that of the lesson'() {
      const page = await screen({ claude: { reply: { text: FIXED } } });
      await page.go('guia/conversas/b050');
      const title = await page.evaluate(async () => (await (await import('/js/data.js')).loadUnit('b050')).title);
      await page.locator('#cena-b050').getByRole('button', { name: 'Conversar' }).click();
      await press(page, 'Começar a cena');
      await page.waitForSelector('.bubble >> text=No kidding');
      let asked = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.ok(asked.includes(title), asked.slice(0, 900));
      assert.ok(!asked.includes('am, is, are'), 'the lesson is at the first unit');
      for (const line of ['It is my first winter.', 'I have 22 years.']) { await page.locator('.stage textarea').fill(line); await press(page, 'Responder'); await page.waitForFunction(n => document.querySelectorAll('.stage .bubble').length >= n && !/respondendo/.test(document.querySelector('.stage').innerText), line.startsWith('It') ? 3 : 5); }
      await press(page, 'Encerrar e corrigir');
      await page.waitForSelector('text=Idade usa be.');
      asked = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.ok(asked.includes(title) && !asked.includes('am, is, are'), asked.slice(0, 900));
      assert.equal((await saved(page)).b050.errors[0].tag, 'idade');
    },
    async 'a conversation about whatever the learner writes, with the partner they choose'() {
      const page = await screen({ claude: { reply: { text: FIXED } } }), field = page.getByLabel('Outro assunto');
      await page.go('guia/livre');
      const talk = page.getByRole('button', { name: 'Conversar sobre isto' });
      await talk.click();
      assert.match(await page.locator('main [role=status]:visible').innerText(), /Escreva um assunto/);
      assert.equal(await field.evaluate(n => n === document.activeElement), true, 'the empty field takes the focus');
      await field.fill('  Futebol de "botão" ');
      await page.getByRole('group', { name: 'Quem está do outro lado' }).getByRole('button', { name: /contra/ }).click();
      await talk.click();
      await page.waitForSelector('.detour');
      assert.match(await page.locator('.detour').innerText(), /Prática livre[\s\S]*Futebol de botão/);
      await press(page, 'Começar a cena');
      await page.waitForSelector('.bubble >> text=No kidding');
      const prompt = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.ok(prompt.includes('Futebol de botão') && prompt.includes('Morgan'), prompt.slice(0, 900));
      assert.ok(!prompt.includes('am, is, are') && !/undefined|\bnull\b/.test(prompt), 'the lesson has nothing to do with it');
      for (const [i, line] of ['I have 22 years.', 'I like it because is fun.'].entries()) { await page.locator('.stage textarea').fill(line); await press(page, 'Responder'); await page.waitForFunction(n => document.querySelectorAll('.stage .bubble').length === n && !/respondendo/.test(document.querySelector('.stage').innerText), 3 + 2 * i); }
      await press(page, 'Encerrar e corrigir');
      await page.waitForSelector('text=Idade usa be.');
      const { livre } = await saved(page);
      assert.equal(livre.errors[0].tag, 'idade');
      assert.ok(Object.values(livre.mine).every(v => v === null), 'a finished conversation is not brought back');
      await page.locator('.detour').getByRole('link', { name: 'Voltar para o guia' }).click();
      await page.waitForSelector('main h1');
      assert.equal(await field.inputValue(), '  Futebol de "botão" ', 'what was written is still here');
      await talk.click();
      await page.waitForSelector('text=Começar a cena');
      await page.go('caderno');
      assert.match(await page.locator('.errs').first().innerText(), /Prática livre/);
    },
    async 'a text of the learner is corrected for who is going to read it, and can be taken away'() {
      const page = await screen({ claude: { reply: { text: FIXED } } });
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.go('guia/livre');
      await page.getByRole('group', { name: 'Quem vai ler o texto' }).getByRole('button', { name: 'Trabalho' }).click();
      await page.getByRole('button', { name: 'Trazer um texto' }).click();
      await page.locator('.stage textarea').fill('Hi Ana,\nI have 22 years and I want to change my shift.\nThank you.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=Idade usa be.');
      const prompt = await page.evaluate(() => JSON.stringify(window.__asked.at(-1)));
      assert.ok(/someone at work/.test(prompt) && !prompt.includes('am, is, are') && !/undefined|\bnull\b/.test(prompt), prompt.slice(0, 900));
      await press(page, 'Copiar a correção');
      await page.waitForSelector('#toast:has-text("Copiado")');
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), JSON.parse(FIXED).corrected);
      await press(page, 'Reescrever sem olhar');
      const again = page.getByLabel('Sua versão reescrita'), card = page.locator('.stage .fb').first();
      assert.equal(await again.evaluate(n => n.scrollHeight <= n.clientHeight + 2), true, 'the whole text fits in the field');
      assert.equal(await card.isVisible(), false);
      await press(page, 'Ver a correção');
      assert.equal(await card.isVisible(), true);
      await press(page, 'Esconder a correção');
      assert.equal(await card.isVisible(), false);
      await page.go('caderno');
      const mine = page.locator('main .part', { has: page.getByRole('heading', { name: 'Seus textos' }) });
      assert.match(await mine.innerText(), /Prática livre, um texto seu[\s\S]*Hi Ana/);
    },
    async 'a text that comes back changed is not called correct, even when nobody says why'() {
      const reply = corrected => JSON.stringify({ ok: true, praise: '', corrected, natural: '', fixes: [], retry: '' });
      const page = await screen({ claude: { reply: { text: reply('She is late.') } } }), fb = page.locator('.stage .fb').first();
      await page.go('guia/livre');
      await page.getByRole('button', { name: 'Trazer um texto' }).click();
      await page.locator('.stage textarea').fill('She late.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=Veja o que mudou');
      assert.match(await fb.innerText(), /Correção\s+She is late\./);
      await page.evaluate(text => { window.__reply.text = text; }, reply('She is late.'));
      await page.locator('.stage textarea').first().fill('She is late');
      await press(page, 'Corrigir de novo');
      await page.waitForSelector('text=Está correto');
    },
    async 'an idea in Portuguese is tried in English first, and only then it is shown how to say it'() {
      const page = await screen({ claude: { reply: { text: FIXED } } }), idea = page.getByLabel('O que você quer dizer, em português');
      await page.go('guia/livre');
      await page.getByRole('button', { name: 'Tentar em inglês' }).click();
      assert.equal(await idea.evaluate(n => n === document.activeElement), true);
      await idea.fill('Queria trocar de turno, mas sem parecer folgado.');
      await page.getByRole('button', { name: 'Tentar em inglês' }).click();
      const stem = page.locator('.stage .stem');
      assert.match(await stem.innerText(), /Queria trocar de turno/);
      assert.equal(await stem.evaluate(n => n.closest('[lang]').lang), 'pt-BR', 'a screen reader says it in Portuguese');
      await press(page, 'Corrigir');
      assert.match(await page.locator('.stage').innerText(), /Escreva ou fale alguma coisa antes/);
      assert.equal(await page.evaluate(() => (window.__asked ?? []).length), 0, 'nothing is given away before the attempt');
      await page.locator('.stage textarea').fill('I have 22 years.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=Idade usa be.');
      assert.match(await page.evaluate(() => JSON.stringify(window.__asked.at(-1))), /Queria trocar de turno/);
      // Another idea does not open with the answer of this one.
      await page.go('guia/livre');
      await idea.fill('Vou me atrasar.');
      await idea.press('Enter');
      await page.waitForSelector('.stage .stem');
      assert.equal(await page.locator('.stage textarea').inputValue(), '');
    },
    async 'without Claude the free practice says how it works, and its conversations have lines of their own'() {
      const page = await screen({ width: 390, height: 749, touch: true });
      await page.go('guia/livre/rental');
      await page.waitForSelector('#assunto-rental');
      assert.match(await page.locator('main').innerText(), /O Claude não está nesta página/);
      await page.locator('#assunto-rental button').click();
      await press(page, 'Começar a cena');
      const lines = await page.evaluate(async () => (await (await import('/js/data.js')).loadFree()).scenes[0].role.lines);
      for (const line of lines) {
        await page.waitForSelector(`.bubble >> text=${line.slice(0, 40)}`);
        await page.locator('.stage textarea').fill('Sure, let me help you with that.');
        await press(page, 'Responder');
      }
      await press(page, 'Encerrar e corrigir');
      await press(page, 'Está como eu queria');
      assert.match(await page.locator('.stage').innerText(), /avaliação sua/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    },
    async 'on a phone, a conversation keeps the field and its button in sight, and a correction opens at its beginning'() {
      const why = 'Em inglês, idade é um estado, por isso vai com be. Com have, parece que você possui os anos, como quem possui um par de botas.', words = ['one', 'two', 'three', 'four', 'five'];
      const long = { praise: '', corrected: "I'm 22.", natural: '', fixes: words.map(w => ({ mine: `I have ${w} years`, fix: `I'm ${w}`, why, tag: w, kind: 'error' })), retry: '' };
      const page = await screen({ width: 390, height: 749, touch: true, claude: { reply: { text: JSON.stringify(long) } } });
      const seen = name => page.waitForFunction(name => {
        const b = [...document.querySelectorAll('.stage button')].find(x => x.textContent.trim() === name), r = b?.getBoundingClientRect();
        return r && r.top > document.querySelector('.top').getBoundingClientRect().bottom && r.bottom <= document.querySelector('.cmd').getBoundingClientRect().top;
      }, name);
      await page.go('guia/livre');
      await page.locator('#assunto-historia button').click();
      await press(page, 'Começar a cena');
      for (let n = 1; n < 6; n += 2) {
        await page.waitForFunction(n => document.querySelectorAll('.stage .bubble').length === n && !!document.querySelector('.stage textarea'), n);
        await seen('Responder');
        await page.locator('.stage textarea').fill('I come from a small city in the south of Brazil, and I have worked in a rental shop since December. It is cold, but I like it.');
        await page.evaluate(() => [...document.querySelectorAll('.stage button')].find(x => x.textContent.trim() === 'Responder').click());
      }
      await page.waitForFunction(() => document.querySelectorAll('.stage .bubble').length === 7);
      await press(page, 'Encerrar e corrigir');
      await page.waitForSelector('text=5 pontos para acertar');
      await page.waitForTimeout(150);
      const { card, under, half } = await page.evaluate(() => ({ card: document.querySelector('.stage .fb').getBoundingClientRect().top, under: document.querySelector('.top').getBoundingClientRect().bottom, half: innerHeight / 2 }));
      assert.ok(card >= under && card < half, `the correction starts at ${Math.round(card)}, and the bar ends at ${under}`);
      await press(page, 'Continuar');
      assert.match(await page.locator('.stage h2').innerText(), /^Prática livre\s+Contar a sua história$/);
      // A short answer shows what was said and the way on together.
      await page.go('guia/listas/plurais');
      await page.locator('.family-name').first().click();
      await page.getByRole('button', { name: /^Treinar/ }).first().click();
      await page.waitForSelector('.stage .gap');
      await page.locator('.stage .gap').first().fill('zzz');
      for (let i = 0; i < 6 && !await page.locator('.stage .foot .btn.main:visible').count(); i++) { await page.evaluate(() => [...document.querySelectorAll('.stage button')].find(x => /^(Conferir|Ver a resposta)/.test(x.textContent.trim()) && x.offsetParent)?.click()); await page.waitForTimeout(80); }
      await seen('Continuar');
    },
    async 'a sentence with two blanks is shown whole, each blank gets its word, and one of them can take no word'() {
      const page = await screen({ storage: await here({ clock: 1, pos: { unit: 'k009', step: 'grammar', i: 0 } }) });
      await page.go('aula');
      const stem = async () => (await page.locator('.stage .stem').first().innerText()).replace(/\s+/g, ' ').trim();
      await skipTo(page, () => /cow in/.test(document.querySelector('.stage .stem')?.textContent ?? ''));
      assert.equal(await stem(), "There's cow in elevator. Yes, our elevator.");
      assert.deepEqual(await page.locator('.stage .blank').evaluateAll(all => all.map(x => x.getAttribute('aria-label'))), ['lacuna 1 de 2', 'lacuna 2 de 2']);
      await answer(page, await current(page));
      assert.equal(await stem(), "There's a cow in the elevator. Yes, our elevator.");
      await skipTo(page, () => /are patient/.test(document.querySelector('.stage .stem')?.textContent ?? ''));
      assert.deepEqual((await page.locator('.stage .option').allInnerTexts()).map(x => x.trim()).sort(), ['(nada), (nada)', 'A, the', 'The, the']);
      await answer(page, await current(page));
      assert.equal(await stem(), '(nada) cows are patient, but (nada) patience has limits.');
      assert.equal(await page.locator('.stage .blank [lang="pt-BR"]').count(), 2, 'the sign is in Portuguese, inside an English sentence');
    },

    async 'a gap left empty is asked for by number, a hint still comes after that, and a test gives nothing away'() {
      const gapped = () => document.querySelectorAll('.stage .gap').length > 1;
      const page = await screen({ storage: await here({ pos: { unit: 'g002', step: 'grammar', i: 0 } }) });
      await page.go('aula');
      await skipTo(page, gapped);
      const gaps = page.locator('.stage .gap'), n = await gaps.count(), box = page.locator('.stage [aria-live]').first();
      await gaps.first().fill('zzz');
      await press(page, 'Conferir');
      assert.equal(await box.innerText(), `Faltam ${n - 1} lacunas.`);
      assert.equal(await gaps.nth(1).evaluate(g => g === document.activeElement), true, 'the first one that is still empty');
      assert.equal(await page.locator('.gap.wrong, .gap.right').count(), 0);
      await press(page, 'Pista');
      assert.match(await box.innerText(), /^Pista/);
      const under = () => page.locator('.stage .gap').evaluateAll(all => all.map(g => document.getElementById(g.getAttribute('aria-describedby'))?.textContent ?? ''));
      assert.match((await under())[0], /_/, 'the letters are under the gap they belong to');
      for (let k = 0; k < n; k++) await gaps.nth(k).fill('zzz');
      await press(page, 'Conferir');
      await press(page, 'Ver a resposta');
      const { q } = await current(page);
      assert.deepEqual(await under(), q.stem.filter(Array.isArray).map(g => g[0]), 'and so is the answer');
      const test = await screen({ storage: await here({ pos: { unit: 'k007', step: 'final', i: 0 } }) });
      await test.go('aula');
      await skipTo(test, gapped);
      const a = await current(test);
      await test.locator('.stage .gap').first().fill(a.q.stem.find(Array.isArray)[0]);
      await press(test, 'Responder');
      assert.match(await test.locator('.stage [aria-live]').first().innerText(), /^Falta/);
      assert.equal(await test.locator('.gap.wrong, .gap.right').count(), 0, 'a test does not say which one is right');
    },
    async 'on a phone a table that does not fit turns into blocks, and a full stop stays with the gap it closes'() {
      const table = async (width, unit) => {
        const page = await screen({ width, height: 749, touch: width < 700, storage: await here({ pos: { unit, step: 'grammar', i: 0 } }) });
        await page.go('aula');
        await skipTo(page, () => !!document.querySelector('.stage .tablewrap'));
        return page.evaluate(() => {
          const wrap = document.querySelector('.stage .tablewrap'), gaps = [...wrap.querySelectorAll('.gap')];
          const alone = gaps.filter(g => { const next = g.nextSibling; if (next?.nodeType !== 3 || !/^[.,?!]/.test(next.data)) return false; const r = document.createRange(); r.setStart(next, 0); r.setEnd(next, 1); return r.getBoundingClientRect().top > g.getBoundingClientRect().bottom - 2; });
          return { over: wrap.scrollWidth - wrap.clientWidth, stacked: wrap.classList.contains('stacked'), out: gaps.filter(g => g.getBoundingClientRect().right > innerWidth).length, alone: alone.length, columns: wrap.querySelectorAll('[role=columnheader]').length, labels: [...wrap.querySelectorAll('tbody tr:first-child td')].map(d => d.dataset.head) };
        });
      };
      const wide = await table(390, 'b030');
      assert.deepEqual([wide.over, wide.stacked, wide.out], [0, true, 0]);
      assert.equal(wide.labels.length, wide.columns);
      assert.ok(wide.labels.every(Boolean), 'each form says the name of its column');
      const short = await table(390, 'g002');
      assert.deepEqual([short.over, short.alone], [0, 0]);
      const desk = await table(1280, 'b030');
      assert.deepEqual([desk.over, desk.stacked], [0, false]);
    },
    async 'what Aspen answers comes without marks, its English can be heard, and a long answer opens at its beginning'() {
      const text = `Com **you**, o inglês usa *are*:\n\n- *You are late.*\n- *Are you ready?*\n\n${'O plural antigo de you virou singular, e o verbo ficou como estava. '.repeat(14)}`;
      const page = await screen({ width: 390, height: 749, touch: true, claude: { reply: { text }, voice: { said: [] } } });
      await page.go('aula');
      await page.locator('.cmd textarea').fill('Por que are com you?');
      await page.locator('.cmd button[type=submit]').click();
      const bubble = page.locator('.side .bubble').last();
      await bubble.locator('li').first().waitFor();
      assert.doesNotMatch(await bubble.innerText(), /\*/);
      assert.equal(await bubble.locator('strong').first().innerText(), 'you');
      assert.equal(await bubble.locator('li').count(), 2);
      const [top, pane] = await Promise.all([bubble.evaluate(b => b.getBoundingClientRect().top), page.locator('.side [role=log]').evaluate(l => l.getBoundingClientRect().top)]);
      assert.ok(top >= pane && top < pane + 120, `the answer begins at ${top - pane} in the pane`);
      await bubble.getByRole('button', { name: 'Ouvir: You are late.' }).click();
      await page.waitForFunction(() => window.__voice.said.includes('You are late.'));
    },
    async 'a conversation left halfway goes on where it was, or starts again'() {
      const page = await screen(), begin = async () => { await page.go('guia/livre'); await page.locator('#assunto-telefone button').click(); await page.waitForSelector('.stage .act-head'); };
      await begin();
      assert.equal(await page.locator('.stage').getByRole('button', { name: 'Começar do zero' }).count(), 0);
      await press(page, 'Começar a cena');
      await page.locator('.stage textarea').fill('Hi, this is Ana.');
      await press(page, 'Responder');
      await page.waitForFunction(() => document.querySelectorAll('.stage .bubble').length === 3);
      await begin();
      assert.equal(await page.locator('.stage .bubble').count(), 3, 'what was said is still there');
      await press(page, 'Começar do zero');
      assert.equal(await page.locator('.stage .bubble').count(), 0);
      await press(page, 'Começar a cena');
      await page.waitForFunction(() => document.querySelectorAll('.stage .bubble').length === 1);
      await begin();
      await page.locator('.stage textarea').fill('Hi, this is Ana.');
      await press(page, 'Responder');
      await page.waitForFunction(() => document.querySelectorAll('.stage .bubble').length === 3);
      assert.equal(await page.locator('.stage').getByRole('button', { name: 'Começar do zero' }).count(), 0, 'who answered chose to go on');
    },
    async 'the search finds a conversation and opens it on the page of the free practice'() {
      const page = await screen();
      await page.go('mapa');
      await page.getByRole('button', { name: /^Buscar/ }).first().click();
      await page.locator('dialog[open] input').fill('entrevista de emprego');
      await page.locator('dialog[open] a', { hasText: 'Entrevista de emprego' }).first().click();
      await page.waitForSelector('#assunto-entrevista');
      assert.equal(await page.evaluate(() => location.hash), '#guia/livre/entrevista');
      await page.waitForFunction(() => { const { top, bottom } = document.getElementById('assunto-entrevista').getBoundingClientRect(); return top >= 0 && bottom <= innerHeight; });
    },
    async 'every section of the four books has a place in the course'() {
      const page = await screen();
      await page.go('guia/livros');
      const all = await page.evaluate(() => import('/js/data.js').then(d => d.loadBooks()).then(b => Object.fromEntries(Object.entries(b).map(([k, x]) => [k, x.charts ? x.charts.length : Object.values(x.units).reduce((n, u) => n + u.s.length, 0)]))));
      for (const [k, name] of [['ess', 'Essential'], ['bas', 'Basic'], ['int', 'Intermediate'], ['azar', 'Azar']]) {
        await page.getByRole('button', { name, exact: true }).click();
        const seen = await page.evaluate(async () => {
          for (const d of document.querySelectorAll('main details.seg')) d.open = true;
          await new Promise(ok => setTimeout(ok, 100));
          const rows = [...document.querySelectorAll('.shelf-rows li')].filter(x => !x.querySelector('.muted, [href^="#guia/sondagem/"]'));
          return [rows.length, rows.filter(x => !/^#guia\/gramatica\/[gbkd]\d{3}$/.test(x.querySelector('a')?.getAttribute('href') ?? '')).map(x => x.textContent)];
        });
        assert.equal(seen[0], all[k], name);
        if (k !== 'azar') assert.deepEqual(seen[1], [], name);
      }
    },
    async 'the English inside an explanation has the letter of the English, and says its language'() {
      const page = await screen(), wrong = [];
      /** The pieces in English of the smallest box that holds this text. */
      const pieces = async (where, text, expected) => {
        await page.waitForFunction(t => document.body.innerText.includes(t), text).catch(() => {});
        const got = await page.evaluate(t => {
          let box = document.querySelector('.dialog[open]') ?? document.body;
          if (!box.textContent.includes(t)) return 'not on the page';
          for (let next; (next = [...box.children].find(x => x.textContent.includes(t)));) box = next;
          return [...box.querySelectorAll('.amid')].map(x => `${x.textContent}${x.lang === 'en' && /^"?Gentium/.test(getComputedStyle(x).fontFamily) ? '' : ' (not set apart)'}`);
        }, text);
        if (JSON.stringify(got) !== JSON.stringify(expected)) wrong.push([where, got]);
      };
      const open = label => page.locator('details:not([open]) > summary', { hasText: label }).first().click();
      await page.go('aula');
      await pieces('reasons', 'Funciona como um sinal de igual', ['Be', 'Rafael = cold, I = from Recife']);
      await pieces('a doubt', 'e não I have hunger?', ["I'm hungry", 'I have hunger']);
      await pastRoot(page);
      await open('Em português');
      await pieces('a note', 'usam o mesmo verbo', ["I'm Brazilian", "I'm tired"]);
      await page.go('guia/gramatica/g001');
      await pieces('a unit of the guide', 'Funciona como um sinal de igual', ['Be', 'Rafael = cold, I = from Recife']);
      await page.go('guia/auxiliares/do');
      await pieces('an auxiliary', 'não tem tradução?', ['do']);
      await page.go('guia/auxiliares');
      await pieces('the bench', 'precisa de um ajudante para se apoiar', ['not', 'does', '-s', 'works', 'work']);
      await pieces('a sign of the bench', 'Com to', ['to']);
      await page.go('guia/verbos');
      await pieces('a family of verbs', 'O verbo já terminava em', ['t', 'd', 't', 'd', 'let', 'burst', 'I put it here yesterday']);
      await page.go('guia/tempos/present-perfect');
      await pieces('a tense', 'quer dizer "ter"', ['Have', 'I have finished', 'have']);
      await page.go('guia/sons/th-voiced');
      await pieces('a sound', 'com voz (', ['TH', 'this, brother']);
      await page.go('guia/listas/britanico');
      await pieces('a group of a list', 'guarda formas antigas', ['gotten']);
      await page.locator('.family-name', { hasText: 'Gramática' }).click();
      await pieces('a translation of a list', 'novidade recente', ['Have you eaten yet?']);
      await page.keyboard.press('/');
      await page.locator('.dialog input').fill('hunger');
      await pieces('the search', 'e não I have hunger?', ["I'm hungry", 'I have hunger']);
      await page.keyboard.press('Escape');
      await page.go('aula');
      await toStep(page, 'Writing');
      const criteria = where => page.locator(`.stage ${where}`).evaluateAll(all => all.map(x => x.querySelector('.en')?.lang ?? `${x.textContent} (not set apart)`));
      const aims = await criteria('.aim li');
      assert.ok(aims.length > 1 && aims.every(x => x === 'en'), `what a good text has is written in English: ${aims}`);
      await page.locator('.stage textarea').first().fill('My first day was long.');
      await press(page, 'Corrigir');
      await pieces('the check of a text', 'no presente.', ['He, she', 'it', '-s']);
      assert.deepEqual((await criteria('.checks label')).slice(0, aims.length), aims);
      assert.deepEqual(wrong, []);
    },
    async 'every screen fits from 360 to 1440 wide, in both themes, and every control has a name'() {
      const seen = [];
      await Promise.all([[360, 740], [768, 1024], [1440, 900]].map(async ([width, height], i) => {
        const page = await screen({ width, height, dark: i % 2 === 1, touch: width < 800 });
        for (const r of ['mapa', 'aula', ...GUIDE, 'progresso', 'caderno', 'ajustes']) {
          await page.go(r);
          await page.waitForTimeout(200);
          const bad = await page.evaluate(() => {
            const out = [];
            if (document.documentElement.scrollWidth > innerWidth) out.push(`overflow ${document.documentElement.scrollWidth}`);
            // Beside loose text, a word set apart would be a column or a row of its own.
            for (const x of document.querySelectorAll('.amid')) if (getComputedStyle(x).display !== 'inline' && x.parentElement.textContent !== x.textContent) out.push(`split: ${x.parentElement.textContent.slice(0, 60)}`);
            for (const el of document.querySelectorAll('a[href], button, input, textarea, select, summary')) {
              const box = el.getBoundingClientRect();
              if (!box.width || el.closest('[aria-hidden=true]') || el.getAttribute('aria-hidden') === 'true') continue;
              const name = el.getAttribute('aria-label') || el.textContent.trim() || el.labels?.[0]?.textContent.trim();
              if (!name) out.push(`no name: ${el.outerHTML.slice(0, 90)}`);
              if (box.height < 40 && !el.closest('svg') && !(el.tagName === 'A' && el.closest('p')) && el.type !== 'checkbox' && !el.classList.contains('skip')) out.push(`small ${Math.round(box.height)}px: ${name?.slice(0, 40)}`);
            }
            return out;
          });
          seen.push(...bad.map(b => `${r} ${width}: ${b}`));
        }
        const notice = await page.evaluate(async () => {
          (await import('/js/ui/dom.js')).toast('O microfone não está liberado nesta página. Para usar, libere-o nas permissões e recarregue.');
          const { left, right } = document.getElementById('toast').getBoundingClientRect();
          return [left, innerWidth - right, right - left].map(Math.round);
        });
        if (Math.min(notice[0], notice[1]) < 0 || notice[2] < Math.min(width - 40, 500)) seen.push(`notice ${width}: ${notice[2]}px`);
      }));
      assert.deepEqual(seen, []);
    },
  };
  const drawn = page => page.waitForFunction(() => document.querySelector('.stage .sheet:not([aria-busy]) canvas'), null, { timeout: 20000 });
  const shot = (page, name) => process.env.SHOTS && page.screenshot({ path: path.join(process.env.SHOTS, `${name}.png`), fullPage: true });
  /** Opens the book step of a unit with the PDF in place and goes to the activity with this label. */
  async function bookAt(page, unit, file, label) {
    await openUnit(page, unit);
    await page.locator('.rail button', { hasText: 'PDF Exercises' }).click();
    if (await page.locator('input[type=file]').count()) await page.locator('input[type=file]').setInputFiles(path.join(process.env.ASPEN_BOOKS, file));
    for (let k = 0; k < 90 && await page.locator('.act-head h2').textContent() !== label; k++) { await page.getByRole('button', { name: 'Pular por enquanto' }).click(); await page.waitForTimeout(10); }
    assert.equal(await page.locator('.act-head h2').textContent(), label);
  }
  if (PDFJS) cases['a file that is not the book of the unit is explained where it was chosen, and the right one opens after it'] = async () => {
    const page = await screen();
    await page.go('aula');
    await toStep(page, 'PDF Exercises');
    const choose = file => page.locator('input[type=file]').setInputFiles(file), told = text => page.locator('.drop [role=status]', { hasText: text }).waitFor();
    await choose(await pdfOf(1));
    await told('Este PDF tem 1 página e não corresponde a nenhum dos livros da pista');
    await choose({ name: 'photo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a book') });
    await told('Não consegui ler este arquivo.');
    await choose(await pdfOf(299, { paper: LETTER }));
    await told('Este PDF tem as 299 páginas do Essential Grammar in Use, mas em outro formato de papel');
    await choose(await pdfOf(319));
    await told('Este é o Basic Grammar in Use, que ficou guardado para as atividades dele. Aqui é o Essential Grammar in Use.');
    await choose(await pdfOf(299));
    await drawn(page);
    assert.equal(await page.locator('.drop').count(), 0);
  };
  if (PDFJS) cases['another copy of a book, on other paper, shows the same cuts, even the ones its margins hide'] = async () => {
    /** The grays of a cut from its top to its foot, which tell what part of the scan it took. */
    const grays = async (file, key, cuts) => {
      const page = await screen();
      await page.go('ajustes');
      await page.locator('input[type=file]').first().setInputFiles(file);
      await page.locator('.books').getByText('Aberto neste aparelho').first().waitFor({ timeout: 20000 });
      return page.evaluate(async ([key, cuts]) => {
        const { draw } = await import('/js/book.js'), c = document.createElement('canvas'), all = [];
        for (const cut of cuts) { await draw(key, [cut], c, 300); all.push([0.02, 0.5, 0.98].map(y => c.getContext('2d').getImageData(150, Math.floor(c.height * y), 1, 1).data[0])); }
        return all;
      }, [key, cuts]);
    };
    const books = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/data/books.json'), 'utf8'));
    /** Where the scan lies on the measured page: as large as it fits, in the middle. */
    const measured = (b, wide, tall) => { const [w, h] = b.page, s = Math.min(w / wide, h / tall); return [[(w - wide * s) / 2, (h - tall * s) / 2, wide * s, tall * s]]; };
    for (const [key, cuts] of [['int', [[43, 0, 0.01, 1, 0.09], [43, 0, 0.052, 1, 0.292], [387, 0, 0.9, 1, 0.99]]], ['bas', [[2, 0, 0.02, 1, 0.3], [100, 0, 0.1, 1, 0.9], [319, 0, 0.5, 1, 0.98]]]]) {
      const b = books[key], [copy] = b.copies, [left, y, width, height] = copy.image, top = up => copy.page[1] - up - height;
      const onA4 = await grays(await pdfOf(b.pages, { scan: n => measured(b, copy.wide[n - 1] ?? copy.wide, copy.tall) }), key, cuts);
      const other = await grays(await pdfOf(copy.pages, { paper: copy.page, scan: n => (copy.at ? copy.at.filter(([page]) => page === n).map(([, up]) => [left, top(up), width, height]) : [[left, top(y), width, height]]) }), key, cuts);
      onA4.forEach((cut, i) => cut.forEach((v, k) => assert.ok(v < 252 && Math.abs(v - other[i][k]) <= 3, `${b.name}, cut ${cuts[i]}: ${cut} on the measured file and ${other[i]} on the other`)));
    }
  };
  cases['on a short window every activity starts right under the bar, and a tall one keeps the landscape'] = async () => {
    const at = page => page.evaluate(() => { const top = q => document.querySelector(q)?.getBoundingClientRect().top; return { card: top('.stage .act'), rail: top('.rail'), detour: top('.detour'), under: document.querySelector('.top').getBoundingClientRect().bottom, scrolled: scrollY }; });
    const near = (y, under, what, room = 24) => assert.ok(y >= under && y <= under + room, `${what}: ${Math.round(y)}, and the bar ends at ${under}`), CARD = 40; // the skier stands on the card
    const laptop = await screen({ width: 1366, height: 610 });
    await laptop.go('aula');
    assert.equal((await at(laptop)).scrolled, 0, 'the lesson opens at its title');
    await press(laptop, 'Entendi a lógica');
    let now = await at(laptop);
    near(now.card, now.under, 'the second activity', CARD);
    await laptop.locator('.rail button', { hasText: 'Listening' }).click();
    now = await at(laptop);
    near(now.card, now.under, 'the first activity of another step', CARD);
    await laptop.locator('.cmd textarea').fill('APROFUNDAR');
    await laptop.locator('.cmd textarea').press('Enter');
    await laptop.waitForSelector('.detour');
    now = await at(laptop);
    near(now.detour, now.under, 'a detour says its name first');
    await press(laptop, 'Pular por enquanto');
    now = await at(laptop);
    near(now.card, now.under, 'the second activity of a detour', CARD);
    const phone = await screen({ width: 390, height: 700, touch: true });
    await phone.go('aula');
    await phone.locator('.rail > summary').click();
    await press(phone, 'Entendi a lógica');
    now = await at(phone);
    near(now.rail, now.under, 'on a phone the name of the step stays above the activity');
    assert.ok(now.card - now.rail < 120, 'the list of steps closed');
    await phone.go('guia/verbos');
    await phone.locator('main').getByRole('button', { name: /^Treinar/ }).first().click();
    await phone.waitForSelector('.detour');
    await press(phone, 'Pular por enquanto');
    now = await at(phone);
    near(now.detour, now.under, 'the name of the practice stays above a short activity, on a phone');
    near(now.card, now.under, 'and the activity comes right after it', 130);
    const laptop2 = await screen({ width: 1366, height: 690 });
    await laptop2.go('aula');
    await laptop2.locator('.rail button', { hasText: 'Listening' }).click();
    now = await at(laptop2);
    assert.equal(now.scrolled, 0, 'a step opens on its landscape when there is room for it');
    await press(laptop2, 'Pular por enquanto');
    now = await at(laptop2);
    near(now.card, now.under, 'and goes on right under the bar', CARD);
    const tall = await screen({ width: 1280, height: 1000 });
    await tall.go('aula');
    await press(tall, 'Entendi a lógica');
    assert.equal((await at(tall)).scrolled, 0);
  };
  if (PDFJS) cases['a browser that refuses files keeps the bytes of the book, and one that keeps nothing says so'] = async () => {
    const file = await pdfOf(319);
    /** Safari, in a private window, takes bytes and not files. */
    const refuse = all => { const { put } = IDBObjectStore.prototype; IDBObjectStore.prototype.put = function (v, k) { if (all || v instanceof Blob) throw new DOMException('no', 'DataCloneError'); return put.call(this, v, k); }; };
    const row = page => page.locator('.books li', { hasText: '319 páginas' });
    const page = await screen({ width: 390, height: 749, touch: true });
    await page.context().addInitScript(refuse, false);
    await page.go('ajustes');
    await page.locator('input[type=file]').first().setInputFiles(file);
    await row(page).getByText('Aberto neste aparelho').waitFor();
    await page.reload();
    await row(page).getByText('Aberto neste aparelho').waitFor();
    const lost = await screen({ width: 390, height: 749, touch: true });
    await lost.context().addInitScript(refuse, true);
    await lost.go('ajustes');
    await lost.locator('input[type=file]').first().setInputFiles(file);
    await lost.locator('#toast', { hasText: 'Na próxima visita, abra o PDF de novo' }).waitFor();
    await row(lost).getByText('Aberto só nesta visita').waitFor();
  };
  if (PDFJS) cases['a book taken away, or a PDF that is none of them, leaves the other books working'] = async () => {
    const page = await screen({ width: 390, height: 749, touch: true }), row = pages => page.locator('.books li', { hasText: `${pages} páginas` });
    const choose = async (at, pages) => row(at).locator('input[type=file]').setInputFiles(await pdfOf(pages));
    /** A page of the book that nobody has seen yet. */
    const turnTo = async (n, when) => {
      await row(319).getByRole('button', { name: 'Ver o livro' }).click();
      await page.getByLabel('Página do livro').fill(String(n));
      await page.getByLabel('Página do livro').press('Enter');
      await page.waitForFunction(n => document.querySelector('.side .sheet:not([aria-busy]) canvas')?.getAttribute('aria-label').startsWith(`Página ${n} `), n).catch(() => assert.fail(`${when}, page ${n} is not drawn`));
      await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
    };
    await page.go('ajustes');
    for (const pages of [319, 299]) { await choose(pages, pages); await row(pages).getByText('Aberto neste aparelho').waitFor(); }
    await turnTo(20, 'with two books open');
    await choose(567, 2);
    await row(567).getByText('não corresponde a nenhum').waitFor();
    await turnTo(50, 'after a PDF that is none of the books');
    await row(299).getByRole('button', { name: 'Tirar daqui' }).click();
    await turnTo(80, 'after the other book was taken away');
  };
  if (PDFJS) cases['where the reader cannot run in the background it runs in the page, and the book opens all the same'] = async () => {
    const page = await screen();
    await page.context().addInitScript(() => { window.Worker = class extends EventTarget { constructor() { super(); setTimeout(() => this.dispatchEvent(new Event('error'))); } postMessage() {} terminate() {} }; });
    await page.go('aula');
    await toStep(page, 'PDF Exercises');
    await page.locator('input[type=file]').setInputFiles(await pdfOf(299));
    await drawn(page);
  };
  if (PDFJS) cases['an exercise of the book is only called right when every answer was read and judged'] = async () => {
    const reply = (items, unreadable = []) => JSON.stringify({ items: items.map(n => ({ n, ok: true, note: '' })), unreadable });
    const page = await screen({ claude: { reply: { images: 5, text: reply([2]) } } }), stage = page.locator('.stage'), field = n => stage.getByRole('textbox', { name: `Resposta do item ${n}`, exact: true });
    const check = async (text, name = 'Conferir') => { await page.evaluate(t => { window.__reply.text = t; }, text); await press(page, name); };
    await page.go('aula');
    await toStep(page, 'PDF Exercises');
    await stage.locator('input[type=file]').setInputFiles(await pdfOf(299));
    await drawn(page);
    await field(2).fill('she is');
    await field(3).fill('they are');
    await check(reply([2]));
    await stage.getByText('A resposta do Claude veio incompleta').waitFor();
    assert.equal(await stage.getByText('Bloco certo').count(), 0);
    await check(reply([], [2, 3]));
    await stage.getByText('Não deu para ler estes itens no PDF').waitFor();
    assert.equal(await stage.getByText('Bloco certo').count(), 0);
    await check(reply([2], [3]));
    await stage.getByText('O que deu para ler está certo').waitFor();
    assert.match(await stage.locator('.items').innerText(), /Ilegível no PDF: ficou nas pendências/);
  };
  if (PDFJS) cases['a book kept on this device says that it is opening, and one that did not open can be tried again'] = async () => {
    const page = await screen({ width: 390, height: 749, touch: true }), row = page.locator('.books li', { hasText: '299 páginas' }), stage = page.locator('.stage');
    let net = 'on', release;
    await page.context().route('https://cdnjs.cloudflare.com/**', async r => { if (net === 'off') return r.abort(); if (net === 'slow') await new Promise(ok => { release = ok; }); return r.fallback(); });
    await page.go('aula');
    await page.locator('.rail > summary').click();
    await toStep(page, 'PDF Exercises');
    await stage.locator('input[type=file]').setInputFiles(await pdfOf(299));
    await drawn(page);
    await page.waitForFunction(async () => (await (await import('/js/shelf.js')).keptKeys()).length);
    net = 'slow';
    await page.reload({ waitUntil: 'commit' }); // the reader may be asked for before the page has finished loading
    await stage.getByText('Abrindo o Essential Grammar in Use').waitFor();
    assert.equal(await stage.locator('input[type=file]').count(), 0, 'nobody is asked for a file that is here');
    await page.locator('.top').getByRole('button', { name: 'O livro' }).click();
    await page.locator('.side').getByText('Abrindo o Essential Grammar in Use').waitFor();
    net = 'on';
    release();
    await page.waitForSelector('.side .sheet:not([aria-busy]) canvas');
    await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
    await drawn(page);
    net = 'off';
    await page.reload();
    await stage.getByText('O livro está guardado aqui, mas não abriu').waitFor();
    await page.go('ajustes');
    await row.getByText('Guardado aqui, mas não abriu').waitFor();
    net = 'on';
    await row.getByRole('button', { name: 'Tentar de novo' }).click();
    await row.getByText('Aberto neste aparelho').waitFor();
    await page.go('aula');
    await drawn(page);
  };
  cases['what arrives late above the activity does not push it behind the bar'] = async () => {
    const page = await screen({ width: 1280, height: 700 });
    await page.go('aula');
    await page.addStyleTag({ content: '* { overflow-anchor: none !important }' }); // Safari does not hold the place by itself
    await press(page, 'Entendi a lógica');
    const grow = size => page.evaluate(async size => { document.querySelector('.lesson-head h1').style.fontSize = size; await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 50)))); return { card: document.querySelector('.stage .act').getBoundingClientRect().top, under: document.querySelector('.top').getBoundingClientRect().bottom, y: scrollY }; }, size);
    for (const size of ['70px', '20px']) { const { card, under } = await grow(size); assert.ok(card >= under && card <= under + 40, `the activity is at ${Math.round(card)}, and the bar ends at ${under}`); }
    const mine = await page.evaluate(() => { scrollBy(0, 60); return scrollY; });
    assert.equal((await grow('70px')).y, mine, 'who has moved the page since then stays where they are');
  };
  cases['on a phone each step opens on its own place of the mountain, and the activities after that keep only a strip'] = async () => {
    const page = await screen({ width: 390, height: 749, touch: true });
    const seen = () => page.evaluate(() => {
      const box = q => { const el = [...document.querySelectorAll(q)].find(x => x.checkVisibility()); return el ? el.getBoundingClientRect() : null; };
      return { place: document.querySelector('.lesson > .strip .scenery')?.dataset.place, scene: !!box('.lesson > .strip'), title: (box('.lesson-head')?.height ?? 0) > 1, window: document.querySelector('.rail .glimpse')?.dataset.place, small: !!box('.rail .glimpse'), y: scrollY, card: box('.stage .act')?.top, under: box('.top').bottom, wide: document.documentElement.scrollWidth };
    });
    await page.go('aula');
    let now = await seen();
    assert.deepEqual([now.place, now.scene, now.title, now.small, now.y, now.wide], ['roots', true, true, false, 0, 390]);
    await press(page, 'Entendi a lógica');
    now = await seen();
    assert.deepEqual([now.window, now.scene, now.title, now.small, now.y, now.wide], ['roots', false, false, true, 0, 390]);
    assert.ok(now.card - now.under < 110, `the activity starts ${Math.round(now.card - now.under)}px under the bar`);
    assert.match(await page.locator('.rail > summary').innerText(), /Grammar\s+am, is, are\s+Etapa\s+1 de 13/);
    await page.locator('.rail > summary').click();
    await toStep(page, 'Listening');
    now = await seen();
    assert.deepEqual([now.place, now.scene, now.small, now.y], ['bell', true, false, 0]);
    // What the lesson needs is in the bar, the way out included; the rest is among the commands.
    const bar = page.locator('.top');
    for (const name of ['A raiz', 'O livro', 'Buscar no curso']) assert.ok(await bar.getByRole('button', { name }).isVisible(), name);
    assert.equal(await bar.getByRole('link', { name: 'Ajustes' }).isVisible(), false);
    await page.locator('.cmd').getByRole('button', { name: 'Ver os comandos' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Modo escuro' }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.look), 'dark');
    await page.locator('.cmd').getByRole('button', { name: 'Ver os comandos' }).click();
    await page.locator('dialog[open]').getByRole('link', { name: 'Ajustes' }).click();
    await page.waitForFunction(() => location.hash === '#ajustes' && !document.querySelector('dialog'));
    await page.go('aula');
    await bar.getByRole('link', { name: 'Mapa' }).click();
    await page.waitForFunction(() => location.hash === '#mapa');
    // A practice about something else has a place of its own, and the steps of this unit wait out of sight.
    await page.go('guia/verbos');
    await page.locator('main').getByRole('button', { name: /^Treinar/ }).first().click();
    await page.waitForSelector('.detour');
    assert.equal(await page.locator('.detour .glimpse').getAttribute('data-place'), 'logs');
    assert.equal(await page.locator('.rail').isVisible(), false);
    assert.equal(await bar.getByRole('button', { name: 'A raiz' }).isVisible(), false);
  };
  cases['an address with a name that every object has opens the page it is under'] = async () => {
    const page = await screen();
    for (const [hash, title] of [['guia/constructor', 'Guia'], ['guia/gramatica/constructor', 'Gramática com o porquê'], ['guia/tempos/toString', 'Tempos verbais'], ['guia/livros/valueOf', 'Os quatro livros']]) {
      await page.go(hash);
      await page.waitForFunction(title => document.querySelector('main h1')?.textContent === title && !document.querySelector('main [aria-busy]'), title);
      assert.ok(await page.locator('main').evaluate(m => m.innerText.length > 300 && !/undefined|não carregou/.test(m.innerText)), hash);
    }
  };
  cases['a note never covers what is being answered on a phone, and over a dialog it can still be read'] = async () => {
    const page = await screen({ width: 390, height: 749, touch: true });
    await page.go('aula');
    await press(page, 'Entendi a lógica');
    await press(page, 'Pular por enquanto');
    await page.locator('#toast[data-on]', { hasText: 'Guardada nas pendências.' }).waitFor();
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => {
      const box = document.getElementById('toast').getBoundingClientRect(), on = r => r.width && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
      return [...document.querySelectorAll('.stage :is(button, input, textarea, .stem), .cmd *')].filter(x => on(x.getBoundingClientRect())).map(x => x.outerHTML.slice(0, 80));
    }), []);
    await page.locator('.cmd textarea').fill('FINALIZAR');
    await page.locator('.cmd textarea').press('Enter');
    await page.locator('dialog[open]').getByRole('button', { name: 'Copiar' }).click();
    await page.locator('dialog[open] #toast[data-on]').waitFor();
    await page.locator('dialog[open]').getByRole('button', { name: 'Fechar' }).click();
    await press(page, 'Pular por enquanto');
    await page.locator('body > #toast[data-on]', { hasText: 'Guardada nas pendências.' }).waitFor();
  };
  if (PDFJS) cases['on the narrowest phone the pane fits: the reasons, a question, and a book whatever its name'] = async () => {
    const page = await screen({ width: 360, height: 740, touch: true, claude: { reply: { text: 'Because the subject is I.' } } });
    const out = () => page.evaluate(() => { const pane = document.querySelector('.side'); return [...pane.querySelectorAll('*')].filter(x => !x.closest('svg, .visually-hidden')).filter(x => { const { left, right, width } = x.getBoundingClientRect(); return width > 1 && (left < 0 || right > innerWidth); }).map(x => `${x.tagName} ${x.className} ${Math.round(x.getBoundingClientRect().right)}`); });
    await page.go('aula');
    await page.locator('.top').getByRole('button', { name: 'A raiz' }).click();
    assert.deepEqual(await out(), []);
    await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
    await page.locator('.cmd textarea').fill('Why "I am"?');
    await page.locator('.cmd').getByRole('button', { name: 'Enviar' }).click();
    assert.deepEqual(await out(), []);
    await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
    await page.go('ajustes');
    for (const pages of [387, 567]) {
      const row = page.locator('.books li', { hasText: `${pages} páginas` });
      await row.locator('input[type=file]').setInputFiles(await pdfOf(pages));
      await row.getByRole('button', { name: 'Ver o livro' }).click();
      await page.waitForSelector('.side .sheet:not([aria-busy]) canvas');
      assert.deepEqual(await out(), [], `${pages} pages`);
      await page.locator('.side').getByRole('button', { name: 'Fechar' }).click();
    }
  };
  if (PDFJS) cases['where the print of the book comes out too small it can be enlarged and moved, and the page around it stays put'] = async () => {
    const file = await pdfOf(299), wide = c => c.clientWidth;
    const atBook = async page => { await page.go('aula'); if (!await page.locator('.rail').evaluate(d => d.open)) await page.locator('.rail > summary').click(); await toStep(page, 'PDF Exercises'); await page.locator('input[type=file]').setInputFiles(file); await drawn(page); };
    const phone = await screen({ width: 390, height: 844, touch: true });
    await atBook(phone);
    const sheet = phone.locator('.stage .sheet').first(), canvas = sheet.locator('canvas'), fit = await canvas.evaluate(wide);
    await press(phone, 'Ampliar');
    assert.equal(await canvas.evaluate(wide), 820);
    await phone.waitForFunction(() => document.querySelector('.stage .sheet canvas').width >= 820, null, { timeout: 5000 });
    assert.ok(await sheet.evaluate(x => x.scrollWidth > x.clientWidth && x.tabIndex === 0), 'it moves, with the keyboard too');
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'only the drawing moves sideways');
    await press(phone, 'Reduzir');
    assert.equal(await canvas.evaluate(wide), fit);
    await canvas.click({ position: { x: fit - 20, y: 8 } });
    assert.ok(await sheet.evaluate(x => x.scrollLeft > x.clientWidth / 2), 'a touch brings what was touched');
    await press(phone, 'Ver a página inteira');
    for (const go of [null, 'Próxima página']) {
      if (go) await phone.locator('.side').getByRole('button', { name: go }).click();
      await phone.waitForSelector('.side .sheet:not([aria-busy]) canvas');
      assert.equal(await phone.locator('.side .sheet canvas').evaluate(wide), 820, 'the size stays from page to page');
    }
    const desk = await screen();
    await atBook(desk);
    assert.equal(await desk.locator('.stage').getByRole('button', { name: 'Ampliar' }).count(), 0, 'on a desk the print is large enough');
  };
  if (process.env.ASPEN_BOOKS && PDFJS) cases['the real book: appendix and additional exercises come with the unit, and Claude gets the exercise and the key'] = async () => {
    const page = await screen({ claude: { reply: { images: 5, text: JSON.stringify({ items: [{ n: 3, ok: true, note: '' }, { n: 4, ok: false, note: 'Olhe o sujeito: é plural.' }], unreadable: [] }) } } });
    await bookAt(page, 'g005', 'essential.pdf', 'Apêndice 5, ortografia');
    await drawn(page);
    await page.evaluate(() => { document.getElementById('toast').hidden = true; });
    await shot(page, 'book-appendix');
    await bookAt(page, 'g002', 'essential.pdf', 'Exercício adicional 1');
    await drawn(page);
    await page.locator('.items textarea').nth(2).fill('Kate is a doctor.');
    await page.locator('.items textarea').nth(3).fill('The children is asleep.');
    await press(page, 'Conferir');
    await page.waitForSelector('text=Olhe o sujeito: é plural.');
    assert.equal(await page.evaluate(() => window.__images.length), 2);
    assert.match(await page.evaluate(() => JSON.stringify(window.__asked.at(-1))), /exercise 1 of the student's own grammar book/);
    await page.evaluate(() => { document.getElementById('toast').hidden = true; });
    await shot(page, 'book-extra');
  };
  if (process.env.ASPEN_BOOKS && PDFJS) cases['the real advanced book: the exercise is cut out of its page and the key shows up only after the attempt'] = async () => {
    const page = await screen();
    await openUnit(page, 'k001');
    await page.locator('.rail button', { hasText: 'PDF Exercises' }).click();
    await page.locator('input[type=file]').setInputFiles(path.join(process.env.ASPEN_BOOKS, 'azar.pdf'));
    await drawn(page);
    await shot(page, 'book-azar');
    assert.match(await page.locator('.lesson-head').innerText(), /páginas 1 a 11 e A1 a A8 \(15 a 25 e 452 a 459 do PDF\)/);
    const stage = page.locator('.stage');
    await page.locator('.items textarea').first().fill('What is your name?');
    await press(page, 'Conferir');
    await page.waitForSelector('text=Respostas guardadas');
    assert.equal(await stage.locator('.sheet').count(), 1, 'half of the exercise is still to come, so no key yet');
    await forward(page);
    await page.locator('.items textarea').first().fill('Why did you come here?');
    await press(page, 'Conferir');
    await page.waitForSelector('text=Gabarito do exercício 1 do capítulo 1');
    assert.equal(await stage.locator('.keyrow').count(), 2, 'the answers of both halves are there to compare');
    await page.waitForFunction(() => [...document.querySelectorAll('.stage .sheet')].every(x => !x.hasAttribute('aria-busy')));
    await shot(page, 'book-azar-key');
    await bookAt(page, 'k002', 'azar.pdf', 'Exercício 2 do capítulo 2');
    await page.locator('.items textarea').first().fill('She is waiting outside.');
    await press(page, 'Conferir');
    await page.waitForSelector('text=O livro não traz gabarito deste exercício');
  };
  if (process.env.ASPEN_BOOKS && PDFJS) cases['the real book: opens, shows the exercise, checks against the key'] = async () => {
    const page = await screen();
    await page.go('aula');
    await page.locator('.rail button', { hasText: 'PDF Exercises' }).click();
    await page.locator('input[type=file]').setInputFiles(path.join(process.env.ASPEN_BOOKS, 'essential.pdf'));
    await page.waitForSelector('.sheet canvas', { timeout: 20000 });
    await drawn(page);
    await page.locator('.items textarea').nth(1).fill("they're");
    await press(page, 'Conferir');
    await page.waitForSelector('text=/Gabarito do exercício 1.1/');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'book.png'), fullPage: true });
  };
  if (process.env.ASPEN_BOOKS && PDFJS) cases['another book that opens leaves the exercise alone, and the book of the unit brings its page into it'] = async () => {
    const page = await screen();
    const put = async file => { await page.go('ajustes'); await page.locator('input[type=file]').first().setInputFiles(path.join(process.env.ASPEN_BOOKS, file)); await page.waitForFunction(() => / aberto\.$/.test(document.getElementById('toast').textContent), null, { timeout: 20000 }); await page.evaluate(() => { document.getElementById('toast').textContent = ''; }); await page.go('aula'); };
    await page.go('aula');
    await toStep(page, 'PDF Exercises');
    await page.getByRole('button', { name: 'Estou com o livro em papel' }).click();
    await page.locator('.items textarea').nth(1).fill("they're");
    await press(page, 'Conferir');
    const said = await page.locator('.stage').innerText();
    await put('azar.pdf');
    assert.equal(await page.locator('.stage').innerText(), said);
    await put('essential.pdf');
    await drawn(page);
    assert.equal(await page.locator('.items textarea').nth(1).inputValue(), "they're");
  };
  if (process.env.AXE_DIR) for (const [name, view] of [['light, on a desk', { width: 1280 }], ['dark, on a desk', { width: 1280, dark: true }], ['light, on a phone', { width: 390, height: 844, touch: true }], ['dark, on a phone', { width: 390, height: 844, touch: true, dark: true }]]) cases[`axe finds nothing on any screen, dialog or kind of activity: ${name}`] = async () => {
    const found = new Set();
    const reply = { text: JSON.stringify({ praise: 'Clear.', corrected: "I'm 22.", natural: "I'm 22 years old.", fixes: [{ mine: 'I have 22 years.', fix: "I'm 22.", why: 'Idade usa be.', tag: 'idade', kind: 'error' }, { mine: 'nice', fix: 'great', why: 'Mais natural.', tag: 'estilo', kind: 'style' }], retry: '' }) };
    {
      const page = await screen({ ...view, claude: { reply } });
      // Addresses of pages start with # too, and axe takes the ones out of view for skip links. Only the real one counts.
      const check = async where => {
        if (!await page.evaluate(() => !!window.axe)) await page.addScriptTag({ path: path.join(process.env.AXE_DIR, 'axe.min.js') });
        const bad = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations'], preload: false }).then(r => r.violations.flatMap(v => v.nodes.filter(n => v.id !== 'skip-link' || n.html.includes('class="skip"')).map(n => `${v.id}: ${n.html.slice(0, 90)}`))));
        bad.forEach(b => found.add(`${where} ${view.width}: ${b}`));
      };
      const step = async name => { const list = page.locator('.rail'); if (!await list.evaluate(d => d.open) && view.touch) await list.locator('> summary').click(); await list.locator('button', { hasText: name }).click(); await page.waitForTimeout(40); };
      await page.go('aula');
      const met = new Set();
      for (const s of ['Grammar', 'Vocabulary', 'PDF Exercises', 'Listening', 'Speaking', 'Pronunciation', 'Shadowing', 'Reading', 'Writing', 'Translation', 'Thinking', 'Review', 'Final Assessment']) {
        await step(s);
        for (let k = 0; k < 14; k++) {
          const a = await current(page), kind = `${a.kind ?? a.step} ${a.q?.k ?? ''}`.trim();
          if (!met.has(kind)) {
            met.add(kind);
            await check(kind);
            if (a.kind === 'question' && s !== 'Final Assessment') { if (a.q.k === 'pick') await page.locator('.option').nth(a.options.findIndex(o => o !== a.q.options[0])).click(); else await press(page, 'Pista'); await check(`${kind}, wrong`); }
          }
          if (a.end) break;
          const on = page.locator('.stage .foot .btn.main:visible');
          if (await on.count()) await on.click(); else await press(page, 'Pular por enquanto');
          await page.waitForTimeout(20);
        }
      }
      await step('Writing');
      await page.locator('.stage textarea').first().fill('I have 22 years.');
      await press(page, 'Corrigir');
      await page.waitForSelector('text=Sugestão de estilo');
      await check('correction');
      await page.locator('.cmd textarea').fill('Why?');
      await page.locator('.cmd textarea').press('Enter');
      await page.waitForSelector('.side .bubble:not(.me)');
      await check('side question');
      await page.keyboard.press('Escape');
      await page.locator('.cmd button').first().click();
      await check('commands');
      await page.getByRole('button', { name: /FINALIZAR/ }).click();
      await check('register');
      await page.keyboard.press('Escape');
      for (const r of ['mapa', ...GUIDE, 'progresso', 'caderno', 'ajustes']) { await page.go(r); await page.waitForTimeout(250); await check(r); }
      await page.keyboard.press('/');
      await page.locator('.dialog input').fill('por que');
      await page.waitForSelector('.dialog .found a');
      await check('search');
      await page.keyboard.press('Escape');
      await onMap(page, 'g002');
      await check('unit');
    }
    assert.deepEqual([...found], []);
  };

  const only = process.argv[2];
  let failed = 0;
  for (let tries = 0; tries < 50; tries++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  // A few at a time: with all of them at once, the first pages take longer to load than a case waits.
  const queue = Object.entries(cases).filter(([n]) => !only || n.includes(only));
  await Promise.all(Array.from({ length: 6 }, async () => { for (let next; (next = queue.shift());) { const [name, fn] = next, t = Date.now();
    const pages = [];
    try { await opened.run(pages, fn); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${String(e.message).split('\n').slice(0, 14).join('\n     ')}\n     ${(e.stack ?? '').split('\n').filter(l => l.includes('e2e.cjs')).slice(0, 2).join(' ')}`);
      for (const p of pages) console.log(`     on ${p.url().split('/').at(-1) || 'the first page'}: ${(await p.locator('main').innerText({ timeout: 1000 }).catch(() => 'nothing')).replace(/\s+/g, ' ').slice(0, 900)}`); }
  } }));
  if (log.length) { failed++; console.log(`FAIL errors in the page\n     ${[...new Set(log)].slice(0, 12).join('\n     ')}`); }
  await browser.close();
  server.kill();
  process.exit(failed ? 1 : 0);
}
run();
