# TEST_PLAN.md: DeadInk acceptance tests

## PURPOSE

Defines what must pass before DeadInk is demonstrated or submitted. Expected numbers come from the planning prototype in `docs/engine-reference/`, which reproduced the source brief's results. Formats are in `docs/TRD.md`; screens and visual checks in `docs/DESIGN.md`.

## RESULTS SO FAR, 29 December 2026

| Set | Result |
|---|---|
| Engine, E1 to E21 and formats | 46 of 46 pass |
| Flow, offline, accessibility, printing, simulated camera, in Chromium at 1440 and 390 px | 32 of 32 pass |
| WebKit (Safari's engine) | NOT RUN. The browser download did not finish. Run `npx playwright install webkit`, then `npm run test:e2e` |
| Real phones, S1 to S5 | NOT RUN. Needs a person and an HTTPS address |
| Contrast of text over pictures | Estimated only. Automated checks cannot measure it |

## ENGINE TESTS (Vitest)

Books of 400 made-up entries unless stated. Randomised tests MUST print their seed so a failure can be repeated.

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

Unit tests: GF(256) inverse and distributivity over all values; entry encode and decode round trip, including a Devanagari label and the largest amount; every value in `docs/engine-reference/test-vectors.json` matches exactly; payload of the wrong length, version, `bookId` or signature is rejected with the right reason; the same receipt scanned twice counts once.

Rule for every test: a wrong restored value is a release blocker, even once.

Run E1 to E21 as separate files so Vitest runs them in parallel. The prototype ran the whole set in about a minute.

## SCAN TESTS

Synthetic (automated): encode, degrade with blur, tilt, noise and JPEG, decode with zxing-wasm. Pass: 20 of 20 at 3 px per module.

Real phones (a person must do this, first task of the build):

| Id | Test | Pass |
|---|---|---|
| S1 | Phone camera app opens the receipt QR from a laptop screen | 2 different phones, 5 of 5 tries each |
| S2 | Laptop webcam reads the QR from a phone screen on `/audit` | 5 of 5 within 5 seconds |
| S3 | Phone reads a printed QR, 44.5 mm wide | 5 of 5 |
| S4 | Same print, folded once and flattened | 4 of 5 |
| S5 | Screenshot of a receipt loaded as an image | 5 of 5 |

If S1 or S2 fails: first enlarge the code; then use level L (version 14, 73×73 modules); last, split the receipt into two codes. MUST NOT reduce six blocks to fewer, because the published results depend on six.

## FLOW TESTS (Playwright, Chromium and WebKit, 1440 px and 390 px)

1. Fresh start: 30 seeded entries. Deposit ₹5,000 becomes entry 31 and shows a receipt.
2. "Add five customers" brings the Book to 36.
3. Edit entry 31 to ₹500. Audit with one later receipt shows "Entry 31 was changed. Original: ₹5,000."
4. Delete entry 31 instead. Audit restores it.
5. ATTACK empties the Books. Counter is disabled until "Start again". Ten receipts rebuild 36 of 36.
6. A forged receipt is refused and nothing is restored.
7. Camera permission denied: image upload still completes the audit.
8. Reload at every step keeps state. Demo reset returns to step 1.
9. Network off after first load: steps 1 to 6 still work on the same device.
10. No request leaves the app's origin during the whole run.

## VISUAL AND ACCESSIBILITY TESTS

- Compare each landing section with the matching crop in `docs/design-reference/` using the checklist in `docs/DESIGN.md`.
- No console errors. Keyboard can reach and operate everything. Reduced motion is honoured.
- QR code: dark on pure white with a 4-module border, in every theme and in print.

## HUMAN TRIAL (by 10 January, from the source brief)

20 people deposit, keep a receipt and take part in one audit. Record: scans that worked first time, time per scan, and whether people could explain the result in their own words. Use made-up names and amounts only.
