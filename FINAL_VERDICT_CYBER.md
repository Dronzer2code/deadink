# Final verdict: cyberattack ideas

29 December 2026. All three are pure software, with no AI, SaaS or Web3. The demo needs only a laptop and a phone.

## Submit this one: EverySlip

> **Every receipt secretly carries a piece of everyone else's record. Delete one person's deposit, and a stranger's receipt brings it back.**

| Place by votes | Idea | AI-industry judge | Investor | Skeptic | Average |
|---|---|---|---|---|---|
| 1 | Which Copy | 74 | 71 | 73 | 72.7 |
| 2 | **EverySlip** (earlier version) | 70 | 72 | 69 | 70.3 |
| 3 | Common Thread | 65 | 67 | 62 | 64.7 |

**Why I recommend second place.** The investor and the skeptic separately suggested the same change: protect people from a dishonest office, not only from hackers. The skeptic estimated that would lift it to about 76. I then tested that version and it did better than either expected. **The judges have not scored the new version**, and the fourth judge was stopped to finish quickly.

---

# 1. EverySlip

**Track:** Cybersecurity (or FinTech)

### Opening (20 seconds)
> "On Christmas Eve, ransomware locked the database behind Bengaluru's rooftop-solar applications. In Nagpur, the head of a savings society is accused of giving people receipts and leaving the money out of the books. In both cases ordinary people depend on one database they can't see. We put the backup somewhere no hacker and no crooked manager can reach: in everyone's pocket."

### Who it helps
Kamala (a made-up example) sells vegetables and saves ₹500 a week at a local credit society. One day her balance is wrong. Today it is her word against the computer.

With EverySlip, any customer who paid in after her can scan their own receipt. The screen shows: **"Entry 17 was changed. Original amount: ₹5,000."**

### The problem
- **24 December 2026:** the server and database for BESCOM's rooftop-solar applications were encrypted. [Report 1](https://otecosystem.com/bescom-cyberattack-solar-portal-ransomware), [report 2](https://www.nationpress.com/business/ransomware-hits-bescom-solar-portal). It isn't known whether backups survived.
- **Backups get attacked too:** 94% of ransomware victims said attackers went for their backups, and 57% of those attempts worked. [Sophos survey, 2024](https://www.sophos.com/en-us/blog/the-impact-of-compromised-backups-on-ransomware-outcomes)
- **Insiders do it as well:** a Nagpur society president is accused of leaving about ₹54 lakh of deposits out of the books. [Report](https://www.nagpurtoday.in/nagpur-cooperative-society-president-deposit-fraud/)

### How it works
1. Each receipt shows your own payment. Its QR code also holds six small blocks.
2. Each block is a mathematical blend of the **locked** records before yours. On its own it reveals nothing about anyone.
3. To check the books, put the office's records into the equations on one receipt. If they don't balance, something was changed.
4. The way they fail to balance shows **which entry** changed and **what it used to say**.

It uses the same family of maths that lets a scratched CD keep playing.

### Test results
Simulated, using made-up records of realistic size:

| What happened | Receipts needed | Result |
|---|---|---|
| 1 entry secretly edited among 400 | **1** | Found and restored in 600 of 600 tests |
| 5 entries deleted | **1** | All restored in 150 of 150 |
| 20 entries deleted | 4 | All restored in 150 of 150 |
| Books not touched | 1 | No false alarms in 600 checks |
| One false receipt that still has a valid signature, among 3 | 3 | Refused as contradictory in 300 of 300 |
| **Everything wiped by ransomware** | 30% of all receipts | About 99% rebuilt, worst run 94% |

At 20% of receipts, a full wipe is risky: one run rebuilt only 43%. Don't promise recovery below 30%.

### What is new
- Paper QR backups already exist, such as [qr-backup](https://github.com/za3k/qr-backup), but the owner keeps them. The maths is standard too, so say so.
- Searches by two agents found nobody spreading a register across receipts the public already holds.
- **A normal digital fingerprint only says "something changed". This says what changed, for whom, and by how much.**

### Live demo (75 seconds)
1. The judge opens a link, makes a ₹5,000 deposit and gets a receipt on their phone. Five more made-up customers pay in after them.
2. **The judge plays the crooked manager** and changes the deposit to ₹500, or deletes it.
3. We scan **one stranger's receipt**. Screen: "Entry 31 was changed. Original: ₹5,000."
4. We press **ATTACK** and the whole database is wiped. Ten receipts bring the register back.
5. We show a forged receipt. Refused.

- **Backup plan:** load receipt images instead of scanning, then a recording.
- For step 4, use a set of ten receipts you tested beforehand, and say so.

### Business model

| | |
|---|---|
| **Who pays** | Federations, auditors and government departments that oversee savings societies |
| **What they buy** | A "member audit day": collect some receipts, check the books, print the differences |
| **Price** | ₹15,000 to ₹25,000 per audit, plus ₹10,000 set-up per office |
| **Example** | 100 societies, two audits a year at ₹20,000 = **₹40 lakh a year** |
| **First customer** | One credit society federation, with a free pilot of 200 receipts |
| **Later** | Relief registers, admission desks, chit funds |

It is paid per audit and works offline, so it isn't SaaS. These prices are estimates and no customer has been contacted.

### Build plan
- **By 2 January:**
  - Day 1: move the engine to JavaScript.
  - Day 2: deposit page and QR receipt.
  - Day 3: audit screen, with edit, delete and attack buttons.
  - Day 4: video, slides and README.
- **By 10 January:** add the auditor's lock, printed receipts, and a trial with 20 people.

**Tools:** JavaScript, the browser's built-in encryption, and an open-source QR library. No server is needed.

### Hard questions

| Question | Honest answer |
|---|---|
| "Why not just make a backup?" | "Do that too. But a crooked office controls its own backup. It doesn't control ten thousand pockets." |
| "Why not blockchain?" | "This works on paper, offline, with no network to trust. It also gives the original entry back." |
| "What if the office never records the deposit?" | "If the receipt came from our software, later receipts still carry it. A handwritten receipt gets around us, so members must ask for the QR one." |
| "Can someone read my records from a receipt?" | "No. Records are locked, and only the outside auditor holds the key." |
| "Why no AI?" | "A missing deposit has to be proved, not predicted." |

### Still open
- The auditor-only lock is designed but not built.
- The newest entries aren't protected until a later customer gets a receipt.
- If the office tampers with the receipt software itself, only the victim's own receipt shows it.
- Scanning the dense QR code hasn't been tested on real phones. Test this first.
- Get legal advice before using real personal data.

---

# 2. Which Copy

> **A thief emails you 25 of your customers. It works out which of your old files they match, and how old the stolen copy is.**

- **Who it helps:** a small business that gets a 2 am ransom email and doesn't know what was taken.
- **How it works:** customer details keep changing, so the leaked rows fit some of your old monthly files and not others.
- **Real-data test:** on public shop listings it had never seen, its answers were right 93% of the time (216 of 232). It says "cannot tell" about 7 times in 10.
- **Demo:** the judge secretly picks a month on their phone, and the screen narrows it to a range.
- **Business:** about ₹60,000 per signed report, sold to cyber-forensics firms.
- **Weak spots:** a careful person with a spreadsheet does as well when only one copy leaked, and [PenLink](https://www.penlink.com/360-use-cases/breach-source-identification/) sells something close.
- **Never say** "this is when they stole it". It dates the copy, not the theft.

**This is your backup.** It is the only one of the three proven on real data.

# 3. Common Thread

> **People who got the same scam call find the one company they all share, without showing each other their lists.**

- **Good:** a strong human story, and judges can join in.
- **Problem:** one dishonest phone could make it name any company they chose, every time. With the wrong comparison group it accused an innocent company in up to a third of tests.
- **Verdict:** don't submit it.

---

# Before you submit
1. Ask contact@beyondtomorrowsummit.com whether the deadline is **2 or 10 January**.
2. Test one QR receipt on two phones today.
3. Always call the results **simulated**.
4. Say "accused" for the Nagpur case. It has not been proved in this research.
