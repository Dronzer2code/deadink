# PROCESS_FLOW.md: DeadInk flows

## PURPOSE

Describes how DeadInk works step by step, for users and for the system. Terms, formats and algorithms are defined in `docs/TRD.md`. Screen layouts and states are in `docs/DESIGN.md`.

## ROUTES

| Route | Actor | Purpose |
|---|---|---|
| `/` | Judge, visitor | Explains DeadInk and links to the demo |
| `/counter` | Office clerk | Take a deposit, issue a receipt |
| `/receipt#<payload>` | Member | Show or print one receipt |
| `/books` | Office manager | See the Books; edit, delete, ATTACK |
| `/audit` | Auditor | Collect receipts, get a Verdict |

## 1. SET-UP (automatic on first visit)

1. Create `bookId`, the office signing key and `k0`.
2. Write the Auditor kit to its own store.
3. Issue 30 seeded entries through the normal receipt path. Their receipts go to the Pocket.
4. Create the two forged receipts for section 7 while the signing key exists.

## 2. DEPOSIT AND RECEIPT

```mermaid
sequenceDiagram
  participant M as Member
  participant C as Counter
  participant O as Office store
  participant P as Pocket
  M->>C: Pays, gives member number
  C->>O: Read locked entries 1 to n-1
  C->>C: Build six Blocks and the Fingerprint, sign
  C->>O: Append entry n to Books and to the locked log
  C->>P: Copy of receipt n (demo stand-in for the member's pocket)
  C->>M: Receipt n on screen as a QR code, or printed
  Note over M,C: Receipt n protects entries 1 to n-1. Entry n is protected from the next receipt on.
```

Validation: amount above ₹0 and at most ₹1,00,00,000; member number required; label optional. If the Book has 1,500 entries, refuse and ask for a new Book.

"Add five customers" repeats this flow with made-up people.

## 3. RECEIPT ON A PHONE

DeadInk has no server, so two devices never share a database. The receipt itself is the transfer.

- Laptop and phone: the laptop shows the QR code; the phone camera opens `/receipt#<payload>`; the page draws the same receipt from the link.
- One device (a remote judge): "View receipt" opens the same page in a new tab.
- The phone page shows the own entry and the QR code. It MUST say "Checked at the audit", because the phone does not hold the office's verify key.
- If the link has no payload or a damaged one: show "This receipt could not be read" and how to try again.

## 4. THE CROOKED MANAGER

On `/books` the judge changes an amount or deletes an entry. The change is written to Books only. The locked log and all receipts already issued stay as they were. The screen shows no warning: on the office's own screen, everything looks normal.

## 5. AUDIT

```mermaid
flowchart TD
  A[Add receipts: camera, image, or Pocket] --> B{Valid format, Book and signature?}
  B -- no --> R[Reject that receipt with its reason] --> A
  B -- yes --> C[Lock current Books and put them in the equations]
  C --> D{All equations balance?}
  D -- yes --> E{Fingerprints match?}
  E -- yes --> V1[BALANCED]
  E -- no --> V4[NEED_MORE_RECEIPTS]
  D -- no --> F{Can the changes be located?}
  F -- too many changes --> V4 --> A
  F -- receipts disagree --> V5[CONTRADICTION: refused]
  F -- yes --> G{Restored entries open and agree with every loaded receipt?}
  G -- no --> V5
  G -- yes --> V2[CHANGED: which entry, for whom, original amount]
```

- The auditor may add receipts at any time; the Verdict is recalculated each time.
- A receipt whose own entry differs from the Books is a finding by itself, even if its equations balance.
- "Take one from the Pocket" gives the newest receipt not yet loaded. It is a demo aid for a judge with one device. It MUST be labelled as standing in for customers handing over receipts.
- `CHANGED` offers "Print differences". It MUST NOT write to Books without a separate confirmation.

Result wording, exact:

| Verdict | Text |
|---|---|
| `BALANCED` | "The books balance. {n} entries checked." |
| `CHANGED`, edited | "Entry 31 was changed. Original: ₹5,000." |
| `CHANGED`, missing | "Entry 31 was deleted. Original: ₹5,000." |
| `REBUILT` | "{x} of {n} entries rebuilt from {r} receipts." |
| `NEED_MORE_RECEIPTS` | "Something was changed. Add another receipt to find out what." |
| `CONTRADICTION` | "These receipts contradict each other. Refused." |

`{n}` is the number of the newest loaded receipt. `{x}` is entries recovered, `{r}` receipts loaded.

Under every finding: "Member {member number}." and "{w} receipts cover this entry." The entry's own receipt counts.

## 6. ATTACK AND REBUILD

1. The judge presses ATTACK on `/books` and confirms.
2. `deadink.office.v1` is erased: Books, locked log, office keys. The screen shows an empty register and says receipts and the Auditor kit are kept elsewhere.
3. `/counter` is disabled until "Start again".
4. On `/audit`, "Collect ten receipts" adds the ten chosen by the rule in `docs/TRD.md`. The screen says the set was chosen in advance because it is known to work.
5. Progress counts up as receipts arrive. The final result lists every restored entry.
6. "Put the register back" writes the restored entries to Books, for viewing and auditing under the same `bookId` and Auditor kit. The office keys are gone, so new deposits need "Start again".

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
| Image has no readable code | "No receipt found in this picture." Offer another |
| Receipt from another Book | "This receipt belongs to a different office." |
| Storage unavailable (private mode) | Run in memory and say that a reload will lose the demo |
| Built-in signatures missing | Load the fallback library silently |
