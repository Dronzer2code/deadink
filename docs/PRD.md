# PRD.md: DeadInk product requirements

## PURPOSE

Defines what DeadInk is, who it is for and what it must do. Source of the idea: `FINAL_VERDICT_CYBER.md`, section "1. EverySlip". The product was renamed from EverySlip to **DeadInk**. One main feature was added on 30 December 2026, see "CHANGE FROM THE ORIGINAL IDEA". Every new file, screen and text MUST use "DeadInk".

| Document | Answers |
|---|---|
| `docs/PRD.md` | What and why |
| `docs/MVP.md` | What ships first, what is left out |
| `docs/TRD.md` | How it is built |
| `docs/COPY_SPEC.md` | The Copy and the Animated code. Authority for that feature |
| `docs/PROCESS_FLOW.md` | How each flow runs |
| `docs/DESIGN.md` | How it looks |
| `docs/SECURITY.md` | What it protects, what may be claimed |
| `docs/TEST_PLAN.md` | What must pass |
| `docs/DEMO.md` | Live demo, pitch, submission pack |
| `docs/RESEARCH.md` | Evidence, hackathon rules, prior art, legal context |
| `docs/BUILD_PLAN.md` | Order of work. A build agent starts there |

## ONE SENTENCE

Every receipt secretly carries a piece of everyone else's record. Delete one person's deposit, and a stranger's receipt brings it back.

Second sentence, for the phone copy: "One saved phone copy brings back every entry up to the moment it was saved."

## CHANGE FROM THE ORIGINAL IDEA (user's decision, 30 December 2026)

The original idea has paper receipts only. A paper Receipt carries six Blocks, so it brings back about six missing entries. One Receipt therefore cannot restore a wiped Book, and collecting about 30% of all Receipts is hard in practice. The user requires that one customer's saved copy brings back everything up to that moment, for Books of 10,000 to 100,000 entries, without a server.

A still QR code cannot do this: the largest holds 2,953 bytes, and a Copy of 10,000 entries has 400 KB. So the data lives on the customer's phone, and an Animated code carries it there.

| | Phone copy (Copy) | Paper Receipt |
|---|---|---|
| Role | Main protection | Backup for people without a smartphone |
| Holds | Every locked entry up to that moment, including the customer's own | The customer's own entry and six Blocks |
| One of them restores | Every entry it holds | Up to 6 deleted or 3 edited entries |
| Given | After every deposit | Only when the customer chooses Print |

User's decisions:

1. The Counter shows the Animated code after every deposit.
2. The still QR code appears only after Print.
3. All ways of saving stay available: phone camera, file, share, GIF, paper.
4. File size and transfer time do not matter.
5. NFC was rejected.
6. No cloud is required. Email is optional, and it is a cloud.

## PROBLEM

Ordinary people depend on records they cannot see, kept by one office.

- Ransomware: on 24 December 2026, according to BESCOM's police complaint, ransomware encrypted the server and database behind its rooftop-solar applications.
- Backups are attacked too: in a 2024 Sophos survey of 2,974 IT professionals whose organisations had been hit by ransomware, 94% said attackers went for the backups, and 57% of those attempts succeeded.
- Insiders: in Nagpur, the president of a credit society is accused of giving depositors receipts while leaving about ₹54 lakh out of the society's books. The case is under investigation.

Sources and exact permitted wording: `docs/RESEARCH.md`, section A.

## USERS

| User | Need |
|---|---|
| Member (example: Kamala, a made-up vegetable seller who saves ₹500 a week) | Proof that does not depend on the office's computer |
| Auditor of a credit society | To find which entry changed and what it said |
| Member without a smartphone | A printed Receipt that still helps the audit |
| Office clerk | To take a deposit and hand over proof with no extra steps |
| Buyer: federations, auditors, government departments that oversee societies | A "member audit day": collect receipts, check the books, print the differences |

## OBJECTIVE

1. Show live that one phone copy brings back a wiped register.
2. Show live that one paper Receipt exposes and restores a changed deposit of somebody else.
3. Win the Cybersecurity track of Beyond Tomorrow Summit, Chapter 02. FinTech is the alternative; one track per entry.

## FUNCTIONAL REQUIREMENTS

| Id | Requirement |
|---|---|
| F1 | The Counter MUST record a deposit, issue a Receipt for the member's own payment, and show the Animated code. The still QR code MUST appear only after Print. |
| F2 | The still QR code on a Receipt MUST hold six Blocks, each a blend of the locked entries before this one. |
| F3 | Entries MUST be locked (encrypted) before they are blended or copied. |
| F4 | The Audit MUST accept Receipts and Copies from the camera, images, GIFs and Copy files in one place. |
| F5 | The Audit MUST say which entry changed and what it originally said, from one later receipt, when one entry was edited. It MUST also say for whom (member number). |
| F6 | The Audit MUST restore deleted entries. |
| F7 | The Audit MUST rebuild an erased register from one Copy, up to the Copy's last entry, or from enough Receipts, and show progress. |
| F8 | The Audit MUST refuse Receipts and Copies that contradict each other, have a bad signature, or are damaged. |
| F9 | Untouched books MUST be reported as balanced. |
| F10 | The Books screen MUST let the judge edit an entry, delete an entry, and press ATTACK to erase everything. |
| F11 | Every finding MUST show how many Receipts and Copies cover it. |
| F12 | The landing page MUST explain DeadInk and lead to the demo. |
| F13 | By 10 January: the auditor's lock, printed receipts, and "Print differences". |
| F14 | After every deposit the Animated code MUST carry a complete, locked, signed Copy of the Book to the customer's phone. The transfer MUST need no reply from the phone and no network. |
| F15 | The customer MUST be able to save the Copy with the phone camera, as a file, by sharing, or as a GIF. |
| F16 | `/copy` MUST collect a Copy, keep it on the phone, and play it back to the auditor. |
| F17 | A Book MUST hold up to 120,000 entries. Demo aids MUST add 10,000 and 100,000 made-up entries. |
| F18 | Playback MUST offer speed, pause and a warning about flashing, and MUST start slowly under reduced motion. |

## QUALITY REQUIREMENTS

- Pure software. No AI, SaaS or Web3. No server. Runs on a laptop and a phone.
- Works offline on one device after the first load.
- A wrong restored value is never acceptable. When unsure, DeadInk asks for more evidence or refuses.
- The UI MUST match the reference design as specified in `docs/DESIGN.md`.
- Usable by keyboard, readable contrast, reduced motion honoured.

## CONSTRAINTS

- MUST NOT invent customers, testimonials, logos or user counts. No customer has been contacted.
- MUST call results "simulated".
- MUST NOT say that one paper Receipt restores a wiped Book. Only a Copy does.
- MUST NOT call copying by email "no cloud".
- MUST NOT use real personal data.
- Public wording MUST follow the claims lists in `docs/SECURITY.md` and `docs/RESEARCH.md`.

## WHAT IS NEW

"Linking receipts together, error-correcting codes, paper QR backups, animated QR transfer and encrypted backups on users' devices are all established. We have not found an earlier system that puts coded pieces of a whole register onto ordinary customers' receipts, so that receipts held by strangers can show which entry was changed, restore it, and help rebuild a wiped register."

MUST say "we have not found". MUST NOT say "first" or "nobody". The new part is the paper Receipt. The phone copy and the Animated code are the stronger protection, but MUST NOT be presented as new: `docs/RESEARCH.md`, section F.

## BUSINESS MODEL (estimates from the source brief, not validated)

- Price: ₹15,000 to ₹25,000 per audit, plus ₹10,000 set-up per office.
- Example: 100 societies, two audits a year at ₹20,000 = ₹40 lakh a year.
- First customer: one credit society federation, with a free pilot of 200 receipts.
- Later: relief registers, admission desks, chit funds.
- Fit with current practice: in Maharashtra, societies must arrange an audit at least once every co-operative year, and auditors can already ask members for passbooks and receipts. DeadInk improves that step.

## SUCCESS MEASURES

- Every engine test in `docs/TEST_PLAN.md` passes.
- The live demo completes in 75 seconds.
- Two different phones collect an Animated code, and scan a printed Receipt, first time.
- 20 people complete the trial by 10 January.

## CLARIFICATIONS OF THE SOURCE BRIEF

| Source brief | DeadInk plan | Reason |
|---|---|---|
| "Any customer … can scan their own receipt. The screen shows the original amount" | The customer's receipt is scanned on the auditor's Audit screen | The brief also says only the auditor holds the key. Both can be true only this way |
| Receipt holds six small blocks | Six Blocks plus a 16-byte Fingerprint | Testing showed that hundreds of coordinated edits can cancel out in a receipt the office knows will be audited. The Fingerprint stops it at no cost in QR size |
| "Refused as contradictory in 300 of 300" | A garbled false receipt was never accepted in 300 runs, but about 100 of those ended in "add another receipt". A carefully built one was accepted in 40 of 300 runs, when no other receipt covered the entry | Findings show how many receipts cover them |
| Full wipe at 30%: "worst run 94%" | Average confirmed at 99%. Worst run was 86% across 3,000 runs of the shipped engine | More runs find worse cases. Public text uses the lower number |
| One database wiped, many receipts needed | One Copy restores every entry up to its own moment | Added on 30 December 2026, see above |
| Every customer gets a paper receipt | The Animated code is shown first; paper on request | User's decision |
| "Ten receipts bring the register back" | Confirmed for ten chosen receipts and up to 60 entries. After a rebuild the office cannot take new deposits until the demo is reset | The attack destroys the office's keys too |

## UNRESOLVED

- Whether the organisers enforce 2 or 10 January. Working rule: register before 23:59 IST on 1 January, submit by 9 January.
- Name clearance for "DeadInk". No trade mark or name search has been done.
- Hero sky: exact match to the reference, or the readable version. The white headline has as little as 1.35:1 contrast in the exact version. Default: exact, as the user asked. `docs/DESIGN.md`, section 8, recommends the readable one.
- Legal position on encrypted data about other people. Needed before a pilot, not for the demo. The Copy makes it weightier: every phone holds all members' locked records.
- Transfer to real phones: UNTESTED.
- Whether the Animated code meets the flash limits in WCAG 2.3.1: UNTESTED.
