# TRD.md: DeadInk technical requirements

## PURPOSE

Defines how DeadInk is implemented: stack, modules, data formats, algorithms, limits. An agent building DeadInk MUST follow the formats here exactly, because every Receipt and Copy depends on them.

`docs/COPY_SPEC.md` is the authority for the Copy, the Animated code, `src/transfer/` and the changed engine API. This file does not repeat its tables. If the two differ, COPY_SPEC wins.

Related documents: `docs/PRD.md` (what and why), `docs/MVP.md` (what ships first), `docs/PROCESS_FLOW.md` (user and system flows), `docs/DESIGN.md` (all visual rules), `docs/SECURITY.md` (threats and permitted claims), `docs/TEST_PLAN.md` (acceptance numbers), `docs/BUILD_PLAN.md` (order of work).

## CONTEXT

DeadInk is a static web app. An office (for example a co-operative credit society) records deposits. Every deposit produces two proofs:

- **Copy:** the whole locked Book, signed. It travels to the customer's phone as an Animated code, a file or a GIF. One Copy restores every entry it holds.
- **Receipt:** the customer's own entry plus six Blocks in a still QR code, shown only for printing. Each Block is a linear blend of all earlier locked entries. An auditor puts the office's current Books into the equations on Receipts held by the public. A mismatch reveals which entry changed and restores its original value.

`docs/engine-reference/` holds planning code (Node, plain JavaScript). It MUST NOT be shipped or imported by the app.

| File | What it is |
|---|---|
| `spec-engine.mjs`, `spec-tests.mjs` | An engine written from this document alone by a separate reviewer. Follow it where this text is unclear |
| `test-vectors.json`, `make-test-vectors.mjs` | Fixed values for every format, computed two independent ways with identical results. The shipped engine MUST match them |
| `lib.mjs`, `sim.mjs`, `sim2.mjs`, `attack.mjs`, `qr-scan-test.mjs` | First prototype. Source of numbers marked MEASURED. Its key derivation differs from this document |

## TERMS (use these names in code, UI and documents)

| Term | Meaning |
|---|---|
| Book | One ledger belonging to one office. Has a `bookId`. |
| Entry | One record in a Book. Numbered 1, 2, 3… with no reuse. |
| Books | The office's current, editable, plaintext entries. |
| Locked entry | The 40-byte encrypted form of an entry. |
| Locked log | The office's append-only list of locked entries, one packed byte array. |
| Block | 40 bytes: a blend of locked entries. Six per paper Receipt, none in a Copy. |
| Fingerprint | 16 bytes: truncated hash chain over all earlier locked entries. |
| Receipt | Own entry + six Blocks + Fingerprint + signature. On paper. |
| Copy, Copy file, Animated code, Frame | Defined in `docs/COPY_SPEC.md`. On screen a Copy is a "phone copy" and an Animated code is "the moving code". |
| Pocket | The Receipts and Copies held by the public. In the demo, a simulated store outside the office database. |
| Auditor kit | What the auditor holds: `bookId`, office verify key, first lock key `k0`. |
| Audit | Checking Books against Receipts and Copies. Produces one Verdict. |

## STACK

Versions are the current npm releases on 29 December 2026.

| Package | Version | Use |
|---|---|---|
| vite | 8.4.6 | Build. Static output only. |
| react, react-dom | 19.3.1 | UI |
| typescript | 7.1.2 | All source. The source brief says "JavaScript"; TypeScript compiles to it and CloudShader requires it. |
| tailwindcss, @tailwindcss/vite | 4.3.5 | Styling through `@theme` tokens in `docs/DESIGN.md` |
| react-router | 8.5.5 | Six routes, declarative mode |
| clsx, tailwind-merge | 2.1.1, 3.7.3 | `cn()` for CloudShader |
| qrcode | 1.5.4 | QR encoding with mixed segments |
| zxing-wasm | 3.1.9 | QR decoding (reader build only) |
| omggif | 1.0.10 | Writing and reading GIFs |
| @noble/curves | 2.5.2 | Fallback only, when built-in Ed25519 or X25519 is missing |
| @noble/hashes, @noble/ciphers | 2.5.1, 2.5.0 | Per-entry work (`src/engine/bulk.ts`): ratchet, lock, tag, hash chain. Condition in `docs/COPY_SPEC.md`, "ENGINE API" |
| vitest | 5.1.2 | Engine tests |
| @playwright/test | 1.66.1 | Flow tests and visual comparison |

Constraints:

- MUST NOT add a server, a database service, analytics, or any AI, SaaS or Web3 dependency.
- MUST use the browser's Web Crypto for Ed25519, X25519 and HKDF, and for AES-CTR, HMAC and SHA-256 outside `src/engine/bulk.ts`. Built-in support starts at: Ed25519 Chrome 137, Firefox 129, Safari 17; X25519 Chrome 133, Firefox 130, Safari 17 ([sign](https://caniuse.com/mdn-api_subtlecrypto_sign_ed25519), [importKey Ed25519](https://caniuse.com/mdn-api_subtlecrypto_importkey_ed25519), [importKey X25519](https://caniuse.com/mdn-api_subtlecrypto_importkey_x25519)). Detect the feature at start and load `@noble/curves` only if missing.
- MUST be served over HTTPS (or `localhost`). Web Crypto and the camera are unavailable on a plain `http://` LAN address, so a phone cannot use the laptop's IP address.
- MUST self-host `zxing_reader.wasm` (imported from the package with `?url`, so it always matches the installed version) and set `prepareZXingModule({ overrides: { locateFile } })`. The library otherwise fetches it from a CDN, which breaks offline use.
- MUST NOT use jsQR. MEASURED: it reads a clean version 16 code but read 0 of 125 degraded version 13 codes, where zxing-wasm read 121 of 125.
- MUST load the QR decoder and the worker during the first visit, so the demo keeps working if the network drops.
- `.gitignore` MUST contain `docs/design-reference/` and the root `*.webp` before the first commit. They show another designer's work and MUST NOT be published.
- Host: Vercel, https://deadink.vercel.app (30 December 2026). Only `dist/` is uploaded. Any other static host works if it serves HTTPS and rewrites unknown paths to `index.html`.

## ARCHITECTURE

```mermaid
flowchart LR
  subgraph Browser[One browser, no server]
    UI[Routes: / counter copy receipt books audit]
    ENG[engine: pure functions]
    W[engine worker]
    TR[transfer: split, link, file, gif]
    OFF[(Office store)]
    POC[(Pocket store)]
    AUD[(Auditor kit)]
  end
  UI --> ENG
  UI --> W --> ENG
  UI --> TR
  UI --> OFF
  UI --> POC
  UI --> AUD
  UI -- Animated code, file or GIF --> PH[Phone: /copy keeps the Copy]
  PH -- Animated code, file or GIF --> UI
  UI -- still QR on paper --> PA[Paper Receipt]
  PA -- camera or image --> UI
```

### File layout

```text
src/
  engine/            no React, no DOM, no storage
    gf256.ts         field tables, axpy, inverse
    entry.ts         encode/decode the 32-byte entry
    lock.ts          key ratchet, lock, unlock
    blend.ts         coefficients, blocks, fingerprint
    receipt.ts       build, sign, parse, verify
    copy.ts          make a Copy, read its header
    office.ts        open a book, issue a receipt, record many entries, auditor kit
    bulk.ts          the same locking without waiting, for large Books
    bytes.ts         Base32, Base64, comparison
    audit.ts         syndrome, locate, solve, verdict
    keys.ts          Ed25519, X25519, feature detection, fallback
    index.ts         public API
  transfer/          no React; formats in docs/COPY_SPEC.md
    split.ts         chunks, repair symbols, sender, receiver
    link.ts          frame to link and back
    file.ts          binary and text Copy files, file names
    gif.ts           make and read GIFs, run through gif.worker.ts and gif-client.ts
    fit.ts           chunk size that suits the sending screen
    share.ts         share menu and saving (browser only)
  worker/            engine.worker.ts (audit and bulk recording), client.ts (one worker for the whole visit)
  store/             demo.ts (three separate stores and every action), seed.ts, storage.ts
  qr/                encode.ts, decode.ts, camera.ts
  components/        shared UI, animated-code.tsx, copy-actions.tsx, scanner.tsx, hero-sky.tsx, ui/cloud-shader.tsx
  routes/            Landing, Counter, Copy, Receipt, Books, Audit
  lib/utils.ts       cn()
public/fonts/        Selawik and Noto Sans (₹ only), each with its OFL licence file
public/images/       pictures A to R from docs/DESIGN.md
scripts/recovery-sweep.ts   optional: runs the shipped engine, writes the chart data for the landing page
```

`src/engine` MUST NOT import from any other folder of `src`. This keeps it testable in Node.

## DATA FORMATS

All integers are big-endian. All text is UTF-8.

### Entry, 32 bytes

| Offset | Size | Field |
|---|---|---|
| 0 | 4 | entry number, starting at 1 |
| 4 | 4 | time, Unix seconds |
| 8 | 4 | member number |
| 12 | 1 | type: 1 = deposit, 2 = correction |
| 13 | 6 | amount in paise |
| 19 | 13 | short label, zero-padded, cut on a character boundary |

The Audit re-creates locked entries from Books, so the encoding MUST be byte-identical every time. Books MUST store these fields only, never a second formatted copy.

### Locked entry, 40 bytes

`locked = AES-256-CTR(encKey_i, zero counter) XOR (entry || tag)`, where `tag` is the first 8 bytes of `HMAC-SHA256(macKey_i, entry)`.

Per-entry keys come from a one-way ratchet:

```text
k_i     = SHA-256("r" || k_(i-1))          entry i uses k_i; k0 is never used directly
encKey_i = SHA-256("DEADINK-v1-enc" || k_i)
macKey_i = SHA-256("DEADINK-v1-mac" || k_i)
```

- The office app MUST keep only the newest `k_i` and delete earlier ones, so a thief who copies the office database cannot open receipts.
- The tag is required by the algorithm, not only for security. It proves a restored entry is genuine, and it makes two different edits linearly independent, which the locate step needs.

### Copy, 113 + 40 × count bytes

Header, chain head, packed locked log, signature: `docs/COPY_SPEC.md`, "COPY FORMAT". It reuses the locked entries above unchanged. The version byte of a Receipt is 0x01, and a Frame starts with 0x02; a Copy starts with ASCII `DKCP`.

### Receipt payload, 357 bytes

| Offset | Size | Field |
|---|---|---|
| 0 | 1 | version = 0x01 |
| 1 | 4 | `bookId`, random |
| 5 | 32 | own entry, plaintext |
| 37 | 240 | six blocks of 40 bytes |
| 277 | 16 | Fingerprint of entries 1 to n-1 |
| 293 | 64 | Ed25519 signature over bytes 0 to 292 |

`n` is the entry number inside the own entry. The receipt covers entries 1 to n-1. It does not cover itself: entry n is protected by later receipts and by its own plaintext copy.

The source brief specifies six blocks and does not mention the Fingerprint. It is added to close a tested attack (see `docs/SECURITY.md`, T5) and does not change the QR size.

### Still QR code (paper Receipt only)

The Animated code has its own sizes and correction level, below.

- Text: `https://<host>/receipt#` in byte mode, followed by the payload as unpadded Base32 (`A-Z2-7`, 572 characters) in alphanumeric mode, as two segments.
- The payload sits after `#`, so it is never sent to the host.
- Error correction level M. Result: version 16, 81×81 modules, 89×89 with the required 4-module quiet zone. MEASURED with a 31-character prefix. Recheck if the host name is longer than 40 characters.
- Print: 4 printer dots per module on a 58 mm, 203 dpi printer = 0.50 mm modules, 44.5 mm code. On 80 mm paper use 6 dots = 66.8 mm.
- Screen, before printing: at least 3 CSS px per module, pure dark on pure white, no logo, no rounded modules.
- Camera: the code needs at least 2.5 image px per module, so at least 223 px across in the frame. MEASURED with synthetic blur, tilt, noise and JPEG: 20 of 20 at 2.5 px, 15 of 20 at 2 px. Real phones are UNTESTED (`docs/TEST_PLAN.md`, S1 to S5).

### Animated code sizes

Splitting, repair symbols, frame layout and speeds: `docs/COPY_SPEC.md`, "ANIMATED CODE". CALCULATED with the installed `qrcode` package, level L, for link prefixes of 25 and 38 characters:

| Chunk size | Copy size | QR version | Modules with quiet zone |
|---|---|---|---|
| 300 bytes | under 8 KB (up to 197 entries) | 13 | 77 |
| 800 bytes | under 200 KB (up to about 5,000 entries) | 21 to 22 | 109 to 113 |
| 1,200 bytes | larger | 26 to 27 | 129 to 133 |

- One version MUST be used for all frames of one Copy, so the picture does not change size.
- Each module MUST be a whole number of device pixels and SHOULD be at least 3 CSS px. At 1,200 bytes a 358 px wide phone screen gives only about 2.7, so the sending screen picks a smaller chunk size, down to 300 bytes (`src/transfer/fit.ts`). The transfer then takes longer. The chunk size is fixed when playback starts, because a new one makes every receiver start again.
- Real cameras: UNTESTED.
- The camera needs about 330 px across for the largest frames at 2.5 image px per module.

## ALGORITHMS

Arithmetic is in GF(2^8) with polynomial 0x11D. Each block is 40 independent byte columns that share the same coefficients.

### Coefficients

`seed = SHA-256("DEADINK-v1-coef" || bookId)`. Row for receipt n, block b (0 to 5): the first n-1 bytes of AES-256-CTR keystream with key `seed` and counter block `n (4 bytes) || b (1 byte) || 11 zero bytes`. Byte j-1 is the coefficient of entry j. Coefficients are public and can be derived from the receipt alone, so nothing needs to survive a wipe for them.

### Record a deposit

```text
issue(n):
  block_b = sum over j < n of coef(n,b,j) * locked_j        for b = 0..5
  fingerprint = first 16 bytes of h_(n-1), where h_0 = 32 zero bytes, h_j = SHA-256(h_(j-1) || locked_j)
  sign, append locked_n to the locked log, advance the ratchet
```

Blocks and Copies MUST be computed from the append-only locked log, not from Books. An edit to Books therefore does not leak into later Receipts or Copies.

The Copy is made after the new entry is in the locked log, so it includes that entry and its header holds `h_n`. `recordMany` skips the Blocks and Receipts; bulk entries have no Receipt, and one Copy is made at the end.

### Audit

Input: Books, Receipts and Copies in any mix (at least one), Auditor kit. Output: one Verdict. The steps below are for Receipts. Copies are checked first and their entries become known values: `docs/COPY_SPEC.md`, "Audit rules for Copies". `docs/engine-reference/spec-engine.mjs` implements these steps (its `FIX` option set) and passed the cases in `docs/TEST_PLAN.md`.

1. Check each receipt: format, `bookId`, signature. Drop failures with a per-receipt reason (`NOT_A_RECEIPT`, `WRONG_BOOK`, `BAD_SIGNATURE`, `DUPLICATE` for an identical payload). Continue with the rest. Two different signed receipts with the same entry number: `CONTRADICTION`.
2. Compare each receipt's own entry with the same entry in Books. Record a difference as a finding, and use the receipt's copy from here on. Lock all entries with `k0`.
3. Compute the syndrome: `S = blocks - coefficients * locked entries`, one row per block (m = 6 × receipts), 40 columns. Missing entries count as zero.
4. If S is all zero and nothing before the newest receipt is missing: check Fingerprints. If one differs, the Verdict is `NEED_MORE_RECEIPTS`, reason `FINGERPRINT_MISMATCH`. If they match, the Verdict is `BALANCED` only when step 2 recorded no finding; otherwise `CHANGED`.
5. If entries are missing: solve for exactly those entries by Gauss-Jordan elimination. An entry is recovered if its row has no free variable. If all equations are consistent and every recovered tag opens, go to step 7. Otherwise go to step 6.
6. Locate unknown edits. First eliminate the missing entries from the equations; m and S below mean what is left. Let r = rank(S) and c = the number of columns of S that are not all zero. If r ≥ min(m-1, c), there are too many changes to single out: solve for every entry from the receipts alone, ignoring Books. If that system is inconsistent, `CONTRADICTION`; if it fixes every entry, continue at step 7; otherwise `NEED_MORE_RECEIPTS`. An entry j is a suspect if its coefficient column lies in the column space of S (test it against the left null space of S). If the suspects number exactly r, solve for them; if fewer, the Verdict is `CONTRADICTION`; if more, `NEED_MORE_RECEIPTS`. A solved entry whose tag does not open, or that differs from the own entry on a loaded receipt, means `CONTRADICTION`.
7. Check a Fingerprint only when every entry it covers is known. Any mismatch means `CONTRADICTION`. Then: if Books were empty, the Verdict is `REBUILT`, complete or partial. If Books were not empty and entries are still unresolved, `NEED_MORE_RECEIPTS`, carrying what was found so far. Otherwise `CHANGED`.
8. Count what covers each finding. `receipts`: Receipts with a higher entry number, plus the entry's own Receipt if loaded. `copies`: Copies whose count is at least the entry number.

The column rule in step 6 was found while building. Without it, a dozen amount-only edits were reported as `CONTRADICTION`, which blames honest receipts.

Overlapping audits of one Book MUST share one key derivation (`src/engine/audit.ts`).

An audit covers entries up to the highest loaded Receipt number or Copy count. Later entries are not checked and the UI MUST say so.

Step 6 is the Metzner-Kapturowski technique, published in 1990 for "replicated file disagreement location" (IEEE Transactions on Information Theory 36(4), 911-917; [later analysis](https://elib.dlr.de/207534/1/2409.18488v1.pdf)). DeadInk MUST credit it as standard maths.

### Verdicts

| Code | Meaning | Carries |
|---|---|---|
| `BALANCED` | Books match every Receipt and Copy | newest entry number covered |
| `CHANGED` | Entries edited or missing, all located and restored | findings: entry number, member number, `edited` or `missing`, original, current, number of Receipts and of Copies |
| `REBUILT` | Books were empty; entries recovered, all or part | recovered, total = highest loaded Receipt number or Copy count, list still missing |
| `NEED_MORE_RECEIPTS` | A change exists but cannot be fully pinned down | reason, findings so far |
| `TWO_VERSIONS` | Only without a Copy: older Receipts agree on one history, newer ones on another | entry, both values, receipt numbers either side |
| `CONTRADICTION` | Receipts and Copies cannot all be true. Refused, nothing restored | all loaded Receipt numbers and Copy counts; the engine cannot say which one is false |

`TWO_VERSIONS` is found by trying each cut in receipt order when step 6 or 7 returns `CONTRADICTION`: exactly one cut must exist where both sides decode alone and disagree. It is not in the source brief. It is tried for up to 30 loaded receipts; above that the case returns `CONTRADICTION`, which is safe.

The engine MUST NOT return a guessed value under any Verdict.

### Capacity

| | Phone copy | Paper Receipt |
|---|---|---|
| Deleted entries, one proof | all it holds | up to 6 |
| Edited entries, one proof | all it holds | up to 3 |
| Whole Book wiped, one proof | every entry up to its count | its own entry; everything only if the Book has up to 7 entries |
| Whole Book wiped, many proofs | not needed | about 30% of all Receipts, simulated |
| Size | 113 + 40 × count bytes | 357 bytes, always |
| Carrier | phone screen, file, GIF | one printed QR code |
| Book size | 120,000 entries | issued up to 120,000; paper-only rebuilds measured to 1,500, larger UNTESTED |

`MAX_ENTRIES` is 120,000. At the limit the office MUST refuse and start a new Book. One still QR code holds at most 2,953 bytes, about 70 locked entries, so a Copy MUST NOT be printed as one code.

Paper Receipts in detail:

| Case | Limit |
|---|---|
| Missing entries, positions known | up to 6 per receipt |
| Edited entries, positions unknown | up to 3 with one receipt; 4 worked in 298 of 300 runs; 5 or more need another receipt |
| Edits to amounts only, positions unknown, many receipts | about 10 can be singled out, because only about 11 columns differ. Beyond that, enough receipts to rebuild the whole Book are needed. Test E19, E20 |
| Full wipe | about 30% of receipts. See `docs/TEST_PLAN.md` |

### Demo Receipts and Copies

- "Take one phone copy" gives the newest Copy in the Pocket not yet loaded. The Pocket gets a new Copy after each deposit, after "Add five customers" and after each bulk run.
- "Take one paper receipt" gives the newest Receipt not yet loaded. Only receipts 32 and later cover entry 31.
- Forged receipt, false content: claims entry 20 with a different amount, random blocks and Fingerprint, valid signature. Load it with receipts 28 and 30, or add it to receipts already loaded. MEASURED: `CONTRADICTION` in 150 of 150 for each of: untouched Books, entry 31 edited, entry 31 deleted, added to the ten after a wipe, added to the ten after a restore.

### Choosing ten receipts for a paper-only wipe

Not needed when a Copy is loaded.

For N entries and i = 0 to 9, take receipt `round(N - i*(N-1)/10)`. MEASURED: full recovery in 40 of 40 runs at each of N = 31, 36, 40, 50 and 60; it fails above 70, because ten receipts supply 60 equations and 10 own entries. Ten receipts picked at random from 36 give a full rebuild only about one time in five, so the demo MUST use this rule and say so.

## STORAGE

One IndexedDB database `deadink`, binary stored as bytes. `localStorage` MUST NOT hold Books, Receipts or Copies: it stops at about 5 MB. The keys are separate because the demo depends on what an attacker can and cannot reach.

| Key | Content | Reached by ATTACK |
|---|---|---|
| `office` | Books, packed locked log, newest `k_i`, hash chain head, signing key | Yes, erased |
| `pocket` | Paper Receipts by entry number, the newest three Copies, the forged Receipts | No |
| `auditor` | Auditor kit | No |
| `my-copy` | The Copy collected on `/copy`. On a real phone this is the customer's own storage | No |

- "Start again" clears `office`, `pocket` and `auditor`. `my-copy` stays until the user removes it on `/copy`.
- Browsers may clear stored data, so `/copy` MUST advise saving a file too.
- If IndexedDB is unavailable, the app runs in memory and says so.
- The signing key is stored in readable form. This is acceptable for the demo only. A pilot MUST use a non-extractable key.
- After ATTACK the Counter MUST stay disabled until a demo reset, even after a rebuild, because the office keys are gone. A rebuild restores Books for viewing and auditing under the same `bookId` and Auditor kit.
- The two forged receipts for the demo MUST be created at set-up, while the signing key exists, and stored in `pocket` under a separate `forged` field.
- Seed data: 30 made-up entries, so the judge's deposit is entry 31 and five later customers bring the Book to 36, matching the flow tests.

## THE AUDITOR'S LOCK

| Stage | Source of `k0` | Claim allowed |
|---|---|---|
| MVP | Random, created at set-up, stored in the Auditor kit in the same browser | "Records are locked." MUST NOT say only the auditor can open them |
| By 10 January | `HKDF-SHA256(X25519(office one-time key, auditor public key), salt = bookId, info = "DEADINK-v1-book")`. The office deletes the one-time private key and `k0` after the first ratchet step; the Auditor kit holds the office's one-time public key | "Only the outside auditor holds the key" |

Nothing else changes between the stages, so Receipts and Copies made under either stage use the same format. MEASURED in Node: the full derivation runs on Web Crypto alone.

**Built:** the second stage. `openBook()` in `src/engine/office.ts` creates the auditor's key pair, derives `k0`, and returns only the first ratchet step to the office.

## OFFLINE

The build writes `sw.js` with the full file list (`vite.config.ts`). After one visit the app opens and audits with no network. Pages come from the network first, files from the cache.

## PERFORMANCE

- The Audit and bulk recording MUST run in `engine.worker.ts` and post progress; making a GIF MUST run in `gif.worker.ts`. The page stays responsive.
- 100,000 entries MUST record, copy and audit without freezing the page. Time and memory: UNKNOWN until test E26.
- MEASURED on the planning laptop in Node: a paper-only wipe of 400 entries with 120 receipts, including creating the data, takes under 0.2 s; 1,500 entries takes about 4 s. Phone speed is UNKNOWN.
- Camera frames: at most 1280 px on the long edge, stop all tracks on success, cancel, page hide and route change. For a still code one decode attempt every 150 ms is enough. For an Animated code, decode the next camera picture as soon as the last is done, because 150 ms would miss frames at 10 per second.
- GIFs of large Copies are far bigger than the file. Show `estimateGifBytes` before making one.

## INPUT HANDLING

- Everything decoded from a QR code, image, GIF or Copy file is untrusted. Limit the length to a Copy of 120,000 entries before allocating memory. Check exact length, version and `bookId` before use. A frame's length, chunk size, segment and symbol MUST agree with each other and with the frames already collected. Never navigate to a scanned URL; read only the part after `#`.
- Render labels as text, never as HTML.
- A camera failure MUST always leave the image-upload path available.

Field reports that informed these rules: IcyZip, [A browser QR scanner without BarcodeDetector or a CDN](https://dev.to/icyzip/a-browser-qr-scanner-without-barcodedetector-or-a-cdn-3joc) (self-host the decoder, bound the work, release the camera); Thibaut Mélen, [Why your QR code doesn't scan](https://dev.to/qrcode-ai-com/why-your-qr-code-doesnt-scan-9-causes-tested-with-5-scanners-3emn) (five scanners all read down to 2.5 px per module; dark on light; 4-module border).

## CLOUDSHADER

The user supplied Aceternity's `CloudShader`. Create `src/components/ui/cloud-shader.tsx` with the supplied source and `src/lib/utils.ts` with `cn()`. Keep the exports `CloudShader` and `CloudShaderProps`. The project has no `components.json`, so the shadcn command does not apply. `HeroSky.tsx` wraps it, mounts and unmounts it, and releases its WebGL context; prop values, fallback and off-screen rules are in `docs/DESIGN.md`, section 3. Report every deviation from the supplied source.

## UNRESOLVED

- Real-phone results for the still code and the Animated code.
- Phone performance for collecting and auditing large Copies.
- Source photographs for the landing page (see `docs/DESIGN.md`).
