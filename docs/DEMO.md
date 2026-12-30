# DEMO.md: DeadInk demo, pitch and submission pack

## PURPOSE

Gives an agent everything needed to script the video, slides and live demo and to assemble the submission. Permitted wording: `docs/SECURITY.md` and `docs/RESEARCH.md`. Existing video, slides and screenshots show the paper-only version and MUST be made again. Flows: `docs/PROCESS_FLOW.md`.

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

"On Christmas Eve, ransomware locked the database behind Bengaluru's rooftop-solar applications. In Nagpur, the head of a savings society is accused of giving people receipts and leaving the money out of the books. In both cases people depended on records they could not see. We put the backup where neither a hacker nor a crooked manager can quietly change it: on every customer's phone, and on paper for those without one."

This keeps the source brief's opening with two phrases corrected: "one database they can't see" and "can reach" claimed more than the evidence supports. The ending names the phone copy, added on 30 December.

## LIVE DEMO (75 seconds)

Prepare: "Start again", then "Add five customers", so the Book has 35 entries. Judge's phone unlocked, camera allowed on the laptop, brightness up, network checked. Ask whether anyone present is sensitive to flashing patterns. If yes, use the Copy file.

| Step | Action | Screen | Seconds |
|---|---|---|---|
| 1 | The judge deposits ₹5,000 as entry 36 and films the moving code with their own phone | Phone: "36 entries saved. They are locked." | 20 |
| 2 | Press ATTACK. The office database is wiped: books, locked log and keys | "0 entries left." | 8 |
| 3 | On `/audit`, the judge's phone plays its code to the laptop. Then "Put the register back" | "36 of 36 entries rebuilt from 1 phone copy." | 22 |
| 4 | "Not everyone has a smartphone." Clear the loaded copy. The judge plays the crooked manager and changes entry 31 from ₹600 to ₹60. Then "Take one paper receipt" | "Entry 31 was changed. Original: ₹600." | 17 |
| 5 | "Signed, but false" | "These contradict each other. Refused." | 8 |

- Step 3 is the strongest moment. Say: "One phone. No server, no internet between them, and the phone could not read a single entry."
- Step 4: the paper Receipt is the judge's own, number 36. It exposes a change to a stranger's entry. Say: "One paper receipt finds a change. It cannot bring back a wiped book alone." Paper covers entries 1 to 35 here.
- Paper-only rebuild, if asked: ATTACK, then "Collect ten receipts". Say: "This set of ten was chosen and tested beforehand." Ten random Receipts usually do not rebuild everything.
- Scale, if asked: "Add 100,000 entries" before the demo, never during it. Its Copy takes minutes to film, so show it with "Take one phone copy". Say so.
- The timing and the phone steps are UNTESTED on real devices (`docs/TEST_PLAN.md`, S6, S9). Rehearse before promising 75 seconds.

Fallbacks, in order: slow speed; the Copy file instead of the camera; "Take one phone copy", saying that it stands in for the judge's phone; the recording.

## VIDEO

1. Opening, 20 s. 2. Kamala's problem, labelled "made-up example", 15 s. 3. The five demo steps, 75 s. 4. How it works, one diagram: deposit, moving code, phone; paper Receipt beside it, 20 s. 5. Simulated results, 15 s. 6. Who pays, and what is still open, 15 s. Total 160 s.

## SLIDES

1. DeadInk and the one sentence. 2. Two incidents, with sources. 3. Kamala. 4. How it works: phone copy first, paper Receipt second. 5. Live demo picture: a phone filming the moving code. 6. Simulated results. 7. What is new and what is not. 8. Threats covered and not covered. 9. Business model, marked as estimates. 10. Status, next steps, team.

## RESULTS TABLE FOR SLIDES

Always headed "Simulated, using made-up records". Phone copy, from tests E22, E23 and E26:

| What happened | Phone copies | Result |
|---|---|---|
| Everything wiped, 1 to 10,000 entries | 1 | Every entry back, in 155 of 155 runs |
| One to hundreds of entries edited or deleted | 1 | All found and restored in every run |
| Everything wiped, 100,000 entries | 1 | Every entry back, 1 run |

Paper Receipts, measured before the phone copy was added:

| What happened | Receipts | Result |
|---|---|---|
| 1 entry edited among 400 | 1 | 600 of 600 found and restored |
| 5 entries deleted | 1 | 150 of 150 restored |
| 20 entries deleted | 4 | 150 of 150 restored |
| Books untouched | 1 | 0 false alarms in 600 |
| Everything wiped | 30% of all | 99% rebuilt on average, 86% in the worst of 3,000 runs |

## HARD QUESTIONS

| Question | Answer |
|---|---|
| Isn't this just a backup? | "It is a backup, with two differences. The office does not hold it, so it cannot quietly change or delete it. And it is signed, so when a phone and the books disagree, the auditor sees which entry and what it said." |
| Why not just make a normal backup? | "Do that too. But a crooked office controls its own backup. It doesn't control ten thousand phones." |
| Where is it stored? | "On the customer's phone. The QR code only carries it there. One printed QR code holds under 3 KB, and a book of 10,000 entries needs 400 KB." |
| What if phones are lost? | "Every customer who saves a copy has the same book, so one recent phone is enough. If only an old copy is left, you get everything up to its date. Paper receipts are the second line." |
| Is email a cloud? | "Yes. Email is optional. If you send your copy to yourself, your mail provider keeps it, locked. Filming the code or saving the file needs no cloud." |
| Everyone's records on everyone's phone? Privacy? | "They are locked with the auditor's key, and a customer cannot open even one. But copies cannot be recalled, so if that key ever leaks, every copy opens. That is why the key stays offline, why we want to split it, and why we use made-up data until a lawyer has looked at it." |
| Can the office hand out false copies? | "If it changes our software, yes. Then its new copies contradict the older ones people already hold, and all of them carry its signature." |
| Is the moving QR code new? | "No. Hardware wallets and several open-source tools use it. We use it so that a whole ledger leaves the office without a server." |
| Does it hold 100,000 entries? | Give the result of test E26. "Filming that many takes minutes; the file takes a moment." Real-phone time only from test S8 |
| Do flashing codes harm anyone? | "They can bother people with photosensitive epilepsy. There is a warning, a pause button, a slow mode, and a file instead." |
| Why not blockchain? | "This works on paper, offline, with no network to trust. It also gives the original entry back." |
| Why keep paper at all? | "Not everyone has a smartphone. One paper receipt still exposes a secret change to someone else's entry." |
| The victim already has a receipt. Why this? | "Only if they notice, still have it and come forward. Here, a stranger who suspects nothing exposes the change." |
| The equations are linear. Can the office cheat them? | "We tried. With 600 entries and one paper receipt it knew about, altering about 240 entries fooled the blocks. So each paper receipt also carries a signed fingerprint, which caught it every time." |
| Can the office print two versions of history? | "Yes, if it tampers with our software. Then old and new receipts contradict each other, and both are signed by the office." |
| What if the deposit is never recorded? | "If the receipt came from our software, later copies and receipts still carry it. A handwritten receipt gets around us, so members must ask for the code." |
| Can someone read my records from a phone copy or receipt? | "Records are encrypted before they are copied or blended, and only the auditor's key opens them. In this demo that key sits in the same browser." |
| Who brings back 30% of receipts? | "Nobody has to, as long as one person saved a phone copy. 30% is the paper-only emergency case." |
| Is this new? | Use the sentence under "WHAT IS NEW" in `docs/PRD.md`. Name Haber and Stornetta (1991), Rivest and Smith's floating receipts (2007), and US patent 12,066,902 on encrypted database backups held on users' devices (`docs/RESEARCH.md`, section F) before a judge does. Never call the phone copy new |
| Why no AI? | "A missing deposit has to be proved, not predicted." |

## SUBMISSION CHECKLIST

- [ ] Registered on Unstop (user, before 23:59 IST on 1 January).
- [ ] Public repository, README with set-up, limits, credits and AI-tool disclosure.
- [ ] Credits: Aceternity UI CloudShader, zxing-wasm, qrcode, omggif, noble libraries, the 1990 Metzner-Kapturowski technique, image sources.
- [ ] Live HTTPS link tested on two phones, including S6 and S9.
- [ ] Video starts with a flashing warning, or shows the moving code only slowly.
- [ ] Video, slides as PPT under 50 MB, screenshots.
- [ ] All links opened in a private window.
