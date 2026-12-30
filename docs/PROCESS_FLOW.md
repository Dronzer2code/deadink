# PROCESS_FLOW.md: DeadInk flows

## PURPOSE

Describes how DeadInk works step by step, for users and for the system. Terms, formats and algorithms are defined in `docs/TRD.md` and, for the Copy and the Animated code, in `docs/COPY_SPEC.md`. On screen the Copy is a "phone copy" and the Animated code "the moving code". Screen layouts and states are in `docs/DESIGN.md`.

## ROUTES

| Route | Actor | Purpose |
|---|---|---|
| `/` | Judge, visitor | Explains DeadInk and links to the demo |
| `/counter` | Office clerk | Take a deposit, show the moving code |
| `/copy`, `/copy#<frame>` | Member | Collect a Copy, keep it, play it back to the auditor |
| `/receipt#<payload>` | Member | Print one paper Receipt. The only place with the still code |
| `/books` | Office manager | See the Books; edit, delete, ATTACK |
| `/audit` | Auditor | Collect Copies and Receipts, get a Verdict |

## 1. SET-UP (automatic on first visit)

1. Create `bookId`, the office signing key and `k0`.
2. Write the Auditor kit to its own store.
3. Issue 30 seeded entries through the normal receipt path. Their Receipts and one Copy of the 30 entries go to the Pocket.
4. Create the two forged receipts for section 7 while the signing key exists.

## 2. DEPOSIT

```mermaid
sequenceDiagram
  participant M as Member
  participant C as Counter
  participant O as Office store
  participant P as Pocket
  participant T as Member's phone
  M->>C: Pays, gives member number
  C->>O: Read locked entries 1 to n-1
  C->>C: Build six Blocks and the Fingerprint, sign
  C->>O: Append entry n to Books and to the locked log
  C->>C: Make and sign a Copy of entries 1 to n
  C->>P: Receipt n and the Copy (demo stand-in for the member's pocket)
  C->>M: Entry details and the moving code
  loop until the phone has enough frames
    C-->>T: Next frame, no reply needed
  end
  Note over M,T: The Copy protects entries 1 to n at once. Receipt n protects entries 1 to n-1.
```

Validation: amount above ₹0 and at most ₹1,00,00,000; member number required; label optional. If the Book has 120,000 entries, refuse and ask for a new Book.

Demo aids:

- "Add five customers" records five made-up people with Receipts, then makes one Copy.
- "Add 10,000 entries" and "Add 100,000 entries" record made-up entries with progress and without Receipts, then make one Copy.

### Ways to take the proof home

| Choice | What happens |
|---|---|
| Film the moving code | Section 3. No network between the two devices |
| Save file | Downloads `deadink-copy-{count}.deadink` |
| Share | Opens the device's share menu with the text form. If sharing files is not supported, the file is saved instead and the screen says so |
| Save GIF | Shows the expected size, then makes `deadink-copy-{count}.gif` with progress |
| Print | Opens `/receipt#<payload>` with the paper Receipt and its still code |

By the Share and file buttons: "Sharing by email stores the locked copy with the mail provider."
After saving a GIF: "For email, send the file instead. Some mail apps shrink or freeze GIFs."

### Print

1. The clerk or member chooses Print. `/receipt#<payload>` opens and shows the slip for 80 mm or 58 mm paper.
2. The browser prints it. The still code is never shown before this choice.
3. Later, a camera that reads the printed code opens the same page.

## 3. SAVING A COPY ON A PHONE

DeadInk has no server, so two devices never share a database. The light from the screen is the transfer.

```mermaid
flowchart TD
  A[Phone's normal camera sees any one frame] --> B[Link opens /copy#frame; that frame is kept]
  A2[Member opens /copy and starts the camera] --> C
  B --> C[Collect frames in any order]
  C --> D{Every segment has enough symbols?}
  D -- no --> C
  D -- yes --> E{Length, id and header correct?}
  E -- no --> C
  E -- yes --> F[Saved on the phone]
  G[Copy file or GIF opened on /copy] --> E
```

1. Before: "Film the moving code." If the page was opened from a frame: "Almost there."
2. During: "Keep the moving code inside the square." and "{have} of {need} pieces".
3. Saved: "{count} entries saved. They are locked." then "Made {date and time}. Later entries are not in it."
4. Advice: "Save it as a file too. Phones sometimes clear what a browser keeps."
5. The phone cannot check the office's signature or read any entry, because it holds no keys. The page MUST NOT say the Copy is correct.

If a different Copy begins while collecting, the count restarts for the new one. The page keeps one Copy; a newly collected one replaces it.

### Giving the Copy to the auditor

| Way | Steps |
|---|---|
| Moving code | On `/copy`, "Show it to the auditor" plays the code: "Let the auditor film this." The auditor's camera on `/audit` collects it as above |
| File or GIF | The member shares it; the auditor loads it with "Load images or files" |
| Demo, one device | "Take one phone copy" on `/audit` |

### Paper Receipt opened on a phone

The page draws the slip from the link alone. It MUST say "Checked at the audit". If the link has no payload or a damaged one: "This receipt could not be read." and how to try again.

## 4. THE CROOKED MANAGER

On `/books` the judge changes an amount or deletes an entry. The change is written to Books only. The locked log and all Receipts and Copies already handed out stay as they were. The screen shows no warning: on the office's own screen, everything looks normal.

## 5. AUDIT

```mermaid
flowchart TD
  A[Add Copies or Receipts: camera, image, GIF, file, or Pocket] --> B{Valid format, Book and signature? Copy undamaged?}
  B -- no --> R[Reject that item with its reason] --> A
  B -- yes --> C[Lock current Books and put them in the equations]
  C --> D{All equations balance?}
  D -- yes --> E{Fingerprints match?}
  E -- yes --> V1[BALANCED]
  E -- no --> V4[NEED_MORE_RECEIPTS]
  D -- no --> F{Can the changes be located?}
  F -- too many changes --> V4 --> A
  F -- Receipts or Copies disagree --> V5[CONTRADICTION: refused]
  F -- yes --> G{Restored entries open and agree with everything loaded?}
  G -- no --> V5
  G -- yes --> V2[CHANGED: which entry, for whom, original amount]
```

- With a Copy loaded, every entry it holds is known, so any number of edits and deletions up to its count is found at once.
- The auditor may add Receipts and Copies at any time; the Verdict is recalculated each time.
- A receipt whose own entry differs from the Books is a finding by itself, even if its equations balance.
- "Take one phone copy" and "Take one paper receipt" give the newest Copy or Receipt not yet loaded. They are demo aids for a judge with one device and MUST be labelled as standing in for customers.
- `CHANGED` offers "Print differences". It MUST NOT write to Books without a separate confirmation.

Result wording, exact:

| Verdict | Text |
|---|---|
| `BALANCED` | "The books balance. {n} entries checked." |
| `CHANGED`, edited | "Entry 31 was changed. Original: ₹5,000." |
| `CHANGED`, missing | "Entry 31 was deleted. Original: ₹5,000." |
| `REBUILT` | "{x} of {n} entries rebuilt from {evidence}." |
| `REBUILT`, partial | Add: "{k} entries are still missing. One paper receipt can work out about six missing entries. Add one phone copy, or more receipts." |
| `NEED_MORE_RECEIPTS` | "Something was changed. Add a phone copy or another receipt to find out what." |
| `CONTRADICTION` | "These contradict each other. Refused." |

`{n}` is the highest loaded Receipt number or Copy count. `{x}` is entries recovered. `{evidence}` names what is loaded and leaves out zeros: "1 phone copy", "10 receipts", "1 phone copy and 3 receipts".

Under every finding: "Member {member number}." and "{evidence} cover this entry.", Receipts named first, with "covers" for a single item. The entry's own Receipt counts.

Rejected items:

| Reason | Receipt | Copy |
|---|---|---|
| `BAD_SIGNATURE` | "Refused. The office did not sign this receipt." | "Refused. The office did not sign this copy." |
| `WRONG_BOOK` | "This receipt belongs to a different office." | "This copy belongs to a different office." |
| `DUPLICATE` | "That receipt is already loaded." | "That copy is already loaded." |
| `DAMAGED_COPY` | Does not apply | "Refused. The office signed this copy, but its entries do not fit together." |
| `NOT_A_RECEIPT` | "This is not a DeadInk receipt." | "This is not a DeadInk copy." |

## 6. ATTACK AND REBUILD

1. The judge presses ATTACK on `/books` and confirms.
2. The `office` store is erased: Books, locked log, office keys. The screen shows an empty register and says phone copies, paper receipts and the auditor kit are kept elsewhere.
3. `/counter` is disabled until "Start again".
4. **Main way, one phone copy.** On `/audit` the auditor films, loads or takes one Copy. Expected result: "36 of 36 entries rebuilt from 1 phone copy." Entries recorded after that Copy are not in it, and the screen says up to which entry it goes.
5. **Paper only.** "Collect ten receipts" adds the ten chosen by the rule in `docs/TRD.md`. The screen says the set was chosen in advance because it is known to work.
6. Progress counts up as evidence arrives. The final result lists every restored entry.
7. "Put the register back" writes the restored entries to Books, for viewing and auditing under the same `bookId` and Auditor kit. If only part came back, the button says "Put back these {x}" and the dialog asks "Put back only part of the register?" The office keys are gone, so new deposits need "Start again".

If the judge edited entry 31 before the attack, the rebuild returns the original ₹5,000.

## 7. FORGED RECEIPT

"Try a forged receipt" offers two cases on `/audit`:

1. Bad signature: rejected at once with `BAD_SIGNATURE`.
2. Valid office signature, false content, together with two honest receipts: refused as `CONTRADICTION`. Content and companions are fixed in `docs/TRD.md`, "Demo receipts". If receipts are already loaded, the forged one is added to them.

## 8. DEMO RESET

"Start again" clears all three stores and repeats set-up. It MUST be reachable from `/books` and `/audit`, and MUST ask for confirmation.

## ERROR STATES

| State | Behaviour |
|---|---|
| Camera missing or denied | Explain, keep image upload and Pocket available |
| Image or file has nothing usable, `/audit` | "Nothing was found in this file. Load another one." |
| The same, `/copy` | "Nothing was found in this file. Try another one." |
| One still picture of the moving code, or a GIF cut short | "That was only part of a copy. Film the moving code, or load the whole GIF or file." |
| Paper Receipt shown to `/copy` | "This is a paper receipt. Film the moving code to keep the whole book." |
| Another QR code shown to `/copy` | "This code is not from DeadInk." |
| Frames arrive too slowly | "Move closer, or add light." Suggest the slow speed on the sending screen |
| GIF cannot be made | "The GIF could not be made. Save the file instead." |
| Storage unavailable (private mode) | Run in memory and say that a reload will lose the demo |
| Built-in signatures missing | Load the fallback library silently |
