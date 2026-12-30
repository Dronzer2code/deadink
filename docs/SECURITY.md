# SECURITY.md: DeadInk threat model and permitted claims

## PURPOSE

States what DeadInk protects against, what it does not, and what an agent MAY and MUST NOT claim in the UI, README, video or slides. Numbers marked MEASURED come from simulation with made-up records (`docs/engine-reference/`). Formats and algorithms are in `docs/TRD.md` and `docs/COPY_SPEC.md`. External facts and their sources are in `docs/RESEARCH.md`.

## ACTORS

| Actor | Can do | Cannot do |
|---|---|---|
| Outside attacker (ransomware) | Read, encrypt or erase the whole office store | Reach Copies on phones, Receipts in Pockets, or the Auditor kit |
| Dishonest office | Edit or delete Books, sign new Receipts and Copies, choose what to show the auditor | Change Receipts and Copies already handed out |
| Member | Hold, forward, lose or show Receipts and Copies | Open any locked entry, even their own; check the office's signature |
| Mail or messaging provider | Keep, scan or lose a Copy that a member sends | Open its entries |
| Auditor | Lock Books, read restored entries | Sign receipts for the office |

Trusted: the Auditor kit, the browser, and the office software at the moment a Receipt or Copy is made.

## THREATS

| Id | Threat | Result | Evidence |
|---|---|---|---|
| T1 | One entry edited | Located and restored from one later receipt | MEASURED 600 of 600 |
| T2 | Entries deleted | Restored; up to 6 per Receipt, or all that one Copy holds | MEASURED 5 with 1 receipt 150 of 150; 20 with 4 receipts 150 of 150 |
| T3 | Whole database erased | **One Copy:** every entry up to its count. **Paper only:** about 30% of Receipts | One Copy: MEASURED, test E22: every entry back in 156 of 156 runs, of which one with 100,000 entries. Paper: MEASURED with the shipped engine, 400 entries, 3,000 runs: mean 99%, worst 86%. The source brief's smaller test saw a worst run of 94% |
| T4 | False receipt, garbled content, valid signature, among 3 | Never accepted | MEASURED 300 of 300: about 200 `CONTRADICTION`, about 100 `NEED_MORE_RECEIPTS` |
| T5 | Office alters hundreds of entries so the changes cancel out in a receipt it knows will be audited | Fooled the six blocks alone. Closed by the Fingerprint. A Copy is not affected, because it holds each entry and not a blend | MEASURED: 600 entries, 1 known receipt, about 240 altered: 5 of 5 read as balanced without the Fingerprint; the Fingerprint differed in 5 of 5 |
| T6 | False receipt carefully built from altered books, among 3 | See below | MEASURED 260 of 300 flagged as two versions or contradiction; 40 of 300 accepted on the word of that one receipt |
| T7 | Office tampers with its receipt software and later receipts carry the altered entry | Old and new receipts disagree. Shown as `TWO_VERSIONS`, or refused as `CONTRADICTION` above 30 loaded Receipts or when a Copy is loaded. If only new evidence is loaded, not detected | MEASURED with the shipped engine: 900 of 900 (test E17) |
| T8 | Deposit taken with a handwritten receipt, or never entered | Not detected | By design. Members must ask for the moving code or a printed Receipt |
| T9 | Entry altered before any later customer gets a proof | Only the victim's own Receipt or Copy shows it. The Copy already holds the new entry | By design |
| T10 | Office closes and renumbers its books after a deletion | Not handled by the MVP. The prototype located it from one receipt in 60 of 60 | Later work |
| T11 | Auditor kit stolen, lost, or held by an auditor who works with the office | **Weightier since the phone copy.** Stolen: every entry on every phone can be opened, and Copies cannot be recalled. Lost: every Copy and Receipt becomes useless for restoring. Colluding: no protection | Keep the kit offline with a second copy in another place. Splitting the key is later work and SHOULD come before any pilot |
| T12 | Someone reads another member's Receipt or Copy | Receipt: sees that member's own payment only. Copy: sees the number of entries and the time, no payment | Own entry is plaintext on paper by design |
| T13 | Office software is changed and hands out altered Copies with a valid signature | They contradict earlier Copies and Receipts: `CONTRADICTION`. If every loaded proof is from after the change, not detected | Tests E25 and E26: pass |
| T14 | Old Copy | Restores up to its own last entry only. Later entries are missing, and the screen says up to which entry it goes | By design. Members SHOULD save a new Copy after each payment |
| T15 | A member's phone is lost, stolen or cleared | One Copy fewer. A finder sees locked entries only. If all phones with recent Copies are lost, recent entries fall back to paper | Many phones hold the same Book. Advise saving a file |
| T16 | A Copy is sent by email or messaging | The provider and the recipient keep a locked Copy. It is a cloud, chosen by the member | The entries stay locked; T11 applies to these Copies too |
| T17 | A bystander films the moving code | Gets the same locked Copy as the customer | By design. The code shows no plaintext entry; the Counter shows the member's payment beside it |
| T18 | Thief copies the office's current key once and later obtains a newer Copy | Can open entries recorded after the theft, because later keys follow from it. Earlier entries stay locked | From the ratchet in `docs/TRD.md`. Remedy: open a new Book after a break-in |
| T19 | Broken, altered or mixed frames, files or GIFs | Wrong length, id or signature: rejected. A frame with false data can spoil a transfer, never the Audit | Tests T3 and E26: pass |

### T6 in detail

When only one receipt covers an entry, DeadInk is comparing one signed paper with the office's books. Mathematics cannot say which is true. Both documents come from the office, so the disagreement itself is the finding.

- The UI MUST show how many Receipts and Copies cover each finding. The same limit applies when a single Copy is the only evidence.
- With one covering receipt the wording MUST be "1 receipt covers this entry", not "proved".
- Audits SHOULD use at least three proofs, chosen by the auditor, from different customers and dates, including one old and one recent Copy.

This narrows a line in the source brief ("refused as contradictory in 300 of 300"). Garbled receipts were never accepted, though about a third ended in "add another receipt". Carefully built ones can be accepted.

## CLAIMS

MAY say:

- "One saved phone copy brings back every entry up to the moment it was saved." Add "simulated" to any figure.
- "No cloud is needed. The copy travels by light, from the screen to the phone's camera."
- "The phone holds the copy but cannot read it."
- "If you email it, your mail provider stores a locked copy."
- "One later paper receipt is enough to find and restore a single edited entry, in simulation."
- "Records are encrypted before they are blended, so a receipt does not show anyone else's details."
- "The maths is standard. Spreading coded pieces of the register across paper receipts is the new part." Use the exact novelty wording in `docs/RESEARCH.md`.
- "Results are simulated, using made-up records."
- "Only the auditor's key opens the records." The auditor's lock is built and tested. In the demo the auditor's key sits in the same browser, so the UI and README MUST add that.

MUST NOT say:

- That one paper Receipt brings back a wiped Book.
- "No cloud" about a Copy sent by email or messaging. "Nothing ever leaves the phone."
- That animated QR codes, or encrypted backups on customers' devices, are new or invented here (`docs/RESEARCH.md`, section F).
- "Everything comes back" without "up to the moment it was saved".
- "Works on every phone", or any real transfer time, until tests S6 to S11 are recorded.
- "Safe for people with epilepsy".
- "Safe forever": entries on phones stay locked only as long as the auditor's key stays secret.
- "Unhackable", "tamper-proof", "proves who did it", "guaranteed recovery", "one receipt always catches a change".
- "On its own a block reveals nothing." The protection comes from the encryption. The first few receipts blend so few entries that the encrypted entries can be separated.
- "Worst run 94%". Larger tests went lower. Say "about 99% on average, 86% in the worst of 3,000 simulated runs".
- "Refused as contradictory in 300 of 300". Say "never accepted in 300 simulated tests".
- Any paper-only recovery promise below 30% of Receipts. MEASURED at 20%: mean 96%, worst 64% in 300 runs; the source brief saw a worst run of 43%.
- "Any customer can check the books alone." The check needs the Auditor kit, so it happens on the auditor's screen with the customer's Receipt or Copy.
- That the Nagpur accused is guilty. Say "accused".
- That DeadInk replaces backups. Say "do that too". The Copy is a backup; the difference is who holds it.

## PRIVACY

- Receipts carry encrypted data about other members. A Copy carries all of it, on every customer's phone, and cannot be recalled or erased. Whether that is still personal data under Indian law is covered in `docs/RESEARCH.md`. Real personal data MUST NOT be used before legal advice.
- The demo MUST use made-up people only and say so on screen.
- Receipt payloads and frames stay after `#` in the link, so the host never receives them. The app itself MUST NOT send Receipts, Copies, images or entries anywhere. Share hands a file to the device's own menu after the member presses it.
- The screen MUST say beside Share that email stores the locked copy with the mail provider.

## SAFETY NOTE: FLASHING

Not a security threat. The moving code changes a high-contrast pattern 5 to 15 times a second. WCAG 2.3.1 allows at most three flashes a second unless the flashing is small or faint enough; whether single modules changing count as such is UNTESTED. Required: the warning beside the code, Pause, a file as the alternative, and 2 frames a second at the start under reduced motion. A GIF cannot follow these settings: it always plays at 10 frames a second.

## IMPLEMENTATION RULES

- Compare signatures and tags with library functions, not string equality on user-visible text.
- MUST NOT log keys, entries or payloads to the console in a production build.
- Set a Content Security Policy that allows only the app's own origin, plus `wasm-unsafe-eval` for the QR decoder.
- The ATTACK button MUST act only on the `office` store. The screen MUST state that phone copies, paper receipts and the auditor kit are kept elsewhere, so the demo does not look staged.
