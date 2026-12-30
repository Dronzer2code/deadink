# COPY_SPEC.md: the whole-book copy and the animated QR

## PURPOSE

Defines the second way DeadInk protects a Book: a complete, locked copy that travels to a customer's phone as an animated QR code, a file, or a GIF. This file is the contract between the engine, the transfer code and the screens. `docs/TRD.md` owns everything else (Entry, lock, Blocks, paper Receipt, Audit steps).

## WHY

A paper Receipt carries six Blocks, so it brings back about six missing entries. The user requires that **one customer's saved copy brings back every entry up to that moment**, for Books of 10,000 to 100,000 entries, without a server. One printed QR code holds at most 2,953 bytes, so the data MUST live on the phone and the code only carries it there. The user stated that size and transfer time do not matter.

## USER DECISIONS (30 December 2026)

1. After every deposit the Counter MUST show the animated QR code.
2. The still QR code MUST appear only after the customer chooses Print.
3. Every way of saving stays available: phone camera, file, share (email or messaging), GIF, paper.
4. No cloud is required. Email is optional and MUST NOT be described as "no cloud".

## TERMS

| Term | Meaning |
|---|---|
| Copy | The whole locked log of a Book, with a header and the office's signature |
| Copy file | A Copy saved as `deadink-copy-{count}.deadink` (binary) or `.txt` (Base64) |
| Animated code | A repeating series of QR frames that carries one Copy |
| Frame | One QR image of an Animated code |
| Receipt | Unchanged: one customer's paper proof with six Blocks and a still QR code |

## COPY FORMAT, version 1

All integers big-endian.

| Offset | Size | Field |
|---|---|---|
| 0 | 4 | ASCII `DKCP` |
| 4 | 1 | version = 0x01 |
| 5 | 4 | `bookId` |
| 9 | 4 | count, the number of entries (1 to 120,000) |
| 13 | 4 | time made, Unix seconds |
| 17 | 32 | hash chain head after the last entry (`h_count` in `docs/TRD.md`) |
| 49 | 40 × count | locked entries 1 to count |
| end - 64 | 64 | Ed25519 signature over all bytes before it |

Rules:

- A Copy MUST be made from the append-only locked log, never from Books. An edit to Books therefore never reaches a later Copy.
- A Copy is made after its deposit is recorded, so it covers entries 1 to count, including the customer's own. This is better than a Receipt, which leaves its own entry to its plaintext copy.
- No new encryption exists. Entries are locked exactly as in `docs/TRD.md`, and only the auditor's key opens them. The header shows only the number of entries and the time.
- Text form: first line `DEADINK COPY 1`, second line the Base64 of the binary form. It exists because browsers refuse to share unknown file types.

Size: 113 + 40 × count bytes. 36 entries = 1.6 KB, 10,000 = 400 KB, 100,000 = 4 MB.

## ENGINE API (`src/engine/`)

`MAX_ENTRIES` becomes 120,000. The locked log becomes one packed `Bytes` (40 bytes per entry) instead of an array.

```ts
// office.ts
type OfficeState = { bookId; signingKey; lockKey; chainHead; locked: Bytes /* packed */ };
issueReceipt(office, draft): Promise<{ office; entry; payload }>;            // unchanged meaning
recordMany(office, drafts, onProgress?): Promise<{ office; entries }>;       // no Receipts, for bulk demo data

// copy.ts
const COPY_OVERHEAD = 113;
makeCopy(office: OfficeState, time: number): Promise<Bytes>;
type CopyInfo = { bookId: Bytes; count: number; time: number; chainHead: Bytes };
readCopyInfo(bytes: Uint8Array): CopyInfo | null;                            // shape and length only, no keys

// audit.ts
type RejectReason = "NOT_A_RECEIPT" | "WRONG_BOOK" | "BAD_SIGNATURE" | "DUPLICATE" | "DAMAGED_COPY";
type Finding = { n; kind; original; current; receipts: number; copies: number }; // replaces `witnesses`
audit(books: Entry[], evidence: { receipts: Uint8Array[]; copies: Uint8Array[] }, onProgress?): Promise<AuditResult>;
type AuditResult = {
  verdict: Verdict | null;
  accepted: { receipts: number[]; copies: number[] };                        // entry numbers, copy counts
  rejected: { kind: "receipt" | "copy"; index: number; reason: RejectReason }[];
};
```

Audit rules for Copies:

1. Check format, `bookId`, signature. Recompute the hash chain and compare it with the header. Every entry MUST open and carry its own number. If the signature is good and any of this fails: `DAMAGED_COPY`.
2. A Copy vouches for every entry it holds, in the same way that a Receipt vouches for its own entry (`docs/TRD.md`, Audit step 2). Differences from Books are findings.
3. Two Copies, or a Copy and a Receipt's own entry, that disagree on any entry: `CONTRADICTION`.
4. Receipt equations and Fingerprints are then checked with the vouched entries as known. A Receipt that does not fit a Copy: `CONTRADICTION`.
5. `covered` is the highest of all Receipt numbers and Copy counts. With empty Books and one Copy the Verdict is `REBUILT` with `recovered = total = count`.
6. A `CONTRADICTION` verdict carries `receipts` and `copies`. `TWO_VERSIONS` is tried only when no Copy is loaded.

Speed: 100,000 entries MUST audit in a worker with progress. Per-entry work MAY use `@noble/hashes` and `@noble/ciphers` (synchronous) if that is at least three times faster than Web Crypto; the fixed test vectors MUST still match. Signatures and key agreement stay on Web Crypto.

## ANIMATED CODE

The transfer never needs a reply. Frames repeat until the phone has enough of them, in any order, and missed frames do not matter.

### Splitting

- `id` = first 4 bytes of SHA-256 of the binary Copy.
- Chunk size: 300 bytes for a Copy under 8 KB, 800 under 200 KB, otherwise 1,200. The last chunk is zero-padded.
- `C` = number of chunks. `S` = ceil(C / 64) segments. Chunk c belongs to segment `c mod S`, at position `floor(c / S)`. Segment s has `K_s` ≤ 64 chunks.
- Each segment has up to 256 symbols. Symbol j < K is chunk j. Symbol x ≥ K is repair data: for each byte position, the sum over j < K of `chunk_j / (x XOR j)` in GF(2^8), polynomial 0x11D (a Cauchy matrix). **Any K different symbols of a segment rebuild it.**
- On a narrow screen the sender cuts smaller chunks, so that a module keeps at least 3 CSS px (`src/transfer/fit.ts`): about 900 bytes in a 358 px box. The chunk size is in every frame, so the receiver needs no setting.
- Order: symbol 0 of every segment, then symbol 1 of every segment, and so on to 255, then again from 0.

### Frame

| Offset | Size | Field |
|---|---|---|
| 0 | 1 | 0x02 |
| 1 | 4 | `id` |
| 5 | 4 | Copy length in bytes |
| 9 | 2 | chunk size |
| 11 | 2 | segment |
| 13 | 1 | symbol |
| 14 | chunk size | data |

QR text: `https://<host>/copy#` in byte mode, then the frame as unpadded Base32 in alphanumeric mode. Error correction level L, because missed frames are cheap. Because each frame is a link, a phone's normal camera that sees any one frame opens the `/copy` page, which then collects the rest.

After collecting, the receiver MUST check the length, `id` and `readCopyInfo` before offering the Copy.

### Playback

- Speeds: slow 5, normal 10, fast 15 frames per second. Pause MUST be available.
- Rapidly changing high-contrast patterns can affect people with photosensitive epilepsy. Under `prefers-reduced-motion: reduce` playback MUST start at 2 frames per second, and a short warning MUST stand beside the code.
- Expected time at normal speed, without losses: 36 entries under 1 s, 10,000 about 35 s, 100,000 about 5.6 minutes. Real phones: UNTESTED.

### GIF

- Contains every source symbol, then 30% repair symbols, looping forever, black and white, 10 frames per second, at least 3 image pixels per module, 4-module border.
- MUST be readable again: by a camera filming it, and by loading the GIF file on `/audit` or `/copy`.
- It is much larger than the file. The screen MUST show the size and suggest the file for email. Some mail apps shrink or freeze GIFs.

## TRANSFER API (`src/transfer/`)

No React in this folder except where marked. Runs in a browser and in Node tests, apart from camera and share.

```ts
// split.ts
type Plan = { id: Bytes; length: number; chunkSize: number; segments: number; chunks: number };
planTransfer(copy: Uint8Array, chunkSize?: number): Promise<Plan>;
createSender(copy: Uint8Array, plan: Plan): { frame(index: number): Bytes };   // endless, by playback order
createReceiver(): {
  add(frame: Uint8Array): "new" | "repeat" | "ignored" | "restarted";          // "restarted": a different Copy began
  progress(): { have: number; need: number; length: number } | null;
  finish(): Promise<Bytes | null>;                                             // null until complete and checked
};
// link.ts
frameLink(frame: Uint8Array, origin?: string): string;                         // https://host/copy#...
frameFromLink(text: string): Uint8Array | null;
// file.ts
copyToText(copy): string; copyFromFile(bytes: Uint8Array): Uint8Array | null;  // binary or text form
copyFileName(count: number, form: "binary" | "text" | "gif"): string;
// gif.ts, run through gif.worker.ts
makeGif(copy, options: { origin; onProgress? }): Promise<Bytes>;
estimateGifBytes(length: number): number;
readGifFrames(bytes: Uint8Array): Iterable<ImageData-like { data; width; height }>;
// share.ts (browser only)
canShareFiles(): boolean;
shareCopy(copy, count): Promise<"shared" | "cancelled" | "unsupported">;       // shares the text form
saveBytes(bytes, name, type): void;
// src/components/animated-code.tsx (React)
<AnimatedCode copy={Uint8Array} label={string} />                              // code, speed, pause, warning
```

Dependencies allowed: `omggif` 1.0.10 (MIT) for GIF, plus what `package.json` already has.

## SCREENS

| Route | Change |
|---|---|
| `/counter` | After a deposit: the receipt details with the Animated code. Buttons: Save file, Share, Save GIF, Print. Print opens `/receipt#…`, the only place with the still code |
| `/copy` | New. The customer's side: collect an Animated code with the camera, or open a Copy file. When complete: "{count} entries saved. They are locked." Then Save file, Share, Save GIF, and "Show it to the auditor", which plays the Animated code |
| `/audit` | Accepts Receipts and Copies from the camera, still images, GIFs and Copy files in one place. Shows progress while an Animated code is being read. New demo aid "Take one phone copy". Partial rebuilds say plainly what one paper Receipt can and cannot do |
| `/books` | Unchanged, but MUST stay usable with 100,000 entries (pages of 50) |

Demo aids for scale on `/counter`: "Add 10,000 entries" and "Add 100,000 entries", recorded without paper Receipts, with progress.

## STORAGE

`localStorage` holds about 5 MB, which is too small. The three stores move to one IndexedDB database `deadink` with keys `office`, `pocket`, `auditor`. ATTACK still reaches only `office`. The Pocket keeps paper Receipts by entry number and the newest three Copies. Two more keys sit in the same database: `my-copy`, the copy kept by the `/copy` page as a customer would, and `audit-table`, what the auditor has loaded. ATTACK and the demo reset do not touch `my-copy`. If IndexedDB is unavailable the app runs in memory and says so. Old `deadink.*.v1` localStorage demo data MAY be dropped.

## LIMITS AND PERMITTED CLAIMS

- MAY say: "One saved phone copy brings back every entry up to the moment it was saved." MUST add "simulated" to any measured figure.
- MUST NOT say this about a paper Receipt.
- A Copy knows nothing about later entries.
- Every phone holds everyone's locked records. A leaked auditor's key opens all of them, and a lost auditor's key makes every Copy useless. This raises the importance of threat T11 in `docs/SECURITY.md`.
- An office that tampers with its software can hand out altered Copies. They contradict earlier Copies and Receipts.
- Copies in email are stored by the mail provider, locked. That is a cloud.
- The office keeps the newest lock key so that it can go on recording. A thief who copies it can open entries recorded after the theft from any later Copy, but none from before (`docs/SECURITY.md`, T18).
- Active US patents cover similar ground (`docs/RESEARCH.md`, section F). MUST NOT call the phone copy new, and a patent check is needed before a pilot or sale.
- Real-phone transfer is UNTESTED.
