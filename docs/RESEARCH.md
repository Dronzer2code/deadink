# RESEARCH.md

## PURPOSE

External evidence base for DeadInk, researched on 29 December 2026. It tells a build, pitch or submission agent what is true, what may be said in public, what the hackathon requires, and which objections need an answer.

This file does not define the product, scope or architecture. The authoritative idea is `D:\Web\deadink\FINAL_VERDICT_CYBER.md`, section "1. EverySlip" and "Before you submit". "EverySlip" in that file is the old name of DeadInk.

## CONTEXT

DeadInk: each payment receipt carries a QR code with six small blocks. Each block is a linear blend, over a finite field, of the encrypted ledger records that came before it. An auditor puts the office's current records into the equations on receipts the public already holds. If they do not balance, the failure pattern shows which entry changed and what it originally said. With about 30% of receipts, a wiped ledger can be largely rebuilt (simulated). Target user: Indian co-operative credit societies. Threats: ransomware and a dishonest office.

## HOW TO USE THIS FILE

| Need | Go to |
|---|---|
| Dates, rubric, deliverables | B |
| A public sentence about an incident or statistic | A, then CLAIMS |
| Novelty wording | C |
| Customer, audit and privacy facts | D |
| Judge Q&A | E |
| Phone copy: capacity, prior art, flashing | F |
| Conflicts between the source file and the evidence | SOURCE FILE CORRECTIONS |

Evidence tags:

- `[R]` = raw text of the source was read directly.
- `[F]` = page was opened through an extraction tool, which returned the quotes. Re-check wording before printing it as a quotation.
- `[S]` = seen only in a search index, page not opened. MUST NOT be quoted in public until opened.
- `INFERENCE` = conclusion drawn here, not stated by a source.

---

## A. FACT-CHECK OF EXTERNAL CLAIMS

### A1. BESCOM ransomware, 24 December 2026: CONFIRMED, with attribution

| Point | Finding | Source |
|---|---|---|
| Date | 24 Dec 2026, between 3:00 and 3:30 pm, per BESCOM's police complaint | [otecosystem](https://otecosystem.com/bescom-cyberattack-solar-portal-ransomware) `[F]`, [nationpress](https://www.nationpress.com/business/ransomware-hits-bescom-solar-portal) `[F]` |
| What was hit | Files on the Distributed Solar Photovoltaic (DSPV) application server, including its MySQL 8.0 database | same two |
| Malware | "allegedly" LockBit 3.0. Attribution is not confirmed | nationpress `[F]` |
| Independent report | "The attackers are also suspected to have encrypted the MySQL 8.0 database containing important information." | [siasat](https://www.siasat.com/lockbit-suspected-in-bescom-cyberattack-pm-surya-ghar-services-hit-3609219/) `[F]` |
| Police case | FIR under sections 66 and 66(C), Information Technology Act 2000 | otecosystem, nationpress `[F]` |
| Backups | No report says whether backups existed or survived | all three `[F]` |
| Ransom | Note left on the desktop. Amount and payment not disclosed | all three `[F]` |
| Power supply | otecosystem reports no power-supply impact | otecosystem `[F]` |

Both links in the source file work and support the claim. "It isn't known whether backups survived" is correct.

Safe sentence: "On 24 December 2026, according to BESCOM's police complaint, ransomware encrypted the server and database behind its rooftop-solar applications."

MUST NOT say: that LockBit did it as a fact, that data was lost for good, that backups failed, or that the power grid was hit.

### A2. Sophos 2024 backup statistics: CONFIRMED, population needs stating

Source: [Sophos](https://www.sophos.com/en-us/blog/the-impact-of-compromised-backups-on-ransomware-outcomes) `[F]`

- "94% of organizations hit by ransomware in the past year said that the cybercriminals attempted to compromise their backups"
- "Across all sectors, 57% of backup compromise attempts were successful"
- Population: "2,974 IT/cybersecurity professionals" "whose organizations had been hit by ransomware in the last year", surveyed by Vanson Bourne "in early 2024".
- Energy, oil/gas and utilities had the highest success rate: 79%. This is the sector closest to BESCOM.
- Ransom payment: 67% of organisations with compromised backups paid, against 36% of those without.

Limits: self-reported, vendor-commissioned, about two and a half years old. The page did not state the countries. It is not a survey of Indian co-operatives.

Safe sentence: "In a 2024 Sophos survey of 2,974 IT professionals whose organisations had been hit by ransomware, 94% said attackers went for the backups, and 57% of those attempts succeeded."

MUST NOT say: "57% of victims lost their backups" (57% is a share of attempts) or "94% of all organisations".

### A3. Nagpur co-operative society case: CONFIRMED as an allegation, single source

Source: [Nagpur Today, 23 Nov 2026](https://www.nagpurtoday.in/nagpur-cooperative-society-president-deposit-fraud/) `[F]`

| Point | Finding |
|---|---|
| Accused's role | President of a women's co-operative credit society in Nagpur |
| Amount | ₹54,20,001 |
| Period | 2 Sep 2023 to 27 Feb 2026 |
| Mechanism | "issued receipts but allegedly failed to enter the corresponding amounts"; "without recording the transactions in the society's official books" |
| How it surfaced | Depositor complaints, then a trial audit by a Class-I accounts examiner of the co-operative department, who filed the complaint |
| Legal status | Case registered under sections 316(5) and 318(3), Bharatiya Nyaya Sanhita. "Further investigation is underway". No arrest reported. No finding of guilt |
| Corroboration | None found. A search for the society by name returned no second outlet |
| Receipt format (handwritten or computer) | UNKNOWN |

Safe sentence: "In Nagpur, the president of a credit society is accused of giving depositors receipts while leaving about ₹54 lakh out of the society's books. The case is under investigation."

MUST NOT: name the accused or the society in the pitch, say "stole" or "fraudster", or claim DeadInk would have prevented this case. DeadInk helps only when the receipt came from DeadInk software, and the receipt format here is UNKNOWN.

### A4. qr-backup: CONFIRMED

Source: [github.com/za3k/qr-backup](https://github.com/za3k/qr-backup) `[F]`

- "takes file(s), and outputs a "paper backup": a printable black-and-white pdf full of QR codes."
- "Automatic redundancy. Lose up to 30% of pages or QR codes safely."
- "3KB/page on default settings", optional password protection.
- "The restore process **does NOT require qr-backup**."

The page does not say who should keep the pages. "The owner keeps them" is an INFERENCE from its purpose. Licence: UNRESOLVED (not shown on the page). The project already combines paper, QR, redundancy and optional encryption, so none of those four alone is novel.

Safe sentence: "Paper QR backups such as qr-backup already exist. They print one owner's files for that owner to store."

---

## B. HACKATHON: BEYOND TOMORROW SUMMIT, CHAPTER 02

### B1. Deadline

The conflict is real and its origin is known: the Unstop listing contradicts itself.

| Source | Exact wording or value | Timezone |
|---|---|---|
| [Official site](https://beyondtomorrowsummit.com/) `[R]` | Registration: "17 Dec 2026 – 10 Jan 2027" | Not stated |
| Official site `[R]` | "The Next Chapter · 15 January 2027"; panel page: "The competition concludes on Jan 15, 2027." | Not stated |
| Official site `[R]` | Round 1 "25 DEC – 20 Jan 2027"; Round 2 "21 Jan – 25 Jan 2027"; finale "30 Jan 2027" | Not stated |
| [Unstop listing, description text](https://unstop.com/hackathons/beyond-tomorrow-summit-chapter-2-datanovathon-1874525) `[R]` | "Registration and Project Submission Dates: 17 December 2026 – 10 January 2027" | Not stated |
| Unstop listing, registration setting `[R]` | `end_regn_dt = 2027-01-02T00:00:00+05:30` | IST |
| Unstop listing, "Submission through Unstop" round `[R]` | 2026-12-25 10:51 to 2027-01-20 10:51, +05:30 | IST |
| Unstop listing, description text `[R]` | Round 1 "5 January – 20 January 2027" | Not stated |

Unstop values were read from its public data for listing 1874525: `https://unstop.com/api/public/competition/1874525`, last updated 24 December 2026.

Interpretation (INFERENCE):

- 2 January is the Unstop registration cutoff, and the stored time is 00:00 IST. Registration may therefore close at the end of 1 January, not the end of 2 January.
- 10 January is the published end of registration and project submission in both the official site and the Unstop description.
- 20 January is a platform upload setting that contradicts the published text. It MUST NOT be relied on.

Working rule until the organiser confirms:

1. The user MUST register on Unstop before 23:59 IST on 1 January 2027.
2. The final submission MUST be complete by 10 January 2027. Because no timezone is given, finish by 9 January IST.
3. Which date the organisers will enforce: UNRESOLVED. Only the user may contact contact@beyondtomorrowsummit.com. No agent has contacted anyone.

### B2. Where to submit

The site says participants apply "via the website, Devpost, Unstop, or HackerFestHub". `[R]`

- Unstop: listing found, above.
- Devpost, Chapter 02: NOT FOUND. Two Devpost pages (`beyond-tomorrow-summit.devpost.com`, `beyond-tomorrow-summit-30094.devpost.com`) returned HTTP 403 and search results date both to May/June 2026, which is Chapter 01 `[S]`. MUST NOT use their dates, prizes or rules.
- HackerFestHub: NOT FOUND. Devfolio: no listing surfaced.
- Chapter 01 pages also exist under `/chapter-01/` on the official site. MUST NOT mix them with Chapter 02.

### B3. Judging criteria (official site and Unstop agree) `[R]`

| Criterion | Weight | Sub-points published at [/evaluation-framework](https://beyondtomorrowsummit.com/evaluation-framework) |
|---|---|---|
| Technical Implementation | 25% | "Codebase is clean, well-structured, and documented." / "Proper use of modern AI models, APIs, and frameworks." / "Implementation handles edge cases and demonstrates robust architecture." / "Successful deployment and functioning prototype." |
| Innovation & Creativity | 20% | "Solves a problem in a novel or highly creative way." / "Leverages AI/ML capabilities beyond standard wrappers or generic prompts." / "Introduces a fresh perspective to existing domains (e.g., Finance, Health)." |
| Problem Relevance & Impact | 20% | "Addresses a real-world, pressing issue with clear societal or business value." / "Potential to significantly improve efficiency, accessibility, or outcomes." / "Target audience is clearly defined and deeply understood." |
| Feasibility & Scalability | 15% | "Business model or deployment strategy is logical and realistic." / "Architecture can handle increased load and broader user bases." / "Cost of running models/infrastructure is considered and optimized." |
| User Experience & Design | 10% | "Intuitive, user-friendly interface that requires minimal onboarding." / "Visual design is polished, cohesive, and professional." / "Accessibility standards are considered in the UI/UX." |
| Presentation & Future Potential | 10% | "Clear, concise, and compelling pitch demonstration." / "Ability to articulate the technical challenges faced and overcome." / "Strong vision for future features and iteration cycles." |

RISK: AI appears in the published sub-points of two criteria worth 45% together, and DeadInk deliberately uses no AI. The Cybersecurity track does not require AI ("Threat detection, security systems, privacy, and data protection."). MUST NOT add AI to the product because of this; the idea is fixed. The pitch SHOULD prepare the answer in the source file ("A missing deposit has to be proved, not predicted.") and maximise the non-AI sub-points: tests, edge cases, deployment, documentation, accessibility.

### B4. Deliverables

Unstop, "Mandatory Submission Requirements" `[R]`:

- "Project title and team details."
- "Clearly defined problem statement."
- "Project description and solution overview."
- "Explanation of key features and functionality."
- "Technology stack used."
- "GitHub repository or relevant source-code link."
- "Demo video showcasing the solution."
- "Presentation or pitch deck."
- "Screenshots or product images, wherever applicable."

Also: the Unstop upload field is "PPT of the project you created", maximum 50 MB `[R]`. "Teams must provide accurate project details and working links to their submissions." `[R]`

- Demo video length: UNRESOLVED (no limit published).
- Live link: not in the mandatory list, but the rubric rewards "Successful deployment and functioning prototype."
- Shortlisted teams MUST present live online between 21 and 25 January 2027 (site: Google Meet).

### B5. Rules, eligibility, prizes

- Team size: Unstop "1 to 5 members"; official site "Teams of 1–4" `[R]`. Conflict. A team of 4 or fewer satisfies both.
- Eligibility: students, professionals, researchers, developers, entrepreneurs, independents; any country `[R]`.
- Entry fee: Unstop marks the event as unpaid `[R]`.
- Tracks (9): Artificial Intelligence, Healthcare Tech, FinTech, Climate Tech, Smart Cities, Cybersecurity, Education Innovation, SpaceTech, Future of Work `[R]`. One track per entry ("Select one of the nine challenge tracks.").
- Pre-existing code: "All projects submitted must be original work created or substantially developed by the participating individual or team." and "Any third-party resources, datasets, APIs, or pre-existing components used must be appropriately acknowledged." `[R]`
- AI-assisted coding: no rule found on the site or Unstop. UNRESOLVED. Unstop allows "open-source technologies, publicly available APIs, frameworks, and development tools" `[R]`. The README SHOULD disclose AI assistance and list third-party components, including the Aceternity UI cloud shader if it is used.
- Prizes (Unstop): $1,000 and $500 `[R]`, third prize $250 `[F]`. The official site's Chapter 02 pages state no amounts `[R]`.
- Evaluation decisions "will be final" `[R]`.

---

## C. PRIOR ART AND NOVELTY

### C1. Verdict

The broad claim "nobody spreads a register across receipts the public already holds" is NOT SAFE as worded. Two of its parts are old:

- Putting other people's record data into your receipt or certificate: Haber and Stornetta, 1991.
- Giving the public copies of strangers' receipts to police an authority: Rivest and Smith, 2007.

No source was found that combines error-correcting blends of a whole register, carried on ordinary customer receipts, used both to locate and restore altered entries and to rebuild a wiped register. That is absence of evidence from a limited search, not proof. No professional patent search was done.

### C2. Closest three

| Prior art | What it already does | What DeadInk adds |
|---|---|---|
| **Linked time-stamping**, [Haber and Stornetta 1991](https://www.gwern.net/doc/bitcoin/1991-haber.pdf) (text read from [a mirror](https://www.staroceans.org/e-book/Haber_Stornetta.pdf)) `[R]` | Each client's signed certificate contains the ID and hash of the previous client's request; a variant links the previous k requests. The authority cannot backdate without breaking the chain | The certificate carries hashes, so it proves order and existence but cannot give back a lost or altered record. DeadInk blocks are blends of the records themselves, so they can restore content |
| **Floating receipts and Twin**, [Rivest and Smith 2007](https://people.csail.mit.edu/rivest/pubs/RS07.pdf) `[R]` | Voters take home a copy of a random stranger's receipt. "Talliers can't manipulate the PBB without risking detection, since there is a certified copy of most ballots somewhere and they don't know which ones and who has the copies." | Each receipt is a whole copy of one record and detects tampering with that record. The authors call recovery "problematic". One DeadInk receipt covers many earlier records and is designed to locate and restore |
| **Erasure-coded ledger nodes**, [Perard et al. 2018](https://arxiv.org/pdf/1805.00860) `[R]` | Low-storage blockchain nodes keep coded fragments (linear combinations) of each block; "any block of the chain can be easily rebuild from a small number of such nodes" (sic), and tampered blocks do not fit any valid set of fragments | Holders are networked computers that chose to run a node. DeadInk's holders are ordinary customers with paper, offline, and its adversary is the single office that issues the fragments |

### C3. Other prior art checked

| Work | Relevance | Difference |
|---|---|---|
| [Goodrich, Atallah, Tamassia 2005, Indexing Information for Data Forensics](https://www.cerias.purdue.edu/assets/pdf/bibtex_archive/2006-16.pdf) `[R]` | "going beyond the yes/no afforded by this common use of cryptographic hashes ... enable the pinpointing of which of these n items were modified". Directly contradicts any claim that only DeadInk says which entry changed | Pinpoints from stored keyed hashes. Does not restore the original value, and is not held by the public |
| Dagster and Tangler, analysed in [Aspnes et al. 2004](https://www.cs.yale.edu/publications/techreports/tr1277.pdf) `[R]` | Mixes several users' documents into shared blocks (XOR; 3-of-4 secret sharing). "deleting a typical document in Dagster affects, on average, only a constant number of other documents; in Tangler, it affects virtually no other documents" | Blocks stay on servers. The aim is to deter deletion, not to give fragments to the public. Useful name for the concept: "data entanglement" |
| [Timeline entanglement, Maniatis and Baker 2002](https://www.usenix.org/legacy/events/sec02/full_papers/maniatis/maniatis_html/index.html) `[F]` | Mutually distrusting services store each other's signed digests | Digests only: order and existence, no content recovery |
| [Scantegrity II](https://www.usenix.org/legacy/events/evt08/tech/full_papers/chaum/chaum_html/index.html), [Prêt à Voter with codes](https://db.usenix.org/legacy/events/evtwote11/tech/final_files/Ryan.pdf) `[S]` | Voter checks own receipt against a public board | Detects only problems with the voter's own record |
| [Proofs of retrievability](https://khoury.northeastern.edu/home/alina/papers/PoR.pdf), [HAIL](https://eprint.iacr.org/2008/489) `[S]` | Error-correcting codes plus integrity checks for remote storage | Storage-server protocols; fragments are not on receipts |
| [Certificate Transparency gossip draft](https://datatracker.ietf.org/doc/draft-ietf-trans-gossip/) `[S]` | Public append-only log; a log could show different clients different views | Detection by hashes, no recovery; same split-view problem applies to DeadInk (E3) |
| Austria RKSV, [BMF technical notes](https://www.bmf.gv.at/dam/jcr:2c1034a7-a89f-48b8-b6c4-057f5af2e57b/20160905-Diff-Detailfragen-RKSV-V1.1-V1.2.2020-04-20-10-46-33.pdf) `[R]` | Every till receipt has a signed QR code whose field `Sig-Voriger-Beleg` binds it to the previous receipt. Closest deployed system | A chaining value, not recoverable data |
| Germany [KassenSichV § 6](https://www.gesetze-im-internet.de/kassensichv/__6.html) `[S]` | Receipt carries a check value and signature counter, readable from a QR code | Evidence for that receipt only |
| India e-invoice IRN | Central registration and signed QR for an invoice | Not researched beyond general knowledge. MUST NOT be cited |
| [US 2015/0254942 A1](https://patents.google.com/patent/US20150254942A1/en) `[F]` | "the QR code comprises data representative of a plurality of transactions" | Describes one consumer's own transactions; no recovery purpose; listed as abandoned |
| [US 12,299,125 B2](https://patents.google.com/patent/US12299125B2/en) `[F]` | "Data entanglement" used against ransomware | About search indexes and file obfuscation; no receipts. Claims were not read |

### C4. Defensible novelty sentence

> "Linking receipts together, error-correcting codes, paper QR backups, animated QR transfer and encrypted backups on users' devices are all established. We have not found an earlier system that puts coded pieces of a whole register onto ordinary customers' receipts, so that receipts held by strangers can show which entry was changed, restore it, and help rebuild a wiped register."

Rules: MUST say "we have not found", MUST NOT say "first", "nobody" or "unique". SHOULD name linked time-stamping and Twin before a judge does.

---

## D. CUSTOMER AND LEGAL CONTEXT, INDIA

NOT LEGAL ADVICE. Obtain a lawyer's opinion before any real personal data is used.

### D1. Scale

| Figure | Value | Source |
|---|---|---|
| All registered co-operatives | "More than 8.5 lakh", 6.6 lakh functional, 32 crore members, 30 sectors (18 Jan 2026) | [PIB PDF](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jan/doc2026118760501.pdf) `[R]` |
| Credit & Thrift societies | 81,157 (28 Nov 2024) | [PIB 2080082](https://pib.gov.in/PressReleasePage.aspx?PRID=2080082) `[S]` |
| Credit & Thrift societies | 83,928 (15 Jul 2026); unclear whether total or functional | [PIB 2291121](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2291121) `[S]` |
| Multi-state credit societies | 719, of which 381 in Maharashtra (Nov 2024) | [indiancooperative.com](https://indiancooperative.com/?p=78175) `[F]` |
| Members of Credit & Thrift societies | UNKNOWN | none found |

PIB web pages refused automated access (HTTP 403). A person MUST open them before a Credit & Thrift figure is used.

"Credit & Thrift" is a separate category from Primary Agricultural Credit Societies (PACS). MUST NOT use PACS numbers or the 32 crore figure as DeadInk's market.

Deposit protection: "Primary cooperative societies are not insured by the DICGC." [DICGC FAQ](https://dicgc.org.in/FAQs) `[F]`. The FAQ does not name "credit societies"; applying it to them is an INFERENCE.

### D2. Who audits, and how (Maharashtra)

Source: [Co-operative Societies Audit Manual, Government of Maharashtra](https://cdnbbsr.s3waas.gov.in/s392c5ad73d34a8c18d276a0f0b60ea745/uploads/2025/02/20250209244461432.pdf) `[R]`. The current text of the Act itself was not opened. Other states differ.

- Frequency and auditor: under section 81(1)(a) of the Maharashtra Co-operative Societies Act 1960, a society "has to arrange to get their accounts audited, at least once in each co-operative year by an auditor from the panel of auditors maintained by the Registrar and approved by Government."
- The society chooses its auditor from that panel. If it fails to, the Registrar appoints one.
- Panel members include chartered accountants, certified auditors and government auditors.
- Irregularities: the auditor submits a special report to the Registrar and files an FIR "after obtaining permission from the registrar".
- The auditor can summon members and require "their pass books and statements, receipts and other documents issued to them by the society".
- "Personal verification of members' accounts is a very good safeguard to prevent manipulation of accounts by dishonest employees and office-bearers of societies". For agricultural credit and rural societies the auditor "is required to call for and examine the entries made in the passbooks".

Consequences (INFERENCE):

- The buyer list in the source file (federations, auditors, departments) fits this structure.
- The legal power to collect receipts already exists. A "member audit day" is an improvement to an existing audit step. This is a strong pitch point.
- The society picks and pays its auditor, so an office and auditor acting together is a realistic threat. See E5.

### D3. Fraud pattern and receipt duties

- Receipts issued but not booked: alleged in the Nagpur case (A3). No national statistic on this pattern was found: UNKNOWN. MUST NOT call it "common" with a number.
- Whether a statute requires credit societies to issue receipts or passbooks: UNRESOLVED. The Audit Manual assumes both exist but no duty was located.

### D4. Digital Personal Data Protection Act 2023 (DPDP Act)

Status on 29 December 2026:

| Part | In force | Source |
|---|---|---|
| Rules 1, 2, 17 to 21 | On publication, November 2025 | [DPDP Rules 2025, rule 1](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) `[R]` |
| Rule 4 (consent managers) | One year after publication | same `[R]` |
| Rules 3, 5 to 16, 22, 23 (notice, security, breach, erasure) | "eighteen months after the date of publication": **mid-May 2027** | same `[R]` |
| Data Protection Board | Exists in law; no appointments reported as of Nov 2026 | [taxguru, 18 Nov 2026](https://taxguru.in/corporate-law/dpdp-act-status-2027-readiness.html) `[F]` |

- The Gazette is dated 13 November 2025 and its file identifier is dated 14 November 2025, so sources say 13 or 14 May 2027. Say "May 2027".
- The same commentary reports that MeitY floated shortening the period to 12 months in January 2026; no notification was found.
- Until then the older Information Technology Act data rules still apply `[S]`. Their effect on DeadInk was not analysed.

Provisions that matter ([Act text](https://prsindia.org/files/bills_acts/bills_parliament/2023/Digital_Personal_Data_Protection_Act,_2023.pdf)) `[R]`:

- Section 2(t): personal data is "any data about an individual who is identifiable by or in relation to such data".
- Section 2(x): processing includes "sharing, disclosure by transmission, dissemination or otherwise making available".
- Section 4: processing needs consent or a listed legitimate use.
- Section 8(5) and Rule 6: security safeguards, including "encryption, obfuscation, masking or the use of virtual tokens", and continuity measures "such as by way of data-backups".
- Section 8(7): erase when consent is withdrawn or the purpose ends, "unless retention is necessary for compliance with any law".
- Section 17(1)(c): exempts processing "in the interest of prevention, detection, investigation or prosecution of any offence" from Chapter II, except sections 8(1) and 8(5). Whether routine receipt printing qualifies: UNRESOLVED.
- Penalty for failing to keep reasonable safeguards: up to ₹250 crore ([PIB explainer](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)) `[R]`.

### D5. Is encrypted data of other people still personal data?

UNRESOLVED in Indian law. No provision, rule or Board decision that settles it was found. The Act lists encryption as a safeguard *for* personal data, which suggests encrypting does not take data outside the Act (INFERENCE).

EU law is persuasive only, not binding in India. The EU Court of Justice in EDPS v SRB, C-413/23 P (4 September 2025), treated pseudonymised data as personal or not depending on whether the recipient can reasonably re-identify people, while the original controller keeps its duties ([Skadden summary](https://www.skadden.com/insights/publications/2025/11/in-a-landmark-decision-eu-court-clarifies)) `[S]`.

Planning position:

- The society and the auditor MUST be assumed to be handling personal data, because one can create and the other can decrypt it.
- Erasure conflicts with the design: a blend printed on paper cannot be recalled, and an erased record is needed to balance old equations. Statutory retention may cover active accounts; the point is UNRESOLVED.
- Paper lasts, so a later key leak exposes every receipt already issued.
- Hackathon build and demo MUST use made-up data only.

---

## E. HARD OBJECTIONS NOT ANSWERED IN THE SOURCE FILE

### E1. "Your equations are linear, so a clever office can cheat them."

True for a single known receipt. A linear check is not a cryptographic integrity check. The classic example is WEP, whose unkeyed linear checksum let attackers alter messages undetected ([Borisov, Goldberg, Wagner 2001](https://csclub.uwaterloo.ca/~iagoldbe/pubs/wep-mob01.pdf)) `[S]`.

Checked here with a small program (random coefficients modulo a prime, 400 records, 6 equations per receipt): by altering one target record and six others together, all six equations on one known receipt still balanced in 100 of 100 trials. A second receipt with different coefficients caught it in 100 of 100. This models the maths only; it is not a test of the DeadInk engine.

Implications:

- MUST NOT say "one receipt always catches a change". The source file's 600 of 600 result covers one honest-pattern edit, not an adversary solving the equations.
- RESOLVED in `docs/TRD.md`: each entry has an authentication tag and each receipt carries a signed 16-byte Fingerprint of all earlier locked entries. With tags alone, the planning prototype was still fooled by about 240 coordinated edits in a 600-entry book; the Fingerprint differed in 5 of 5 runs (`docs/SECURITY.md`, T5).
- Honest answer: "One known receipt can be fooled by someone who alters several entries to match. The office cannot know which receipts will turn up, and a signed fingerprint closes the gap." Use the last clause only if it is built.

### E2. "The victim's own receipt already proves the deposit. Why do I need this?"

The strongest product objection. In the Nagpur case depositors had receipts. The auditor can already inspect passbooks and receipts (D2). A nightly encrypted copy to the federation is also simpler.

Honest answer: a person's own receipt helps only if that person notices, still has it and comes forward. DeadInk lets a receipt from someone who has no idea anything is wrong expose changes to other people's entries. An off-site copy helps with ransomware but relies on the office to send truthful copies. DeadInk SHOULD be presented as an addition to both.

### E3. "The dishonest office runs your receipt printer. It can print two versions of history."

The source file admits that tampered receipt software shows only on the victim's receipt. The wider problem is the split view: showing different customers different, internally consistent histories. It is known from Certificate Transparency, whose proposed remedy was clients comparing what they were shown ([gossip draft](https://datatracker.ietf.org/doc/draft-ietf-trans-gossip/)) `[S]`.

Answer: comparing several receipts exposes contradictions, which the source file's "false receipt among 3" test partly shows. A single receipt cannot reveal a split view. Who installs, signs and checks the receipt software: UNRESOLVED and MUST be in the threat model.

### E4. "Nobody will bring back 30% of receipts, and thermal paper fades."

- No evidence on receipt return rates was found: UNKNOWN. The 30% figure is a mathematical threshold from simulation, not a forecast.
- The floor is structural. If one block is record-sized, six blocks per receipt means at least one receipt per six records (about 17%) before any overhead (INFERENCE). This fits the source file's failure at 20%.
- Fading: evidence is mostly vendor claims. One vendor says five to seven years if kept cool, dark and dry ([kioskmarketplace](https://www.kioskmarketplace.com/blogs/why-are-your-kiosk-receipts-fading)) `[S]`. No independent study found.
- The largest QR code holds 2,953 bytes at the lowest error correction, which tolerates about 7% damage ([thonky](https://www.thonky.com/qr-code-tutorial/character-capacities)) `[S]`. Dense codes are harder to scan. Phone testing is required first, as the source file says.

Answer: tamper detection needs few receipts and is the main use. Full rebuild is the emergency case; members can also keep a photo or digital copy.

### E5. "The auditor's key is your single point of failure."

One outside key opens every record. A colluding, careless or hacked auditor breaks confidentiality for everyone, and a lost key makes restoration unreadable. The society chooses its auditor (D2), so collusion is realistic. The source file says the lock is "designed but not built".

Answer: detection can work on encrypted records without the key; only reading the original value needs it (INFERENCE: true if the audit compares encrypted records). Key splitting between auditor and Registrar is a possible later step, not a current feature.

---

## F. CARRYING A WHOLE BOOK TO A PHONE

Added 30 December 2026 for the phone copy (`docs/COPY_SPEC.md`). The rest of this file is about paper Receipts.

### F1. Capacity

| Carrier | Capacity or speed | Source |
|---|---|---|
| Largest QR code, version 40, level L | 2,953 bytes, about 70 locked entries. At level M 2,331 bytes | [thonky](https://www.thonky.com/qr-code-tutorial/character-capacities) `[F]` |
| JAB Code (colour, ISO/IEC 23634:2022) | "can encode more data than traditional black/white codes" `[R]`; eight colours triple a black-and-white JAB Code `[F]`. That order of gain cannot reach 400 KB in one small code (INFERENCE). Needs its own reader; a phone's camera app does not open it (INFERENCE) | [jabcode](https://github.com/jabcode/jabcode), [Wikipedia](https://en.wikipedia.org/wiki/JAB_Code) |
| Optar (dense paper) | "fits 200kB on an A4 page", from a laser printer, read with a flatbed scanner. About 5,000 entries a page; not a phone, not a till receipt (INFERENCE) | [Optar](http://ronja.twibright.com/optar/) `[R]` |
| Animated QR, TXQR, 2018 | About 13 KB in 501 ms, at 12 frames per second and 1,850 bytes per code | [author's post](https://divan.dev/posts/fountaincodes/) `[R]` |
| Animated QR, Decimen, 2026 | Its own benchmark: 418.5 KB/s from a 49-inch desktop screen and 199.2 KB/s phone to phone, 2 to 4 codes at once. A press report gives up to 190 KB/s | [project](https://github.com/bashalarmistalt/decimen-optical-transfer) `[R]`, [Tom's Hardware, 31 July 2026](https://www.tomshardware.com/networking/streaming-qr-codes-at-60-fps-achieves-nearly-190-kb-s-data-rate-in-phone-to-phone-tests-browser-based-method-requires-no-app-no-networking-no-pairing-and-no-permissions-beyond-camera-access) `[R]` |
| Animated QR, RaptorQR | Its own benchmark: 6.5 MB in 36 s, about 183.6 KB/s, four codes at once | [project](https://github.com/infrost/RaptorQR) `[R]` |
| cimbar (animated colour code) | "850 kilobits/s (~106 KB/s)", files up to 33 MB after compression. Needs its own reader | [libcimbar](https://github.com/sz3/libcimbar) `[R]` |
| DeadInk's moving code | CALCULATED 12 KB/s at 10 frames per second and 1,200 bytes. Real phones: UNTESTED | `docs/COPY_SPEC.md` |

Conclusion: no single printed code that a phone can read holds 10,000 entries. A series of standard QR codes can carry them, any phone camera can open the first one as a link, and the data then lives on the phone. The projects above are faster because they show several codes at once at 30 to 60 frames per second on recent phones. MUST NOT quote their speeds as DeadInk's.

### F2. Prior art: animated QR transfer is not new

- TXQR (2018) and the projects in F1 send files by animated QR with fountain codes `[R]`.
- Hardware wallets use it as a published format: Blockchain Commons' coding "allows for the receipt of an animated QR to begin at any frame" ([page](https://developer.blockchaincommons.com/animated-qrs/)) `[R]`.
- [US 11,263,415 B2](https://patents.google.com/patent/US11263415B2/en) (Ping Identity, priority 2016, listed as active) `[R]`: a signed file is cut into segments, shown as a repeating series of visual codes and rebuilt by the receiver. Its claim 1 also requires checking a certificate fetched from public storage, which DeadInk does not do.
- DeadInk's repair data is a standard Cauchy erasure code, not a new code.

### F3. Prior art: giving customers an encrypted copy

| Work | What it already does | Difference |
|---|---|---|
| [US 12,066,902 B2](https://patents.google.com/patent/US12066902B2/en) (Coinbase IL RD, filed 2021, granted 2024, listed as active) `[R]` | An organisation's database is encrypted and backed up on its users' devices, which cannot decrypt it. After a failure the devices send it back and a recovering server decrypts it. "a specific user's device may store backed up data of multiple users." **Closest match found** | Claim 1 sends each entity's data to that entity's own device; DeadInk gives every customer the same whole Book. The patent text has no QR code, paper, offline transfer or dishonest office (searched for these words) |
| Bitcoin and other public ledgers | Many independent full nodes validate and relay all blocks ([bitcoin.org](https://bitcoin.org/en/full-node) `[R]`) | Networked computers, records readable by all, no single office |
| [US 12,380,233 B2](https://patents.google.com/patent/US12380233B2/en), [US 12,407,675 B2](https://patents.google.com/patent/US12407675B2/en) (Bank of America) `[R]`, claim 1 only | Mobile devices that carry a copy of a dataset or a ledger so that work can go on without the network | Continuity of access, not customers holding the books against the office |

No source was found where every ordinary customer of one office takes home the office's whole locked ledger. This was a short web search, not a professional patent search, so it MUST NOT be turned into a claim that the phone copy is new. Whether DeadInk may be sold without a licence under these patents: UNRESOLVED (question 10). The hackathon does not ask for this; a pilot or sale does.

### F4. What may be claimed

- MAY say: "Animated QR codes and encrypted backups on users' devices both exist. We use them so that one customer's phone can bring back a small office's whole register."
- The novelty sentence in C4 covers the paper Receipt only.
- MUST NOT say that the moving code, the phone copy or their combination is new, first or patented by DeadInk.

### F5. Flashing

WCAG 2.3.1 allows content that flashes at most three times in any second, or that stays below the general and red flash thresholds ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)) `[R]`. DeadInk plays at 5 to 15 frames per second. Whether it stays below the thresholds: UNTESTED. Rules: `docs/SECURITY.md`, "SAFETY NOTE: FLASHING".

---

## SOURCE FILE CORRECTIONS

| Source file statement | Problem | Use instead |
|---|---|---|
| "any customer who paid in after her can scan their own receipt. The screen shows: Entry 17 was changed. Original amount: ₹5,000." | Contradicts "only the outside auditor holds the key" in the same file. A customer also needs the office's current records | "An auditor can use the receipt of any customer who paid in after Kamala to show that entry 17 was changed, and what it said." |
| "A normal digital fingerprint only says 'something changed'." | Overstated. Per-record hashes, Merkle trees and the 2005 forensics work can say which entry changed | "A fingerprint can tell you something changed. It cannot give you back what was there." |
| "nobody spreading a register across receipts the public already holds" | Too broad given C2 | C4 sentence |
| "somewhere no hacker and no crooked manager can reach" | Absolute. The office issues the receipts (E3) and early or uncollected receipts are weak | "somewhere neither a hacker nor a crooked manager can quietly change: receipts people already hold" |
| "On its own it reveals nothing about anyone" | Rests on encryption, not blending. The first few receipts blend so few records that the encrypted records can be separated (INFERENCE) | "Records are encrypted before they are blended, so a receipt does not show anyone else's details." |
| "With about 30% ... a fully wiped ledger can be rebuilt" (project summary) | The file's own result is about 99% rebuilt, worst run 94%, simulated | "In simulation, 30% of receipts rebuilt about 99% of a wiped ledger on average, 86% in the worst run." |
| "In both cases ordinary people depend on one database they can't see" | The Nagpur report does not mention a database | "In both cases people depended on records they could not see." |
| "By 2 January" build target | 2 January is a registration cutoff at 00:00 IST, not the published submission date | B1 working rule |

---

## CLAIMS

### MAY be used

- Safe sentences in A1 to A4.
- C4 novelty sentence.
- "Maharashtra societies must arrange an audit at least once every co-operative year, by an auditor from a government-approved panel." (D2)
- "Auditors there can already ask members for passbooks and receipts." (D2)
- "India has more than 8.5 lakh registered co-operatives." (context only, not market size)
- "Primary co-operative societies are not covered by DICGC deposit insurance."
- Source-file test results, always with the word "simulated". Exception: the source file's "worst run 94%". 3,000 runs of the shipped engine gave a worst case of 86%, so use that beside the 99% average (`docs/SECURITY.md`).
- "The main duties under India's data protection rules start in May 2027."

### MUST NOT be used

- "First", "unique", "nobody has done this", "unhackable", "tamper-proof", "blockchain-level".
- "Guaranteed recovery", or any recovery promise below 30% of receipts.
- "One receipt always catches a change."
- "Privacy-compliant", "DPDP-compliant", or "encrypted, so not personal data".
- Anything stating that the Nagpur accused is guilty, or that DeadInk would have stopped that case or the BESCOM attack.
- A credit-society count or member total from D1 marked `[S]` until opened by a person.
- Any figure implying customers, pilots or validated prices. No customer has been contacted.
- "Auditor-only lock" as a working feature, until built.

---

## OPEN QUESTIONS

| # | Question | Status | Owner |
|---|---|---|---|
| 1 | Is 2 or 10 January enforced, in which timezone, and must teams register on Unstop? | UNRESOLVED | User asks organiser |
| 2 | Demo video length limit | UNRESOLVED | User asks organiser |
| 3 | Rule on AI-assisted coding | UNRESOLVED | User asks organiser |
| 4 | Maximum team size, 4 or 5 | UNRESOLVED; 4 or fewer is safe | User |
| 5 | Does the engine bind records cryptographically, beyond linear equations? | RESOLVED: tag plus Fingerprint, `docs/TRD.md` | Done |
| 6 | Who can see the restored original value: customer or auditor only? | Source file contradicts itself. Working decision: auditor only, on the Audit screen (`docs/PRD.md`) | User may overrule |
| 7 | Do dense and animated QR codes scan on ordinary phones? | UNKNOWN | Test first |
| 8 | Status of encrypted third-party data and erasure under the DPDP Act | UNRESOLVED | Lawyer, before real data |
| 9 | Statutory duty to issue receipts or passbooks | UNRESOLVED | Later research |
| 10 | Freedom to operate (patents), including the two active US patents in F2 and F3 | UNRESOLVED | Professional search before a pilot or sale |

## SOURCES

All sources are linked inline at the point of use. Main primary sources: official hackathon site and Unstop listing data (B), Sophos (A2), Haber and Stornetta, Rivest and Smith, Perard et al., Goodrich et al., Aspnes et al. (C), Maharashtra Audit Manual, DPDP Act and Rules (D).

Not reachable by automated access on 29 December 2026: PIB web pages, Devpost, Deccan Herald (HTTP 403), HackerFestHub (address did not resolve). The Maharashtra Act's current text was not opened.
