# MVP.md: DeadInk minimum version

## PURPOSE

Fixes the smallest version of DeadInk that can be shown and submitted, and what waits. Requirement numbers refer to `docs/PRD.md`. Order of work is in `docs/BUILD_PLAN.md`.

## TARGET

Complete by 2 January 2027 (source brief). Second stage complete by 9 January 2027 IST, one day before the published end of submissions.

## IN THE MVP

| Area | Included | Requirements |
|---|---|---|
| Engine | Entry, lock, six Blocks, Fingerprint, signature, Audit with `BALANCED`, `CHANGED`, `REBUILT`, `NEED_MORE_RECEIPTS`, `CONTRADICTION` | F2, F3, F5 to F9, F11 |
| Counter | Deposit form, receipt, "Add five customers" | F1 |
| Receipt | Opens from a QR link, shows own payment and QR code | F1 |
| Books | Table, edit, delete, ATTACK, demo reset | F10 |
| Audit | Camera, image upload, Pocket, ten-receipt set, forged receipt cases, Verdicts | F4 to F9, F11 |
| Landing | All reference sections, DeadInk content | F12 |
| Delivery | HTTPS static host, README, demo video, slides | submission rules |

The lock is part of the MVP because the receipt format depends on it. In the MVP its first key is created at random in the browser. The outside-auditor version comes in the second stage without changing the receipt format.

## SECOND STAGE, BY 9 JANUARY

1. Auditor's lock with an outside key pair (F13).
2. Printed receipts for 58 mm and 80 mm paper, and "Print differences" (F13).
3. Trial with 20 people.
4. `TWO_VERSIONS` Verdict.
5. Installable offline version.

## NOT INCLUDED

- Accounts, logins, roles, a server, sync between devices.
- Withdrawals, interest, loans. Only deposits and corrections.
- Languages other than English. Labels may contain Indian scripts.
- Closing and renumbering of books after a deletion.
- Splitting the auditor's key between people.
- Books above 1,500 entries.
- Any AI feature. The hackathon rubric mentions AI; the answer is prepared in `docs/DEMO.md`.

## CUT ORDER IF TIME RUNS OUT

Cut from the top. Never cut below the line.

1. Offline installation.
2. `TWO_VERSIONS`.
3. Landing page motion.
4. Forged receipt case 2 (keep the bad-signature case).
5. Camera scanning, if image upload works.

---

Never cut: engine tests E1 to E7, E11, E12 and E14 to E21; the edit, delete and ATTACK flow; the word "simulated"; a tested recording of the demo.

## DEFINITION OF DONE

- [ ] Engine tests E1 to E21 pass (`docs/TEST_PLAN.md`).
- [ ] The five steps in `docs/DEMO.md` work on the deployed site in 75 seconds.
- [ ] S1 and S2 scan tests pass on two phones.
- [ ] Every landing section passes the visual checklist in `docs/DESIGN.md`.
- [ ] No request leaves the app's own origin.
- [ ] No invented customer, number or logo anywhere.
- [ ] README lists limits, third-party components and use of AI tools.
