# TRD.md: DeadInk technical requirements

## PURPOSE

Defines how DeadInk is implemented: stack, modules, data formats, algorithms, limits. An agent building DeadInk MUST follow the formats here exactly, because every receipt depends on them.

Related documents: `docs/PRD.md` (what and why), `docs/MVP.md` (what ships first), `docs/PROCESS_FLOW.md` (user and system flows), `docs/DESIGN.md` (all visual rules), `docs/SECURITY.md` (threats and permitted claims), `docs/TEST_PLAN.md` (acceptance numbers), `docs/BUILD_PLAN.md` (order of work).

## CONTEXT

DeadInk is a static web app. An office (for example a co-operative credit society) records deposits. Every deposit produces a receipt with a QR code. The QR code carries the customer's own entry plus six blocks; each block is a linear blend of all earlier entries in locked (encrypted) form. An auditor puts the office's current books into the equations on receipts held by the public. A mismatch reveals which entry changed and restores its original value.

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
| Block | 40 bytes: a blend of locked entries. Six per receipt. |
| Fingerprint | 16 bytes: truncated hash chain over all earlier locked entries. |
| Receipt | Own entry + six Blocks + Fingerprint + signature. |
| Pocket | The set of receipts held by the public. In the demo, a simulated store outside the office database. |
| Auditor kit | What the auditor holds: `bookId`, office verify key, first lock key `k0`. |
| Audit | Checking Books against receipts. Produces one Verdict. |

## STACK

Versions are the current npm releases on 29 December 2026.

| Package | Version | Use |
|---|---|---|
| vite | 8.4.6 | Build. Static output only. |
| react, react-dom | 19.3.1 | UI |
| typescript | 7.1.2 | All source. The source brief says "JavaScript"; TypeScript compiles to it and CloudShader requires it. |
| tailwindcss, @tailwindcss/vite | 4.3.5 | Styling through `@theme` tokens in `docs/DESIGN.md` |
| react-router | 8.5.5 | Five routes, declarative mode |
| clsx, tailwind-merge | 2.1.1, 3.7.3 | `cn()` for CloudShader |
| qrcode | 1.5.4 | QR encoding with mixed segments |
| zxing-wasm | 3.1.9 | QR decoding (reader build only) |
| @noble/curves | 2.5.2 | Fallback only, when built-in Ed25519 or X25519 is missing |
| vitest | 5.1.2 | Engine tests |
| @playwright/test | 1.66.1 | Flow tests and visual comparison |

Constraints:

- MUST NOT add a server, a database service, analytics, or any AI, SaaS or Web3 dependency.
- MUST use the browser's Web Crypto for AES-CTR, HMAC, SHA-256, HKDF, Ed25519 and X25519. Built-in support starts at: Ed25519 Chrome 137, Firefox 129, Safari 17; X25519 Chrome 133, Firefox 130, Safari 17 ([sign](https://caniuse.com/mdn-api_subtlecrypto_sign_ed25519), [importKey Ed25519](https://caniuse.com/mdn-api_subtlecrypto_importkey_ed25519), [importKey X25519](https://caniuse.com/mdn-api_subtlecrypto_importkey_x25519)). Detect the feature at start and load `@noble/curves` only if missing.
- MUST be served over HTTPS (or `localhost`). Web Crypto and the camera are unavailable on a plain `http://` LAN address, so a phone cannot use the laptop's IP address.
- MUST self-host `zxing_reader.wasm` (imported from the package with `?url`, so it always matches the installed version) and set `prepareZXingModule({ overrides: { locateFile } })`. The library otherwise fetches it from a CDN, which breaks offline use.
- MUST NOT use jsQR. MEASURED: it reads a clean version 16 code but read 0 of 125 degraded version 13 codes, where zxing-wasm read 121 of 125.
- MUST load the QR decoder and the worker during the first visit, so the demo keeps working if the network drops.
- `.gitignore` MUST contain `docs/design-reference/` and the root `*.webp` before the first commit. They show another designer's work and MUST NOT be published.
- Host: UNRESOLVED (user's choice). Any static host works if it serves HTTPS and rewrites unknown paths to `index.html`.

## ARCHITECTURE

```mermaid
flowchart LR
  subgraph Browser[One browser, no server]
    UI[Routes: / counter receipt books audit]
    ENG[engine: pure functions]
    W[audit.worker]
    OFF[(Office store)]
    POC[(Pocket store)]
    AUD[(Auditor kit)]
  end
  UI --> ENG
  UI --> W --> ENG
  UI --> OFF
  UI --> POC
  UI --> AUD
  UI -- QR on screen or paper --> PH[Phone: /receipt#payload]
  PH -- QR shown to camera, or image file --> UI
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
    office.ts        open a book, issue a receipt, auditor kit
    bytes.ts         Base32, Base64, comparison
    audit.ts         syndrome, locate, solve, verdict
    keys.ts          Ed25519, X25519, feature detection, fallback
    index.ts         public API
  worker/            audit.worker.ts, client.ts (one worker for the whole visit)
  store/             demo.ts (three separate stores and every action), seed.ts, storage.ts
  qr/                encode.ts, decode.ts, camera.ts
  components/        shared UI, HeroSky.tsx, ui/cloud-shader.tsx
  routes/            Landing, Counter, Receipt, Books, Audit
  lib/utils.ts       cn()
public/fonts/        Selawik and Noto Sans (₹ only), each with its OFL licence file
public/images/       pictures A to R from docs/DESIGN.md
scripts/recovery-sweep.ts   optional: runs the shipped engine, writes the chart data for the landing page
```

`src/engine` MUST NOT import from any other folder. This keeps it testable in Node.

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

### QR encoding

- Text: `https://<host>/receipt#` in byte mode, followed by the payload as unpadded Base32 (`A-Z2-7`, 572 characters) in alphanumeric mode, as two segments.
- The payload sits after `#`, so it is never sent to the host.
- Error correction level M. Result: version 16, 81×81 modules, 89×89 with the required 4-module quiet zone. MEASURED with a 31-character prefix. Recheck if the host name is longer than 40 characters.
- Print: 4 printer dots per module on a 58 mm, 203 dpi printer = 0.50 mm modules, 44.5 mm code. On 80 mm paper use 6 dots = 66.8 mm.
- Screen: at least 3 CSS px per module, pure dark on pure white, no logo, no rounded modules.
- Camera: the code needs at least 2.5 image px per module, so at least 223 px across in the frame. MEASURED with synthetic blur, tilt, noise and JPEG: 20 of 20 at 2.5 px, 15 of 20 at 2 px. Real phones are UNTESTED; this is the first task in `docs/BUILD_PLAN.md`.

## ALGORITHMS

Arithmetic is in GF(2^8) with polynomial 0x11D. Each block is 40 independent byte columns that share the same coefficients.

### Coefficients

`seed = SHA-256("DEADINK-v1-coef" || bookId)`. Row for receipt n, block b (0 to 5): the first n-1 bytes of AES-256-CTR keystream with key `seed` and counter block `n (4 bytes) || b (1 byte) || 11 zero bytes`. Byte j-1 is the coefficient of entry j. Coefficients are public and can be derived from the receipt alone, so nothing needs to survive a wipe for them.

### Issue a receipt

```text
issue(n):
  block_b = sum over j < n of coef(n,b,j) * locked_j        for b = 0..5
  fingerprint = first 16 bytes of h_(n-1), where h_0 = 32 zero bytes, h_j = SHA-256(h_(j-1) || locked_j)
  sign, append locked_n to the locked log, advance the ratchet
```

Blocks MUST be computed from the append-only locked log, not from Books. An edit to Books therefore does not leak into later receipts.

### Audit

Input: Books, one or more receipts, Auditor kit. Output: one Verdict. `docs/engine-reference/spec-engine.mjs` implements these steps (its `FIX` option set) and passed the cases in `docs/TEST_PLAN.md`.

1. Check each receipt: format, `bookId`, signature. Drop failures with a per-receipt reason (`NOT_A_RECEIPT`, `WRONG_BOOK`, `BAD_SIGNATURE`, `DUPLICATE` for an identical payload). Continue with the rest. Two different signed receipts with the same entry number: `CONTRADICTION`.
2. Compare each receipt's own entry with the same entry in Books. Record a difference as a finding, and use the receipt's copy from here on. Lock all entries with `k0`.
3. Compute the syndrome: `S = blocks - coefficients * locked entries`, one row per block (m = 6 × receipts), 40 columns. Missing entries count as zero.
4. If S is all zero and nothing before the newest receipt is missing: check Fingerprints. If one differs, the Verdict is `NEED_MORE_RECEIPTS`, reason `FINGERPRINT_MISMATCH`. If they match, the Verdict is `BALANCED` only when step 2 recorded no finding; otherwise `CHANGED`.
5. If entries are missing: solve for exactly those entries by Gauss-Jordan elimination. An entry is recovered if its row has no free variable. If all equations are consistent and every recovered tag opens, go to step 7. Otherwise go to step 6.
6. Locate unknown edits. First eliminate the missing entries from the equations; m and S below mean what is left. Let r = rank(S) and c = the number of columns of S that are not all zero. If r ≥ min(m-1, c), there are too many changes to single out: solve for every entry from the receipts alone, ignoring Books. If that system is inconsistent, `CONTRADICTION`; if it fixes every entry, continue at step 7; otherwise `NEED_MORE_RECEIPTS`. An entry j is a suspect if its coefficient column lies in the column space of S (test it against the left null space of S). If the suspects number exactly r, solve for them; if fewer, the Verdict is `CONTRADICTION`; if more, `NEED_MORE_RECEIPTS`. A solved entry whose tag does not open, or that differs from the own entry on a loaded receipt, means `CONTRADICTION`.
7. Check a Fingerprint only when every entry it covers is known. Any mismatch means `CONTRADICTION`. Then: if Books were empty, the Verdict is `REBUILT`, complete or partial. If Books were not empty and entries are still unresolved, `NEED_MORE_RECEIPTS`, carrying what was found so far. Otherwise `CHANGED`.
8. Count witnesses for each finding: receipts with a higher entry number, plus the entry's own receipt if loaded.

The column rule in step 6 was found while building. Without it, a dozen amount-only edits were reported as `CONTRADICTION`, which blames honest receipts.

Overlapping audits of one Book MUST share one key derivation (`src/engine/audit.ts`).

An audit covers entries up to the newest loaded receipt, including that receipt's own entry. Later entries are not checked and the UI MUST say so.

Step 6 is the Metzner-Kapturowski technique, published in 1990 for "replicated file disagreement location" (IEEE Transactions on Information Theory 36(4), 911-917; [later analysis](https://elib.dlr.de/207534/1/2409.18488v1.pdf)). DeadInk MUST credit it as standard maths.

### Verdicts

| Code | Meaning | Carries |
|---|---|---|
| `BALANCED` | Books match every receipt | newest entry number covered |
| `CHANGED` | Entries edited or missing, all located and restored | findings: entry number, member number, `edited` or `missing`, original, current, witnesses |
| `REBUILT` | Books were empty; entries recovered, all or part | recovered, total = newest loaded receipt number, list still missing |
| `NEED_MORE_RECEIPTS` | A change exists but cannot be fully pinned down | reason, findings so far |
| `TWO_VERSIONS` | Older receipts agree on one history, newer ones on another | entry, both values, receipt numbers either side |
| `CONTRADICTION` | Receipts cannot all be true. Refused, nothing restored | numbers of all loaded receipts; the engine cannot say which one is false |

`TWO_VERSIONS` is found by trying each cut in receipt order when step 6 or 7 returns `CONTRADICTION`: exactly one cut must exist where both sides decode alone and disagree. It is not in the source brief. It is tried for up to 30 loaded receipts; above that the case returns `CONTRADICTION`, which is safe.

The engine MUST NOT return a guessed value under any Verdict.

### Capacity

| Case | Limit |
|---|---|
| Missing entries, positions known | up to 6 per receipt |
| Edited entries, positions unknown | up to 3 with one receipt; 4 worked in 298 of 300 runs; 5 or more need another receipt |
| Edits to amounts only, positions unknown, many receipts | about 10 can be singled out, because only about 11 columns differ. Beyond that, enough receipts to rebuild the whole Book are needed. Test E19, E20 |
| Full wipe | about 30% of receipts. See `docs/TEST_PLAN.md` |
| Book size | MUST stop at 1,500 entries, then start a new Book. Larger sizes are untested |

### Demo receipts

- "Take one from the Pocket" gives the newest receipt not yet loaded. Only receipts 32 and later cover entry 31.
- Forged receipt, false content: claims entry 20 with a different amount, random blocks and Fingerprint, valid signature. Load it with receipts 28 and 30, or add it to receipts already loaded. MEASURED: `CONTRADICTION` in 150 of 150 for each of: untouched Books, entry 31 edited, entry 31 deleted, added to the ten after a wipe, added to the ten after a restore.

### Choosing ten receipts for the live wipe

For N entries and i = 0 to 9, take receipt `round(N - i*(N-1)/10)`. MEASURED: full recovery in 40 of 40 runs at each of N = 31, 36, 40, 50 and 60; it fails above 70, because ten receipts supply 60 equations and 10 own entries. Ten receipts picked at random from 36 give a full rebuild only about one time in five, so the demo MUST use this rule and say so.

## STORAGE

`localStorage`, JSON, binary as Base64. Three keys, kept separate because the demo depends on what an attacker can and cannot reach.

| Key | Content | Reached by ATTACK |
|---|---|---|
| `deadink.office.v1` | Books, locked log, newest `k_i`, hash chain head, signing key | Yes, erased |
| `deadink.pocket.v1` | Receipts handed out | No |
| `deadink.auditor.v1` | Auditor kit | No |

- The signing key in `localStorage` is acceptable for the demo only. A pilot MUST use a non-extractable key in IndexedDB.
- After ATTACK the Counter MUST stay disabled until a demo reset, even after a rebuild, because the office keys are gone. A rebuild restores Books for viewing and auditing under the same `bookId` and Auditor kit.
- The two forged receipts for the demo MUST be created at set-up, while the signing key exists, and stored in `deadink.pocket.v1` under a separate `forged` field.
- Seed data: 30 made-up entries, so the judge's deposit is entry 31 and five later customers bring the Book to 36, matching the demo script.

## THE AUDITOR'S LOCK

| Stage | Source of `k0` | Claim allowed |
|---|---|---|
| MVP | Random, created at set-up, stored in the Auditor kit in the same browser | "Records are locked." MUST NOT say only the auditor can open them |
| By 10 January | `HKDF-SHA256(X25519(office one-time key, auditor public key), salt = bookId, info = "DEADINK-v1-book")`. The office deletes the one-time private key and `k0` after the first ratchet step; the Auditor kit holds the office's one-time public key | "Only the outside auditor holds the key" |

Nothing else changes between the stages, so receipts issued under either stage use the same format. MEASURED in Node: the full derivation runs on Web Crypto alone.

**Built:** the second stage. `openBook()` in `src/engine/office.ts` creates the auditor's key pair, derives `k0`, and returns only the first ratchet step to the office.

## OFFLINE

The build writes `sw.js` with the full file list (`vite.config.ts`). After one visit the app opens and audits with no network. Pages come from the network first, files from the cache.

## PERFORMANCE

- The Audit MUST run in `audit.worker.ts` and post progress, so the page stays responsive.
- MEASURED on the planning laptop in Node: a wipe of 400 entries with 120 receipts, including creating the data, takes under 0.2 s; 1,500 entries takes about 4 s. Phone speed is UNKNOWN.
- Camera frames: at most 1280 px on the long edge, one decode attempt every 150 ms, stop all tracks on success, cancel, page hide and route change.

## INPUT HANDLING

- Everything decoded from a QR code or image is untrusted. Check exact length, version and `bookId` before use. Never navigate to a scanned URL; read only the part after `#`.
- Render labels as text, never as HTML.
- A camera failure MUST always leave the image-upload path available.

Field reports that informed these rules: IcyZip, [A browser QR scanner without BarcodeDetector or a CDN](https://dev.to/icyzip/a-browser-qr-scanner-without-barcodedetector-or-a-cdn-3joc) (self-host the decoder, bound the work, release the camera); Thibaut Mélen, [Why your QR code doesn't scan](https://dev.to/qrcode-ai-com/why-your-qr-code-doesnt-scan-9-causes-tested-with-5-scanners-3emn) (five scanners all read down to 2.5 px per module; dark on light; 4-module border).

## CLOUDSHADER

The user supplied Aceternity's `CloudShader`. Create `src/components/ui/cloud-shader.tsx` with the supplied source and `src/lib/utils.ts` with `cn()`. Keep the exports `CloudShader` and `CloudShaderProps`. The project has no `components.json`, so the shadcn command does not apply. `HeroSky.tsx` wraps it, mounts and unmounts it, and releases its WebGL context; prop values, fallback and off-screen rules are in `docs/DESIGN.md`, section 3. Report every deviation from the supplied source.

## UNRESOLVED

- Hosting provider and domain name.
- Real-phone scan results.
- Phone performance for a 400-entry rebuild.
- Source photographs for the landing page (see `docs/DESIGN.md`).
