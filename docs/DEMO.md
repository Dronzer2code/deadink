# DEMO.md: DeadInk demo, pitch and submission pack

## PURPOSE

Gives an agent everything needed to script the video, slides and live demo and to assemble the submission. Permitted wording: `docs/SECURITY.md` and `docs/RESEARCH.md`. Flows: `docs/PROCESS_FLOW.md`.

## SUBMISSION FACTS

| Item | Value |
|---|---|
| Event | Beyond Tomorrow Summit, Chapter 02 |
| Track | Cybersecurity |
| Register | On Unstop, before 23:59 IST on 1 January 2027. The listing's cutoff is stored as 2 January, 00:00 IST |
| Submit | By 9 January 2027 IST. Published end is 10 January, no timezone given |
| Upload | Slides, PPT format, 50 MB maximum |
| Required | Title and team, problem statement, solution overview, features, technology stack, source-code link, demo video, slides, screenshots |
| Live round | Shortlisted teams present online between 21 and 25 January 2027 |
| Team | 4 or fewer satisfies both published limits |
| Video length limit | UNRESOLVED. Working length: under 3 minutes |
| Rule on AI-assisted coding | UNRESOLVED. Disclose it in the README |

Rubric: Technical Implementation 25%, Innovation 20%, Relevance and Impact 20%, Feasibility 15%, User Experience 10%, Presentation 10%.

## OPENING (20 seconds)

"On Christmas Eve, ransomware locked the database behind Bengaluru's rooftop-solar applications. In Nagpur, the head of a savings society is accused of giving people receipts and leaving the money out of the books. In both cases people depended on records they could not see. We put the backup where neither a hacker nor a crooked manager can quietly change it: in everyone's pocket."

This keeps the source brief's opening with two phrases corrected: "one database they can't see" and "can reach" claimed more than the evidence supports.

## LIVE DEMO (75 seconds)

| Step | Action | Screen | Seconds |
|---|---|---|---|
| 1 | The judge deposits ₹5,000 and gets a receipt on their phone. Five made-up customers pay in after them | Receipt 31, then 36 entries | 20 |
| 2 | The judge plays the crooked manager and changes the deposit to ₹500, or deletes it | Books look normal | 10 |
| 3 | Scan one stranger's receipt | "Entry 31 was changed. Original: ₹5,000." | 15 |
| 4 | Press ATTACK. The database is wiped. Ten receipts bring it back | "36 of 36 entries rebuilt from 10 receipts." | 20 |
| 5 | Add a forged receipt to the ten | "These receipts contradict each other. Refused." | 10 |

Say at step 4: "This set of ten was chosen and tested beforehand." Ten random receipts usually do not rebuild everything.

The judge's own receipt (31) also exposes the change, but step 3 is stronger with a stranger's receipt (32 or later). Receipts 1 to 30 do not cover entry 31.

Before going live: demo reset, camera permission granted, screen brightness up, network checked.

Fallbacks, in order: load receipt images instead of scanning; use the Pocket; play the recording.

## VIDEO

1. Opening, 20 s. 2. Kamala's problem, labelled "made-up example", 15 s. 3. The five demo steps, 75 s. 4. How it works, one diagram, 20 s. 5. Simulated results, 15 s. 6. Who pays, and what is still open, 15 s. Total 160 s.

## SLIDES

1. DeadInk and the one sentence. 2. Two incidents, with sources. 3. Kamala. 4. How it works in four steps. 5. Live demo picture. 6. Simulated results. 7. What is new and what is not. 8. Threats covered and not covered. 9. Business model, marked as estimates. 10. Status, next steps, team.

## RESULTS TABLE FOR SLIDES

Always headed "Simulated, using made-up records". Use the numbers measured by the shipped engine once tests run. Until then:

| What happened | Receipts | Result |
|---|---|---|
| 1 entry edited among 400 | 1 | 600 of 600 found and restored |
| 5 entries deleted | 1 | 150 of 150 restored |
| 20 entries deleted | 4 | 150 of 150 restored |
| Books untouched | 1 | 0 false alarms in 600 |
| Everything wiped | 30% of all | About 99% rebuilt on average, 87.5% in the worst run |

## HARD QUESTIONS

| Question | Answer |
|---|---|
| Why not just make a backup? | "Do that too. But a crooked office controls its own backup. It doesn't control ten thousand pockets." |
| Why not blockchain? | "This works on paper, offline, with no network to trust. It also gives the original entry back." |
| The victim already has a receipt. Why this? | "Only if they notice, still have it and come forward. Here, a stranger who suspects nothing exposes the change." |
| The equations are linear. Can the office cheat them? | "We tried. With 600 entries and one receipt it knew about, altering about 240 entries fooled the blocks. So each receipt also carries a signed fingerprint, which caught it every time." |
| Can the office print two versions of history? | "Yes, if it tampers with our software. Then old and new receipts contradict each other, and both are signed by the office." |
| What if the deposit is never recorded? | "If the receipt came from our software, later receipts still carry it. A handwritten receipt gets around us, so members must ask for the QR one." |
| Can someone read my records from a receipt? | MVP: "Records are encrypted before they are blended, so a receipt does not show anyone else's details." After the auditor's lock is built, add: "Only the outside auditor holds the key." |
| Who brings back 30% of receipts? | "Catching a change needs one or a few. 30% is the emergency case." |
| Is this new? | Use the sentence under "WHAT IS NEW" in `docs/PRD.md`. Name Haber and Stornetta (1991) and Rivest and Smith's floating receipts (2007) before a judge does |
| Why no AI? | "A missing deposit has to be proved, not predicted." |

## SUBMISSION CHECKLIST

- [ ] Registered on Unstop (user, before 23:59 IST on 1 January).
- [ ] Public repository, README with set-up, limits, credits and AI-tool disclosure.
- [ ] Credits: Aceternity UI CloudShader, zxing-wasm, qrcode, the 1990 Metzner-Kapturowski technique, image sources.
- [ ] Live HTTPS link tested on two phones.
- [ ] Video, slides as PPT under 50 MB, screenshots.
- [ ] All links opened in a private window.
