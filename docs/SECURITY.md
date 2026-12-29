# SECURITY.md: DeadInk threat model and permitted claims

## PURPOSE

States what DeadInk protects against, what it does not, and what an agent MAY and MUST NOT claim in the UI, README, video or slides. Numbers marked MEASURED come from simulation with made-up records (`docs/engine-reference/`). Formats and algorithms are in `docs/TRD.md`. External facts and their sources are in `docs/RESEARCH.md`.

## ACTORS

| Actor | Can do | Cannot do |
|---|---|---|
| Outside attacker (ransomware) | Read, encrypt or erase the whole office store | Reach receipts in Pockets or the Auditor kit |
| Dishonest office | Edit or delete Books, sign new receipts, choose what to show the auditor | Change receipts already handed out |
| Member | Hold and show receipts | Open anyone else's entry |
| Auditor | Lock Books, read restored entries | Sign receipts for the office |

Trusted: the Auditor kit, the browser, and the receipt software at the moment a receipt is issued.

## THREATS

| Id | Threat | Result | Evidence |
|---|---|---|---|
| T1 | One entry edited | Located and restored from one later receipt | MEASURED 600 of 600 |
| T2 | Entries deleted | Restored; up to 6 per receipt | MEASURED 5 with 1 receipt 150 of 150; 20 with 4 receipts 150 of 150 |
| T3 | Whole database erased | Rebuilt from about 30% of receipts | MEASURED with the shipped engine, 400 entries, 3,000 runs: mean 99%, worst 86%. The source brief's smaller test saw a worst run of 94% |
| T4 | False receipt, garbled content, valid signature, among 3 | Never accepted | MEASURED 300 of 300: about 200 `CONTRADICTION`, about 100 `NEED_MORE_RECEIPTS` |
| T5 | Office alters hundreds of entries so the changes cancel out in a receipt it knows will be audited | Fooled the six blocks alone. Closed by the Fingerprint | MEASURED: 600 entries, 1 known receipt, about 240 altered: 5 of 5 read as balanced without the Fingerprint; the Fingerprint differed in 5 of 5 |
| T6 | False receipt carefully built from altered books, among 3 | See below | MEASURED 260 of 300 flagged as two versions or contradiction; 40 of 300 accepted on the word of that one receipt |
| T7 | Office tampers with its receipt software and later receipts carry the altered entry | Old and new receipts disagree. Shown as `TWO_VERSIONS`, or refused as `CONTRADICTION` above 30 loaded receipts. If only new receipts are loaded, not detected | MEASURED with the shipped engine: 900 of 900 (test E17) |
| T8 | Deposit taken with a handwritten receipt, or never entered | Not detected | By design. Members must ask for the QR receipt |
| T9 | Entry altered before any later customer gets a receipt | Only the victim's own receipt shows it | By design |
| T10 | Office closes and renumbers its books after a deletion | Not handled by the MVP. The prototype located it from one receipt in 60 of 60 | Later work |
| T11 | Auditor kit stolen, lost, or held by an auditor who works with the office | Stolen: entries on collected receipts can be opened. Lost: nothing can be restored. Colluding: no protection | Keep the kit offline with a second copy. Splitting the key is later work |
| T12 | Someone reads another member's receipt | Sees that member's own payment only | Own entry is plaintext by design |

### T6 in detail

When only one receipt covers an entry, DeadInk is comparing one signed paper with the office's books. Mathematics cannot say which is true. Both documents come from the office, so the disagreement itself is the finding.

- The UI MUST show how many receipts cover each finding.
- With one covering receipt the wording MUST be "1 receipt covers this entry", not "proved".
- Audits SHOULD use at least three receipts, chosen by the auditor, including recent ones.

This narrows a line in the source brief ("refused as contradictory in 300 of 300"). Garbled receipts were never accepted, though about a third ended in "add another receipt". Carefully built ones can be accepted.

## CLAIMS

MAY say:

- "One later receipt is enough to find and restore a single edited entry, in simulation."
- "Records are encrypted before they are blended, so a receipt does not show anyone else's details."
- "The maths is standard. Spreading the register across receipts is the new part." Use the exact novelty wording in `docs/RESEARCH.md`.
- "Results are simulated, using made-up records."
- "Only the auditor's key opens the records." The auditor's lock is built and tested. In the demo the auditor's key sits in the same browser, so the UI and README MUST add that.

MUST NOT say:

- "Unhackable", "tamper-proof", "proves who did it", "guaranteed recovery", "one receipt always catches a change".
- "On its own a block reveals nothing." The protection comes from the encryption. The first few receipts blend so few entries that the encrypted entries can be separated.
- "Worst run 94%". Larger tests went lower. Say "about 99% on average, 86% in the worst of 3,000 simulated runs".
- "Refused as contradictory in 300 of 300". Say "never accepted in 300 simulated tests".
- Any recovery promise below 30% of receipts. MEASURED at 20%: mean 96%, worst 64% in 300 runs; the source brief saw a worst run of 43%.
- "Any customer can check the books alone." The check needs the Auditor kit, so it happens on the auditor's screen with the customer's receipt.
- That the Nagpur accused is guilty. Say "accused".
- That DeadInk replaces backups. Say "do that too".

## PRIVACY

- Receipts carry encrypted data about other members. Whether that is still personal data under Indian law is covered in `docs/RESEARCH.md`. Real personal data MUST NOT be used before legal advice.
- The demo MUST use made-up people only and say so on screen.
- The receipt payload stays after `#` in the link, so the host never receives it. The app MUST NOT send receipts, images or entries anywhere.

## IMPLEMENTATION RULES

- Compare signatures and tags with library functions, not string equality on user-visible text.
- MUST NOT log keys, entries or payloads to the console in a production build.
- Set a Content Security Policy that allows only the app's own origin, plus `wasm-unsafe-eval` for the QR decoder.
- The ATTACK button MUST act only on `deadink.office.v1`. The screen MUST state that receipts and the Auditor kit are kept elsewhere, so the demo does not look staged.
