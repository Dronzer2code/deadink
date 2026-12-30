# MVP.md: DeadInk minimum version

## PURPOSE

Fixes the smallest version of DeadInk that can be shown and submitted, and what waits. Requirement numbers refer to `docs/PRD.md`. Order of work is in `docs/BUILD_PLAN.md`.

## TARGET

Complete by 2 January 2027 (source brief). Second stage complete by 9 January 2027 IST, one day before the published end of submissions.

## IN THE MVP

| Area | Included | Requirements |
|---|---|---|
| Engine | Entry, lock, six Blocks, Fingerprint, signature, Audit with `BALANCED`, `CHANGED`, `REBUILT`, `NEED_MORE_RECEIPTS`, `CONTRADICTION` | F2, F3, F5 to F9, F11 |
| Counter | Deposit form, Animated code after every deposit, Save file, Share, Save GIF, Print, "Add five customers" | F1, F14, F15, F18 |
| Phone copy | `/copy`: collect, keep, play back to the auditor | F14 to F16 |
| Receipt | Opened by Print or from a printed code; shows own payment and the still QR code | F1 |
| Books | Table, edit, delete, ATTACK, demo reset | F10 |
| Audit | Camera, images, GIFs, Copy files, Pocket, "Take one phone copy", ten-receipt set, forged receipt cases, Verdicts | F4 to F9, F11 |
| Scale | Books up to 120,000 entries, bulk demo data, IndexedDB | F17 |
| Landing | All reference sections, DeadInk content | F12 |
| Delivery | HTTPS static host, README, demo video, slides | submission rules |

The lock is part of the MVP because the receipt format depends on it. The Copy uses the same locked entries, so it needs no new encryption. The phone copy was added to the MVP on 30 December 2026 by the user's decision; its state is in `docs/BUILD_PLAN.md`, step 8.

## SECOND STAGE, BY 9 JANUARY

1. Auditor's lock with an outside key pair (F13).
2. Printed receipts for 58 mm and 80 mm paper, and "Print differences" (F13).
3. Trial with 20 people.
4. `TWO_VERSIONS` Verdict.
5. Installable offline version.

## NOT INCLUDED

- Accounts, logins, roles, a server, sync between devices. A Copy is handed over by the customer; no device updates another.
- Sending email. The app hands the file to the phone's share menu; the customer chooses where it goes.
- NFC (rejected by the user).
- Merging several Copies into one, and updating an old Copy in place.
- Withdrawals, interest, loans. Only deposits and corrections.
- Languages other than English. Labels may contain Indian scripts.
- Closing and renumbering of books after a deletion.
- Splitting the auditor's key between people.
- Books above 120,000 entries. Paper-only rebuilds are tested to 1,500 entries.
- Any AI feature. The hackathon rubric mentions AI; the answer is prepared in `docs/DEMO.md`.

## CUT ORDER IF TIME RUNS OUT

Cut from the top. Never cut below the line.

1. Offline installation.
2. GIF export and GIF reading. Copy files stay.
3. `TWO_VERSIONS`.
4. Landing page motion.
5. The 100,000-entry demo aid (keep 10,000).
6. Forged receipt case 2 (keep the bad-signature case).
7. Camera scanning, if images and Copy files work.

---

Never cut: engine tests E1 to E7, E11, E12 and E14 to E26; the Copy file and the one-Copy rebuild; the flashing warning and Pause; the edit, delete and ATTACK flow; the word "simulated"; a tested recording of the demo.

## DEFINITION OF DONE

- [ ] Engine tests E1 to E26 and transfer tests T1 to T8 pass (`docs/TEST_PLAN.md`).
- [ ] The five steps in `docs/DEMO.md` work on the deployed site in 75 seconds.
- [ ] S1, S2, S6 and S9 pass on two phones.
- [ ] Every landing section passes the visual checklist in `docs/DESIGN.md`.
- [ ] No request leaves the app's own origin.
- [ ] No invented customer, number or logo anywhere.
- [ ] README lists limits, third-party components and use of AI tools.
