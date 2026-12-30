# TEST_PLAN.md: DeadInk acceptance tests

## PURPOSE

Defines what must pass before DeadInk is demonstrated or submitted. Expected numbers come from the planning prototype in `docs/engine-reference/`, which reproduced the source brief's results. Formats are in `docs/TRD.md` and `docs/COPY_SPEC.md`; screens and visual checks in `docs/DESIGN.md`.

## RESULTS SO FAR, 29 December 2026

| Set | Result |
|---|---|
| Engine, E1 to E21 and formats | 46 of 46 pass |
| Flow, offline, accessibility, printing, simulated camera, in Chromium at 1440 and 390 px | 32 of 32 pass |
| WebKit (Safari's engine) | NOT RUN. The browser download did not finish. Run `npx playwright install webkit`, then `npm run test:e2e` |
| Real phones, S1 to S5 | NOT RUN. Needs a person and an HTTPS address |
| Contrast of text over pictures | Estimated only. Automated checks cannot measure it |

The table above is from before the phone copy was added. This one replaces it:

| Set, after the phone copy | Result |
|---|---|
| Engine, all tests, E1 to E26, formats and large Books | 75 of 75 pass, 30 December 2026. In the first full run E17 failed once. Likely cause, not proven for that run: the test data can "alter" an amount to the value it already had. 40,500 further audits showed no failure. The data was corrected, the pass condition was not changed |
| Largest Book tested | 100,000 entries. The limit of 120,000 is enforced, but a full Book of that size was not audited |
| Transfer, T1 to T8 | 37 of 37 pass |
| Flow, offline, accessibility, printing, simulated cameras, in Chromium at 1440 and 390 px | 51 of 51 pass. WebKit NOT RUN |
| Real phones, S1 to S11 | NOT RUN. Needs people, phones and an HTTPS address |

Speed with 100,000 entries in Chromium on the planning laptop, one run: add them 1.9 s, one more deposit with its Copy 0.3 s, rebuild from the 4 MB file 1.4 s. Phones: UNKNOWN.

## ENGINE TESTS (Vitest)

Books of 400 made-up entries unless stated. E1 to E21 use paper Receipts only. Randomised tests MUST print their seed so a failure can be repeated.

| Id | Test | Runs | Pass condition | Prototype | Source brief |
|---|---|---|---|---|---|
| E1 | One entry edited, 1 later receipt | 600 | All located and restored exactly | 600 | 600 of 600 |
| E2 | Books untouched, 1 receipt | 600 | All `BALANCED` | 600 | 0 false alarms in 600 |
| E3 | 5 deleted, 1 receipt | 150 | All restored | 150 | 150 of 150 |
| E4 | 20 deleted, 4 receipts | 150 | All restored | 150 | 150 of 150 |
| E5 | Garbled false receipt with valid signature, among 3 | 300 | None accepted, nothing restored | 300 (about 200 `CONTRADICTION`, 100 `NEED_MORE_RECEIPTS`) | 300 of 300 "refused as contradictory" |
| E6 | Full wipe, 30% of receipts | 300 | Mean ≥ 98.5% and zero wrong entries. Record the worst; do not gate on it | mean 99%, worst 87.5% in about 3,200 runs. Shipped engine: 99.0%, 86.0% in 3,000 | about 99%, worst 94% |
| E7 | Full wipe, 20% of receipts | 300 | Zero wrong entries. Record mean and worst | 96.4%, 64.0% | worst 43% |
| E8 | 2 and 3 edited, 1 receipt | 300 each | All restored | 300, 300 | not tested |
| E9 | 5 and 8 edited, 1 receipt | 300 each | `NEED_MORE_RECEIPTS`, never a wrong answer | 300, 300 | not tested |
| E10 | 2 edited and 2 deleted, 2 receipts | 200 | All restored | 200 | not tested |
| E11 | Cancelling edits, 600 entries, 1 known receipt | 5 | Never `BALANCED` | needs the Fingerprint | not tested |
| E12 | Demo set: ten receipts by the TRD rule, N = 31, 36, 40, 50, 60 | 40 each | Full rebuild every time | 40 each | "tested beforehand" |
| E13 | Edit Books, then issue more receipts, audit old and new together | 100 | Original restored, because blocks come from the locked log | 100 | not tested |
| E14 | Changed entry's own receipt loaded, alone and with later ones | 100 each | `CHANGED`, never `BALANCED` | 100 each | not tested |
| E15 | Demo wipe, adding the ten receipts one at a time | 100 | `REBUILT` at every step, partial then 36 of 36, no wrong entry | pass | not tested |
| E16 | 8 deleted, 1 receipt | 100 | `NEED_MORE_RECEIPTS` | pass | not tested |
| E17 | Victim's receipt plus 2 later receipts that carry an altered entry | 100 | `TWO_VERSIONS` with the signed original on the older side. Altered value never shown as the original | pass | not tested |
| E18 | The forged receipt cases listed in `docs/TRD.md` | 50 each | `CONTRADICTION` | 150 of 150 each | not tested |
| E19 | 12 to 129 edited, 10 receipts, 400 entries | 40 | `NEED_MORE_RECEIPTS`, never `CONTRADICTION` | found while building | not tested |
| E20 | 10 to 29 edited of 36, ten chosen receipts | 40 | All restored | found while building | not tested |
| E21 | Honest receipts, 2 edited and 1 deleted | 100 | `CHANGED`, never `TWO_VERSIONS` | found while building | not tested |

E6 runs as six files of 50, so each file accepts a mean of 98% or more; the 300 runs together must reach 98.5%.

Copies (`docs/COPY_SPEC.md`):

| Id | Test | Runs | Pass condition | Result |
|---|---|---|---|---|
| E22 | Full wipe, 1 Copy, Books of 1, 36, 400, 10,000 and 100,000 entries | 10, 100, 40, 5, 1 | `REBUILT`, recovered = total = count, every entry exact; untouched Books `BALANCED` | pass, all runs |
| E23 | Edits and deletions, one to hundreds, in Books of 400 and 10,000, 1 Copy; a change to any single field | several sets | `CHANGED` with every original exact and nothing else reported | pass, all runs |
| E24 | A Copy made after a secret edit of Books | repeated | The Copy still carries the original | pass, all runs |
| E25 | A Copy with later Receipts; with Receipts that agree; older than a deletion; too many changes beyond it | repeated | What the Copy holds is restored; nothing is claimed about the rest | pass, all runs |
| E26 | One bit flipped in every byte of a Copy; cut, padded, foreign, wrong Book; signed but wrong inside; the same Copy twice; two histories; Copy against Receipt | each case | Refused with the right reason, or `CONTRADICTION`. Nothing restored | pass, all cases |

The locked log and Copies made with the faster library MUST be byte-identical to those made with Web Crypto, and match `test-vectors.json`.

Unit tests: GF(256) inverse and distributivity over all values; entry encode and decode round trip, including a Devanagari label and the largest amount; every value in `docs/engine-reference/test-vectors.json` matches exactly; payload of the wrong length, version, `bookId` or signature is rejected with the right reason; the same receipt scanned twice counts once.

Rule for every test: a wrong restored value is a release blocker, even once.

Run E1 to E26 as separate files so Vitest runs them in parallel. The prototype ran the whole set in about a minute.

## TRANSFER TESTS (Vitest, `tests/transfer/`)

T numbers here are tests. T numbers in `docs/SECURITY.md` are threats.

| Id | Test | Pass condition | Result |
|---|---|---|---|
| T1 | Split and rebuild Copies of 1.6 KB, 16 KB, 400 KB and 4 MB, any start point, shuffled, with duplicates | Identical bytes; 1 to 64 chunks per segment | pass |
| T2 | Lose 30% and 60% of frames at random; any K of 256 symbols, repair symbols alone too | Identical bytes; record frames needed | pass. 4 MB needs 3,339 pictures without loss, 5,617 at 30%, 10,559 at 60% |
| T3 | Noise, wrong lengths and fields, another Copy starting midway, false data under a good header | `ignored` or `restarted`; `finish()` never returns a wrong Copy | pass |
| T4 | Frame to link to QR picture to decoder, for chunk sizes 300, 800 and 1,200, clean and with blur and noise | All pictures read | pass, all read. Tilt and JPEG not tested here |
| T5 | GIF of 36, 400 and 10,000 entries: make, load, rebuild. Damaged, huge and foreign GIFs | Identical bytes; bad files end quickly without an error | pass. 81 KB, 348 KB, 5.0 MB. 100,000 entries: about 49 MB, an estimate |
| T6 | Copy files: binary, text, text with changed line ends, other files | Round trip identical; others give null | pass |
| T7 | Chunk size on a phone 390 px wide | At least 3 CSS px per module | pass. 900 bytes in a 358 px box |
| T8 | Share: supported, closed by the user, not supported | `shared`, `cancelled`, `unsupported`; no crash | pass, with a stand-in for the browser function. Real sharing NOT RUN |

## SCAN TESTS

Synthetic (automated): encode, degrade with blur, tilt, noise and JPEG, decode with zxing-wasm. Pass: 20 of 20 at 3 px per module.

Real phones (a person must do this). Still code:

| Id | Test | Pass | Result |
|---|---|---|---|
| S1 | Phone camera app opens the still code from the print page on a laptop screen | 2 different phones, 5 of 5 tries each | pending |
| S2 | Laptop webcam reads the still code from paper or a phone screen on `/audit` | 5 of 5 within 5 seconds | pending |
| S3 | Phone reads a printed QR, 44.5 mm wide | 5 of 5 | pending |
| S4 | Same print, folded once and flattened | 4 of 5 | pending |
| S5 | Screenshot of a receipt loaded as an image | 5 of 5 | pending |

Animated code. Record phone model, browser, speed setting and seconds for every try:

| Id | Test | Pass | Result |
|---|---|---|---|
| S6 | Phone films the Counter's moving code, 36 entries, normal speed | 2 different phones, 5 of 5 within 10 s | pending |
| S7 | The same, 10,000 entries | 2 phones, 3 of 3. Record the time against 35 s calculated | pending |
| S8 | The same, 100,000 entries | 1 of 1. Record the time against 5.6 minutes calculated, battery and heat | pending |
| S9 | Laptop webcam on `/audit` films the code played by a phone's `/copy`, 36 entries | 2 phones, 5 of 5 within 20 s | pending |
| S10 | Phone's normal camera app points at the moving code | Opens `/copy` in 5 of 5 | pending |
| S11 | File and GIF sent by two mail apps and one messaging app, opened on another device | File: exact in all. GIF: record which apps shrink or freeze it | pending |

If S6 or S9 fails: slow speed first; then a larger code; then a smaller chunk size. The file and share ways MUST keep working in every case.

If S1 or S2 fails on the still code: first enlarge the code; then use level L (version 14, 73×73 modules); last, split the receipt into two codes. MUST NOT reduce six blocks to fewer, because the published results depend on six.

## FLOW TESTS (Playwright, Chromium and WebKit, 1440 px and 390 px)

1. Fresh start: 30 seeded entries. Deposit ₹5,000 becomes entry 31 and shows the moving code. No still code is on the screen.
2. "Add five customers" brings the Book to 36.
3. Edit entry 31 to ₹500. Audit with one later paper receipt shows "Entry 31 was changed. Original: ₹5,000."
4. Delete entry 31 instead. Audit restores it.
5. ATTACK empties the Books. Counter is disabled until "Start again". Ten receipts rebuild 36 of 36.
6. A forged receipt is refused and nothing is restored.
7. Camera permission denied: image upload still completes the audit.
8. Reload at every step keeps state. Demo reset returns to step 1.
9. Network off after first load: steps 1 to 6 still work on the same device.
10. No request leaves the app's origin during the whole run.
11. Print opens `/receipt#…` in a new tab with the still code.
12. ATTACK, then one saved Copy file on `/audit`: "31 of 31 entries rebuilt from 1 phone copy." Put back; Books match.
13. The same from a saved GIF, and through a simulated camera filming the moving code.
14. After ATTACK, one paper receipt: the partial result says what one paper receipt can do, and offers the phone copy.
15. `/copy`: collect a Copy, reload, still there; "Show it to the auditor" plays it; remove it.
16. A damaged Copy and a Copy of an earlier Book are refused with the right text.
17. Add 10,000 entries, ATTACK, one Copy: 10,030 of 10,030. Books pages stay usable.

## VISUAL AND ACCESSIBILITY TESTS

- Compare each landing section with the matching crop in `docs/design-reference/` using the checklist in `docs/DESIGN.md`.
- No console errors. Keyboard can reach and operate everything. Reduced motion is honoured.
- QR codes, still and animated: dark on pure white with a 4-module border, in every theme and in print.
- Moving code: warning visible without scrolling away from the code at 1440 and 390 px, Pause works by keyboard, and playback starts at 2 frames per second under reduced motion.
- Flash analysis of a screen recording at 5, 10 and 15 frames per second with a tool such as PEAT: pending. Until it passes, MUST NOT claim that WCAG 2.3.1 is met.

## HUMAN TRIAL (by 10 January, from the source brief)

20 people deposit, keep a phone copy or a paper receipt, and take part in one audit. Record: scans that worked first time, time per scan, how many chose paper and why, and whether people could explain the result in their own words. Use made-up names and amounts only.
