# DeadInk

**After every deposit, the customer's phone takes home the office's whole book, locked. Wipe the office, and one phone brings back every entry up to that moment.**

DeadInk is a hackathon project for the Cybersecurity track. It protects a small office's register, such as a credit society's deposit book, against ransomware and against a dishonest office. The backup sits where the office cannot reach it: with its customers.

- **On a phone:** a moving QR code carries the whole locked book to the phone's camera. It can also be saved as a file, shared, or saved as a GIF.
- **On paper:** a printed receipt with a still QR code carries a blended piece of every earlier entry. One stranger's receipt shows which entry was changed and what it said.

Every person, amount and test result in it is made up or simulated. It has no customers.

## Try it

Live demo: https://deadink.vercel.app

```bash
npm install
npm run dev        # http://localhost:5173
```

1. **Counter:** deposit ₹5,000. The moving code appears. Save the copy as a file.
2. **Books:** press ATTACK. Everything is gone.
3. **Audit:** load the file you saved, or press "Take one phone copy". The whole book is back.
4. **Counter:** start again, deposit, and add five customers. **Books:** secretly change entry 31.
5. **Audit:** take one paper receipt. It names the entry and its original amount.
6. **Audit:** try a forged receipt. It is refused.

"Add 10,000 entries" on the Counter shows the same thing with a book of real size.

Scanning with a phone needs an HTTPS address, because browsers block the camera and encryption on plain `http://` network addresses.

## How it works

1. Each entry is encrypted with its own key, and a tag proves it is genuine. Only the auditor's key opens it.
2. **Phone copy:** all encrypted entries, signed by the office. The moving code cuts it into pieces and adds repair pieces, so missed pictures do not matter and a phone can start at any moment.
3. **Paper receipt:** the customer's own entry, six blocks and a signed fingerprint. Each block is a blend of all earlier encrypted entries, using arithmetic in GF(2^8).
4. **Audit:** the auditor compares the office's books with a copy, or puts them into the equations on a paper receipt. Either way it shows which entries changed and gives back the originals.

Both are made from an append-only log, so an edit to the books never reaches a later receipt or copy.

None of the building blocks is new. Animated QR codes (TXQR, 2018) and encrypted backups on users' devices both exist, and patents cover some of this ground. Error-correcting codes let a scratched CD keep playing, the method that finds an edited entry was published by Metzner and Kapturowski in 1990, and linking receipts together goes back to Haber and Stornetta (1991) and Rivest and Smith (2007). See `docs/RESEARCH.md`.

Everything runs in the browser. There is no server, no tracking and no AI in the product.

## Results

Simulated, using made-up books, of 400 entries unless stated, measured with the engine in this repository.

| What happened | Needed | Result |
|---|---|---|
| Everything wiped, books of 1 to 100,000 entries | 1 phone copy | Every entry back in 156 of 156 runs, one of them with 100,000 entries |
| One to hundreds of entries edited or deleted | 1 phone copy | All found and restored |
| 1 entry edited | 1 paper receipt | 600 of 600 found and restored |
| 5 entries deleted | 1 paper receipt | 150 of 150 restored |
| 20 entries deleted | 4 paper receipts | 150 of 150 restored |
| Books untouched | 1 paper receipt | 0 false alarms in 600 |
| Garbled false receipt with a valid signature, among 3 | 3 paper receipts | Never accepted in 300 |
| Everything wiped, paper only | 30% of all receipts | 99% rebuilt on average, 86% in the worst of 3,000 runs |

## Limits

- A copy or receipt knows nothing about later entries. A paper receipt protects only the entries before its own.
- One paper receipt works out about six missing entries. Rebuilding a wiped book from paper alone takes about 30% of all receipts.
- Every phone holds everyone's locked records. If the auditor's key leaks, all of them open. If it is lost, no copy can be read.
- Sending a copy by email stores it, locked, with the mail provider. That is a cloud.
- The moving code flashes quickly, which can affect people with photosensitive epilepsy. It can be paused, and the file does the same job.
- When only one receipt covers an entry, DeadInk shows that the paper and the books disagree. It cannot say which one is honest.
- If the office tampers with the receipt software, old and new receipts contradict each other. That is only seen when both kinds are checked.
- A deposit taken with a handwritten receipt is invisible to DeadInk.
- One book holds up to 1,20,000 entries.
- In this demo the auditor's key is kept in the same browser as everything else. In real use it belongs on the auditor's own device.
- Do not use it with real personal data without legal advice.

## Checks

```bash
npm test                 # engine: about 80 seconds
npx playwright install chromium-headless-shell webkit
npm run test:e2e         # the whole demo, offline use, printing, accessibility
npm run sweep            # measures the recovery chart again: about 6 minutes
```

The browser tests have passed in Chromium. They have not been run in Safari's engine yet, and neither still nor moving codes have been tried on real phones.

## Deploy

The live demo runs on Vercel, at https://deadink.vercel.app. Only the built site is uploaded, not this repository.

`npm run build` writes a static site to `dist/`. Any static host with HTTPS works, as long as unknown paths are sent to `index.html`. Settings for Netlify, Cloudflare Pages (`public/_headers`, `public/_redirects`) and Vercel (`vercel.json`) are included.

## Credits

- [CloudShader](https://ui.aceternity.com) by Aceternity UI: the drifting sky, unchanged, in `src/components/ui/cloud-shader.tsx`.
- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), [qrcode](https://github.com/soldair/node-qrcode), [omggif](https://github.com/deanm/omggif), [noble-curves, noble-hashes and noble-ciphers](https://github.com/paulmillr/noble-curves), [React](https://react.dev), [React Router](https://reactrouter.com), [Tailwind CSS](https://tailwindcss.com), [Lucide](https://lucide.dev), [Vite](https://vite.dev).
- Fonts: [Selawik](https://github.com/microsoft/Selawik) by Microsoft and Noto Sans by Google, both under the SIL Open Font License.
- Pictures: see [docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md).
- The landing page layout follows a design shared on Dribbble. Its name, logo, words and photographs are not used.
- Built with AI coding assistance (Claude Code). The product itself uses no AI.

Planning documents, the threat model and the test plan are in [`docs/`](docs/).
