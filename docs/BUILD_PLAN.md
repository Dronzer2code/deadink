# BUILD_PLAN.md: DeadInk order of work

## PURPOSE

Tells a build agent what to do, in what order, and when each step is finished.

## CURRENT STATE, 30 December 2026

| Step | State |
|---|---|
| 0 | Open: 0.1, 0.2, 0.3 and 0.5 need the user. 0.4 is replaced by the finished `/receipt` page |
| 1 to 4 | Built and tested |
| 5 | Deployed to https://deadink.vercel.app on 30 December. The wipe and restore flow passed there in Chromium. Open: scan and film tests on real phones |
| 6 | README, slides (`submission/deadink-slides.pptx`), screenshots and a silent captioned demo video (`submission/deadink-demo.webm`) made. Open: team names, voice-over if wanted, repository link, submitting |
| 7 | Built: auditor's lock, printing, `TWO_VERSIONS`, offline install. Open: trial with 20 people |
| 8 | Built and tested in Chromium: phone copy and moving code (`docs/COPY_SPEC.md`), decided by the user on 30 December. Open: real phones (S6 to S11), patent check before any pilot |

All tests were run again after step 8 (`docs/TEST_PLAN.md`). Slides, screenshots and the video (`scripts/record-demo.ts`) were made again for the new flow. In the video a button stands in for the customer's phone, and a caption says so.

## READ BEFORE STARTING

`docs/PRD.md`, `docs/MVP.md`, `docs/TRD.md`, `docs/COPY_SPEC.md`, then the document named in each step. `AGENT.md` applies to any new `.md` file.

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
| 0.5 | Scan tests S1, S3, S6 and S9 on two phones (`docs/TEST_PLAN.md`) | USER | Results recorded. If they fail, apply the fallback in `docs/TEST_PLAN.md` |

## STEP 1: PROJECT AND ENGINE

1. `git init`. Add the `.gitignore` entries required by `docs/TRD.md` before the first commit. Create the Vite React TypeScript project in the repository root, keeping `docs/`, `AGENT.md` and `FINAL_VERDICT_CYBER.md`. Pin the versions in `docs/TRD.md`.
2. Write `src/engine/` with fixed test vectors first, then the code.
3. Write tests E1 to E21 as separate files.

Done when: the engine matches `docs/engine-reference/test-vectors.json` and tests E1 to E21 meet their pass conditions.

## STEP 2: COUNTER AND RECEIPT

Depends on step 1.

1. `src/store/` with the separate stores, seed data of 30 made-up entries, demo reset.
2. `src/qr/encode.ts`; `/counter`; `/receipt`.

Done when: flow tests 1 and 2 pass, and a phone opens the laptop's code using the HTTPS preview. The laptop's own network address does not work (`docs/TRD.md`).

## STEP 3: BOOKS AND AUDIT

Depends on step 2.

1. `/books`: table, edit, delete, ATTACK.
2. `src/qr/decode.ts` with the self-hosted decoder; camera and image input.
3. The engine worker; `/audit` with every Verdict and the exact texts in `docs/PROCESS_FLOW.md`.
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
2. Run flow tests and scan tests S1, S2, S5, S6, S9 and S10 on the live address. All except S5 need the USER.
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

## STEP 8: PHONE COPY AND MOVING CODE

State: in progress. Depends on steps 1 to 4. The first three parts can run in parallel because `docs/COPY_SPEC.md` fixes their interfaces.

1. Engine: packed locked log, `copy.ts`, `recordMany`, audit with Copies, limit of 120,000. Done when E1 to E26 pass.
2. Transfer: `src/transfer/`. Done when T1 to T8 pass.
3. Documents: every file in `docs/`, then README.
4. Screens and storage: IndexedDB, `/counter`, `/copy`, `/audit`, `/books`, landing lines in `docs/DESIGN.md`, section 4.12. Done when flow tests 1 to 17 pass.
5. Results filled in `docs/TEST_PLAN.md`, `docs/SECURITY.md` and README. Pending cells MUST NOT be filled without a run.
6. Video, slides and screenshots made again from `docs/DEMO.md`.
7. S6 to S11 on real phones: USER, after the approved deployment.

## WORKING RULES

- Finish a step's check before starting a step that depends on it.
- If a real result is worse than the planning number, report it and update the documents. Do not adjust the test.
- Do not change the Receipt, Copy or Frame format without updating the test vectors and `docs/TRD.md` or `docs/COPY_SPEC.md`.
- Keep the list of deviations from the supplied CloudShader source and from the reference design in the README.
- Commit after each step. Do not push or deploy without the user's approval.

## RISKS

| Risk | Sign | Response |
|---|---|---|
| Dense code fails on real phones | S1 fails | Larger code, then level L, then two codes. Never fewer than six blocks |
| Registration closes early | Unstop form closed on 1 January | USER contacts the organiser at once |
| Judges mark down for no AI | Rubric mentions AI | Prepared answer in `docs/DEMO.md`; win on tests, deployment and accessibility |
| Reference photographs cannot be used | They belong to others | Replacement images specified in `docs/DESIGN.md` |
| Live camera fails on stage | S2 or S9 unstable | Copy file, "Take one phone copy", recording |
| Moving code too slow or unreadable on real phones | S6 or S9 fails | Slow speed, larger code, smaller chunks; file and share always work |
| Flashing harms or excludes someone | Flash analysis fails | Start slower or paused; ask before showing the code to an audience |
| Judges call it "only a backup" | Hard question | Prepared answer in `docs/DEMO.md`; show the paper Receipt finding an edit |
