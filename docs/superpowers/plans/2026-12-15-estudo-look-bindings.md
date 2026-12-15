# Rental Attendant Study Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private, phone-first study page in English with Portuguese help, covering the whole LOOK 2026/27 binding manual. It includes a release-setting calculator, practice exams and flashcards.

**Architecture:** The source lives in `estudo-look-bindings/site/`:
- vanilla JS ES modules;
- content kept as data modules (lessons, glossary, exams, chart);
- pure logic modules (release, quiz, srs, store) with unit tests;
- one `app.js` for the UI.

esbuild bundles everything into a single self-contained `dist/index.html`. That file is published as a private claude-artifacts page.

**Tech Stack:**
- Node 22, `node:test`;
- esbuild (dev dependency);
- Playwright (preinstalled) for the smoke test;
- inline SVG illustrations;
- Tesseract OCR plus zoomed crops for transcription.

**Spec:** `docs/superpowers/specs/2026-12-15-estudo-look-bindings-design.md`

## Global Constraints

- Site text is in English. Portuguese help appears on demand in three ways:
  - tap an underlined term for its meaning;
  - a **PT** button on every paragraph shows its translation;
  - a searchable glossary, English ↔ Portuguese.
- Every number comes from the photos in `estudo-look-bindings/fotos/` and is checked against a zoomed crop. If a value is unreadable, show `Check the manual, p.X` instead.
- No LOOK/Rossignol logos, and nothing that looks official. Each lesson shows `Manual p.X`, and the footer says it is a personal study guide.
- The focus is Rental. Content that only applies to Retail carries a `Retail` tag.
- Rental review: 20 questions; pass with 17 or more; questions 8–18 must all be correct.
- Retail review: 23 questions; pass with 20 or more; questions 12–17 must all be correct.
- Release chart rules (p.70):
  - The weight code and the height code may differ. Use the one nearer the top of the chart.
  - Type II moves down 1 row; type III moves down 2.
  - Age ≥ 50 or ≤ 9 moves up 1 row.
  - A skier under 48 lb moves at most 1 row in total.
  - An empty cell means moving across the same row to the nearest value.
  - Inspection range = the values one row above and below the reference. In-use range = the values two rows above and below.
- One HTML file, under 2 MB, usable at a width of 360 px.

## Review Focus

1. A weight or height exactly on a range edge, or entered in kg/cm, must give the same code as the printed chart. Test: `release.test.mjs › boundaries`.
2. When weight and height give different codes, the one nearer the top wins. Test: `release.test.mjs › picks top code`.
3. A skier under 48 lb who is type III and aged ≤ 9 still moves only 1 row. Test: `release.test.mjs › light skier cap`.
4. For an empty cell, move across to the nearest value. A sole length outside every column shows "outside the chart" and does not crash. Test: `release.test.mjs › empty cell / out of range`.
5. If storage is blocked (private mode or the artifact sandbox), the site still works and keeps progress in memory. Test: `store.test.mjs › falls back`.

---

### Task 1: Transcription

**Files:**
- Create: `estudo-look-bindings/transcricao/ocr/*.txt` (raw OCR, already generated)
- Create: `estudo-look-bindings/transcricao/capitulos.md` (chapter → pages map, from the p.2 contents page)
- Create: `estudo-look-bindings/transcricao/p70-71-tabela.md`, with:
  - every row: code, weight lb/kg, height ft-in/cm, twist Nm, forward lean Nm;
  - indicator values per sole-length column;
  - the p.70 worked example.
- Create: `estudo-look-bindings/transcricao/provas.md`: every Rental and Retail question with its options, as printed.

- [ ] Step 1: Read the contents page (p.2) OCR and write `capitulos.md`.
- [ ] Step 2: Transcribe the p.71 chart from zoomed crops of `foto-45-p71.jpg`, one band of rows at a time.
- [ ] Step 3: Transcribe pp.80–81 from zoomed crops.
- [ ] Step 4: Commit.

### Task 2: Release logic

**Files:**
- Create: `site/package.json`, `site/src/content/chart.js`, `site/src/lib/release.js`, `site/test/release.test.mjs`

**Interfaces:**
- Produces:
  - `CHART = { rows: [{code, lb:[min,max], kg:[min,max], heightIn:[min,max]|null, twist, fwd, ind:[...per column]}], cols: [{label, min, max}] }`
  - `codeFromWeight(lb) -> code`
  - `codeFromHeight(inches) -> code|null`
  - `computeSetting({lb, inches, age, pref, bsl}) -> { steps:[{n, title, detail}], baseCode, finalCode, indicator:{value, col, shifted}|null, twist, fwd, inspection:{twist:[lo,hi], fwd:[lo,hi]}, inUse:{twist:[lo,hi], fwd:[lo,hi]}, error?:string }`

- [ ] Step 1: Write the failing tests. They use the p.70 worked example: final code H gives twist 31; inspection twist 27–37; in-use twist 23–43. Add the five Review Focus cases above, using values from `p70-71-tabela.md`.
- [ ] Step 2: Run `node --test test/` and expect FAIL.
- [ ] Step 3: Implement `chart.js` (transcribed data) and `release.js`.
- [ ] Step 4: Run `node --test test/` and expect PASS.
- [ ] Step 5: Commit.

### Task 3: Quiz, spaced repetition, storage

**Files:**
- Create: `site/src/lib/quiz.js`, `site/src/lib/srs.js`, `site/src/lib/store.js`, `site/test/quiz.test.mjs`, `site/test/store.test.mjs`

**Interfaces:**
- `scoreExam(exam, answers) -> {correct, total, passed, criticalMissed:number[]}`. `passed = correct >= exam.passMin && criticalMissed.length === 0`.
- `review(card, ok, nowMs) -> card`. Leitner boxes 1–5 with intervals [0,1,3,7,14] days: a correct answer moves up one box; a wrong one goes back to box 1.
- `dueCards(cards, nowMs) -> card[]`.
- `store.get(key, fallback)` / `store.set(key, value)`. These never throw and keep values in memory when storage is unavailable.

- [ ] Step 1: Write the failing tests. `scoreExam` cases: 17/20 with all of 8–18 right passes; 19/20 with Q10 wrong fails; 16/20 fails. Add the Leitner moves and the storage fallback.
- [ ] Step 2: Implement. Run `node --test test/` and expect PASS.
- [ ] Step 3: Commit.

### Task 4: Content

**Files:**
- Create: `site/src/content/glossary.js`, `site/src/content/lessons.js`, `site/src/content/exams.js`, `site/test/content.test.mjs`

**Interfaces:**
- Lesson: `{id, chapter, title, pages:number[], tag:'rental'|'retail'|'both', summary:{en,pt}, blocks:[{type:'p'|'tip'|'warn', en, pt} | {type:'figure', fig, caption:{en,pt}} | {type:'table', caption:{en,pt}, head, rows}], checks:[{q:{en,pt}, options, answer, why:{en,pt}}]}`
- Term: `{en, pt, def:{en,pt}}`
- Exam: `{id, title, passMin, critical:number[], questions:[{n, q, options, answer, why:{en,pt}, page}]}`

- [ ] Step 1: Write the failing content tests:
  - every block has both `en` and `pt`;
  - every check and exam answer is a valid option index;
  - the Rental exam has 20 questions with critical 8–18; the Retail exam has 23 with critical 12–17;
  - every lesson cites at least one page;
  - each calculation answer in the exams equals the `computeSetting` result.
- [ ] Step 2: Write glossary, lessons (manual order, from `transcricao/`) and exams. Run the tests and expect PASS.
- [ ] Step 3: Commit.

### Task 5: Illustrations

**Files:**
- Create: `site/src/figures.js`, which exports `FIGS = {name: () => svgString}`. Figures:
  - bindingOverview, toePiece, heelPiece, brake, afd;
  - bslMeasure, indicatorWindow, forwardPressure;
  - soleNorms, releaseModes, inspectionRange.

- [ ] Step 1: Draw each figure in SVG with English labels; add the PT label to the caption. Test: `content.test.mjs` checks that every `figure.fig` exists in `FIGS`.
- [ ] Step 2: Commit.

### Task 6: Interface

**Files:**
- Create: `site/src/index.html`, `site/src/styles.css`, `site/src/app.js`, `site/build.mjs`

- [ ] Step 1: Read the claude-artifacts guide topics `pages` and `design`, and call `describe_capabilities` (storage). Load the ui-ux-pro-max, frontend-design and dataviz skills.
- [ ] Step 2: Build the hash routes `#/home`, `#/learn`, `#/learn/<id>`, `#/calc`, `#/practice/<mode>`, `#/glossary`. Add a bottom tab bar on phones.
  - Terms are auto-linked, longest match first, and show a PT popover.
  - Each paragraph has a PT toggle.
  - The calculator highlights the chart row and column.
  - Practice covers calculation drills, both exams and the flashcards.
- [ ] Step 3: `node build.mjs` writes `dist/index.html`. Commit.

### Task 7: End-to-end check

**Files:**
- Create: `site/test/smoke.mjs` (Playwright, 390×844)

- [ ] Step 1: The script opens `dist/index.html` and checks:
  - the home page renders;
  - a lesson opens and a term popover shows Portuguese;
  - the PT toggle reveals a translation;
  - the calculator gives the p.70 example result;
  - a Rental mock exam can be answered and scored;
  - there are zero console errors.
  It also saves screenshots.
- [ ] Step 2: Run `node test/smoke.mjs` and expect `ALL OK`. Look at the screenshots and fix layout issues. Commit.

### Task 8: Publish

- [ ] Step 1: Publish `dist/index.html` with `publish_files` as a new private artifact, titled "Rental Attendant Study Guide — LOOK Bindings 2026/27".
- [ ] Step 2: Run verification-before-completion: re-run all tests, and check that the live page renders with `read_artifact`. Send the user the link.
