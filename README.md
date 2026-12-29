# DeadInk

**Every receipt secretly carries a piece of everyone else's record. Delete one person's deposit, and a stranger's receipt brings it back.**

DeadInk is a hackathon project for the Cybersecurity track. It protects a small office's register, such as a credit society's deposit book, against ransomware and against a dishonest office. The backup is spread across the receipts that customers already hold.

Every person, amount and test result in it is made up or simulated. It has no customers.

## Try it

```bash
npm install
npm run dev        # http://localhost:5173
```

1. **Counter:** deposit ₹5,000, then add five customers.
2. **Books:** play the crooked manager. Change or delete entry 31.
3. **Audit:** take one stranger's receipt. It names the entry and its original amount.
4. **Books:** press ATTACK. **Audit:** collect ten receipts, and the register comes back.
5. **Audit:** try a forged receipt. It is refused.

Scanning with a phone needs an HTTPS address, because browsers block the camera and encryption on plain `http://` network addresses.

## How it works

1. Each entry is encrypted with its own key, and a tag proves it is genuine.
2. A receipt's QR code holds the customer's own entry, six blocks and a signed fingerprint. Each block is a blend of all earlier encrypted entries, using arithmetic in GF(2^8).
3. The auditor encrypts the office's current books again and puts them into the equations on a receipt. If they do not balance, something changed.
4. The way they fail shows which entry changed and gives back the original.

The maths is standard. Error-correcting codes let a scratched CD keep playing, and the method that finds an edited entry was published by Metzner and Kapturowski in 1990. Linking receipts together is also old: see Haber and Stornetta (1991) and Rivest and Smith's floating receipts (2007). We have not found an earlier system that puts coded pieces of a whole register onto ordinary customers' receipts to restore it.

Everything runs in the browser. There is no server, no tracking and no AI in the product.

## Results

Simulated, using made-up books of 400 entries, measured with the engine in this repository.

| What happened | Receipts | Result |
|---|---|---|
| 1 entry edited | 1 | 600 of 600 found and restored |
| 5 entries deleted | 1 | 150 of 150 restored |
| 20 entries deleted | 4 | 150 of 150 restored |
| Books untouched | 1 | 0 false alarms in 600 |
| Garbled false receipt with a valid signature, among 3 | 3 | Never accepted in 300 |
| Everything wiped | 30% of all | 99% rebuilt on average, 86% in the worst of 3,000 runs |

## Limits

- The newest entry is not protected until a later customer gets a receipt.
- Below about 30% of receipts, a full rebuild is risky.
- When only one receipt covers an entry, DeadInk shows that the paper and the books disagree. It cannot say which one is honest.
- If the office tampers with the receipt software, old and new receipts contradict each other. That is only seen when both kinds are checked.
- A deposit taken with a handwritten receipt is invisible to DeadInk.
- One book holds up to 1,500 entries.
- In this demo the auditor's key is kept in the same browser as everything else. In real use it belongs on the auditor's own device.
- Do not use it with real personal data without legal advice.

## Checks

```bash
npm test                 # engine: about 80 seconds
npx playwright install chromium-headless-shell webkit
npm run test:e2e         # the whole demo, offline use, printing, accessibility
npm run sweep            # measures the recovery chart again: about 6 minutes
```

The browser tests have passed in Chromium. They have not been run in Safari's engine yet, and scanning has not been tried on real phones.

## Deploy

`npm run build` writes a static site to `dist/`. Any static host with HTTPS works, as long as unknown paths are sent to `index.html`. Settings for Netlify, Cloudflare Pages (`public/_headers`, `public/_redirects`) and Vercel (`vercel.json`) are included.

## Credits

- [CloudShader](https://ui.aceternity.com) by Aceternity UI: the drifting sky, unchanged, in `src/components/ui/cloud-shader.tsx`.
- [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), [qrcode](https://github.com/soldair/node-qrcode), [noble-curves](https://github.com/paulmillr/noble-curves), [React](https://react.dev), [React Router](https://reactrouter.com), [Tailwind CSS](https://tailwindcss.com), [Lucide](https://lucide.dev), [Vite](https://vite.dev).
- Fonts: [Selawik](https://github.com/microsoft/Selawik) by Microsoft and Noto Sans by Google, both under the SIL Open Font License.
- Pictures: see [docs/IMAGE_CREDITS.md](docs/IMAGE_CREDITS.md).
- The landing page layout follows a design shared on Dribbble. Its name, logo, words and photographs are not used.
- Built with AI coding assistance (Claude Code). The product itself uses no AI.

Planning documents, the threat model and the test plan are in [`docs/`](docs/).
