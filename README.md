# archyTos — Theory of Structures study labs (KTU B.Arch, 2021 scheme)

**Live:** https://creez-studio.github.io/archyTos/ · If it helps you study, please ⭐ star this repo.

Two interactive study apps with the same layout and theme, switchable from the top bar of either app:

| | Course | Live | Folder |
|---|---|---|---|
| **TOS 03** | AET201 Theory of Structures III — indeterminate analysis | `/tos3/` | `site/tos3/` |
| **TOS 05** | AET301 Theory of Structures V — steel (IS 800:2007) and timber (IS 883:1994) design | `/tos5/` | `site/tos5/` |

The landing page (`site/index.html`) links both. Everything is static HTML/CSS/JS: no build step, no dependencies.

## Run locally

```bash
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000.

## TOS 05 (AET301) — what is inside

- **Learn** — 33 theory cards, each taught by a 3-D lesson (`js/iso.js` axonometric renderer, `js/lessons.js`): one plain-language sentence at a time, revealed word by word while the model moves (bolts shearing, plates tearing, blocks tearing out, columns buckling, beams twisting, flitched sections transforming). The matching exam-note line lights up as each sentence plays, and every formula has a card saying where it comes from and what each symbol means in everyday words.
- **Lab** — five interactive labs with guided missions: bolt value, angle tie failure modes, column buckling curves, beam design checks, timber column classes.
- **Practice** — 17 question generators covering every numerical family in the six AET301 papers (Dec 2023 – May 2026). Load the exact past-paper numbers or fresh random numbers; *Show me how* opens an animated step-by-step solution with the reason for every step. Wrong answers are diagnosed (missing 1.5 load factor, √3, 0.7 throat, γ<sub>m</sub>, units …).
- **Theory questions** — every Part A question asked so far, each with its own 3-D lesson (the sketch to draw), synced notes and a model answer.
- **Past papers** — all six papers mapped by question family, with one-tap *Solve* for every numerical.
- **Mock exam** — KTU pattern (5 × 4 + 5 × 8 = 60 marks, 3 h), auto-marked Part B.
- **Codes** — every constant and table value the app uses, with its source and clause.

### Codes and data

- Syllabus: KTU B.Arch 2021 scheme, AET301 (`docs/AET301-syllabus.txt`). Permitted in the exam: IS 800:2007, SP 6(1):1964, IS 883:1994.
- Steel: IS 800:2007 limit state design (γ<sub>m0</sub> 1.10, γ<sub>m1</sub> 1.25, γ<sub>mb</sub> 1.25, γ<sub>mw</sub> 1.25/1.50; buckling curves a–d; Tables 2, 4–7, 10–12, 19, 21; cl 6, 7.1, 7.4, 7.5.1.2, 8.2.1, 8.4, 8.7, 10). Sections ISMB, ISHB, ISA from SP 6(1):1964; areas checked against plate geometry.
- Timber: IS 883:1994 Table 1 rows for Sal (M.P.), Teak (U.P.), Deodar (H.P.) and Table 3 group limits (A/B/C), read directly from the published standard; cl 7.5 (beams: K₆ form factor, H = 3V/2bD with V = W/2(1 − 2D/L), bearing, L/240 deflection) and cl 7.6.1 (short / intermediate / long columns).
- K₈: IS 883:1994 prints K₈ = 0.584√(E/f<sub>c∥</sub>); most textbooks use 0.702 (which makes the column formulas continuous). The app uses the printed value and accepts both; for every past paper both give the same section.
- Design choices (stated inside every solution): e = 1.5d₀ and p = 2.5d rounded up to 5 mm; largest permitted whole-mm fillet weld; slab base with equal projections (≥ 25 mm) rounded to 10 mm; lightest SP 6 section that passes every check; missing data assumed as KTU allows and marked "assumed" in the question.

### Accuracy

```bash
python3 tools/tos5_verify.py
```

An independent Python implementation of the same IS clauses recomputes every past-paper answer and compares it with the app (`tools/tos5_answers.json`, exported from the browser with `copy(JSON.stringify(__exportAnswers()))`), plus textbook reference values (M20 grade 4.6 bolt in single shear = 45.3 kN, ISMB 400 pin-ended 3.8 m ≈ 600 kN, fillet weld f<sub>wd</sub> = 189.4 N/mm²) and table geometry. 87/87 checks pass; the Pages workflow runs it before every deploy.

## TOS 03 (AET201)

Moved here from `creez-studio/Washington-DC` (`dist/tos/`), unchanged apart from the TOS 03 ⇄ TOS 05 switch. Its finite-element verifier is `tools/tos3-verify.js` (`node tools/tos3-verify.js`).

## Publishing

GitHub Pages deploys `site/` through `.github/workflows/pages.yml`.

The loading screen (`site/assets/splash.js`) animates the Archy TOS logo once per browser session; add `?splash` to any URL to replay it. Animations play by default (also when the computer has "reduce motion" on); the header button turns them off (`site/assets/motion.js`).

Made by a student. Not a substitute for class notes or the codes themselves.
