# BUILD_PLAN.md: DeadInk order of work

## PURPOSE

Tells a build agent what to do, in what order, and when each step is finished.

## CURRENT STATE, 29 December 2026

| Step | State |
|---|---|
| 0 | Open: 0.1, 0.2, 0.3 and 0.5 need the user. 0.4 is replaced by the finished `/receipt` page |
| 1 to 4 | Built and tested |
| 5 | Not deployed. Needs a host and the user's approval |
| 6 | README, slides (`submission/deadink-slides.pptx`), screenshots and a silent captioned demo video (`submission/deadink-demo.webm`) made. Open: team names, voice-over if wanted, repository link, submitting |
| 7 | Built: auditor's lock, printing, `TWO_VERSIONS`, offline install. Open: trial with 20 people |

## READ BEFORE STARTING

`docs/PRD.md`, `docs/MVP.md`, `docs/TRD.md`, then the document named in each step. `AGENT.md` applies to any new `.md` file.

## FIXED DATES

| Date (IST) | Event | Who |
|---|---|---|
| 1 January 2027, 23:59 | Register on Unstop | User |
| 2 January 2027 | MVP complete | Agent and user |
| 9 January 2027 | Second stage complete, final submission | Agent and user |
| 21 to 25 January 2027 | Live online round, if shortlisted | User |

Agent work is not what limits these dates. The code and texts come to roughly 90,000 tokens, about 11 minutes of writing; installs, test runs and screenshot comparison are extra and not estimated. The steps marked USER depend on people and should start first.

## STEP 0: START FIRST, IN PARALLEL

| Id | Task | Who | Done when |
|---|---|---|---|
| 0.1 | Register on Unstop | USER | Confirmation received |
| 0.2 | Ask contact@beyondtomorrowsummit.com: which date is enforced, video length, team size, rule on AI-assisted coding | USER | Answers added to `docs/RESEARCH.md` |
| 0.3 | Choose host and domain | USER | Name recorded in `docs/TRD.md` |
| 0.4 | Make one page that shows a version 16 QR code with the payload from `docs/engine-reference/test-vectors.json`, and a printable copy. Deploy it to the chosen HTTPS host as a private preview | Agent, after the USER approves the deployment | Page opens on a phone |
| 0.4b | Approve or replace pictures A to R. CC0 pictures are in place (`docs/IMAGE_CREDITS.md`) | USER | Approved |
| 0.5 | Scan tests S1 and S3 on two phones (`docs/TEST_PLAN.md`) | USER | Results recorded. If they fail, apply the fallback in `docs/TEST_PLAN.md` before step 2 |

## STEP 1: PROJECT AND ENGINE

1. `git init`. Add the `.gitignore` entries required by `docs/TRD.md` before the first commit. Create the Vite React TypeScript project in the repository root, keeping `docs/`, `AGENT.md` and `FINAL_VERDICT_CYBER.md`. Pin the versions in `docs/TRD.md`.
2. Write `src/engine/` with fixed test vectors first, then the code.
3. Write tests E1 to E21 as separate files.

Done when: the engine matches `docs/engine-reference/test-vectors.json` and tests E1 to E21 meet their pass conditions.

## STEP 2: COUNTER AND RECEIPT

Depends on step 1.

1. `src/store/` with the three separate keys, seed data of 30 made-up entries, demo reset.
2. `src/qr/encode.ts`; `/counter`; `/receipt`.

Done when: flow tests 1 and 2 pass, and a phone opens a receipt from the laptop screen using the HTTPS preview. The laptop's own network address does not work (`docs/TRD.md`).

## STEP 3: BOOKS AND AUDIT

Depends on step 2.

1. `/books`: table, edit, delete, ATTACK.
2. `src/qr/decode.ts` with the self-hosted decoder; camera and image input.
3. `src/worker/audit.worker.ts`; `/audit` with every Verdict and the exact texts in `docs/PROCESS_FLOW.md`.
4. Ten-receipt set and forged receipt cases.

Done when: flow tests 3 to 10 pass. Flow test 10 is repeated on the deployed site in step 5.

## STEP 4: DESIGN SYSTEM AND LANDING PAGE

Can run beside steps 1 to 3 after the project exists. Follow `docs/DESIGN.md`.

1. Theme tokens, font, shared components (button with boxed arrow, cards, glass panel, stat tile).
2. `CloudShader` and `cn()` from the user's supplied source.
3. Landing sections, top to bottom. Compare each with its crop in `docs/design-reference/` before starting the next.
4. Apply the same components to the four app screens.

Done when: every item in the visual checklist passes at 1440 px and 390 px.

## STEP 5: DEPLOY AND CHECK

Depends on steps 3 and 4.

1. Production build, security headers, deploy to the HTTPS host.
2. Run flow tests and scan tests S1, S2 and S5 on the live address. S2 and S1 need the USER.
3. Time the demo.

Done when: the MVP definition of done in `docs/MVP.md` is met.

## STEP 6: SUBMISSION PACK

README, video script, slides, screenshots from `docs/DEMO.md`. Recording the video: USER, or screen capture by the agent with the user's approval.

Done when: the submission checklist in `docs/DEMO.md` is complete. Submitting and publishing the repository need the user's explicit approval.

## STEP 7: SECOND STAGE

1. Auditor's lock (`docs/TRD.md`). After it passes its tests, update the permitted claims in `docs/SECURITY.md`.
2. Printed receipts and "Print differences"; scan tests S3 and S4.
3. `TWO_VERSIONS`.
4. Installable offline version.
5. Trial with 20 people: USER.
6. Update results, video and slides if anything changed. Submit by 9 January.

## WORKING RULES

- Finish a step's check before starting a step that depends on it.
- If a real result is worse than the planning number, report it and update the documents. Do not adjust the test.
- Do not change the receipt format after step 2 without updating the test vectors and `docs/TRD.md`.
- Keep the list of deviations from the supplied CloudShader source and from the reference design in the README.
- Commit after each step. Do not push or deploy without the user's approval.

## RISKS

| Risk | Sign | Response |
|---|---|---|
| Dense code fails on real phones | S1 fails | Larger code, then level L, then two codes. Never fewer than six blocks |
| Registration closes early | Unstop form closed on 1 January | USER contacts the organiser at once |
| Judges mark down for no AI | Rubric mentions AI | Prepared answer in `docs/DEMO.md`; win on tests, deployment and accessibility |
| Reference photographs cannot be used | They belong to others | Replacement images specified in `docs/DESIGN.md` |
| Live camera fails on stage | S2 unstable | Image upload, Pocket, recording |
