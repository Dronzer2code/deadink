import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell, Confirm, WithDemo, type ConfirmHandle } from "@/components/app-shell";
import { ArrowButton } from "@/components/arrow-button";
import { Scanner, type CameraState, type Problem } from "@/components/scanner";
import { chooseTen, type Finding } from "@/engine/audit";
import { count, number } from "@/lib/format";
import { recorded, restore, type Demo } from "@/store/demo";
import { DifferencesSheet, Result } from "./result";
import { useAudit } from "./use-audit";

/** Pause between the ten receipts, so people can follow the count. */
const STEP_MS = 350;
/** Ten paper receipts rebuild at most this many entries. */
const TEN_REBUILD = 60;
const pause = () => new Promise((resolve) => setTimeout(resolve, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STEP_MS));
const paper = (payloads: Uint8Array[]) => payloads.map((bytes) => ({ kind: "receipt" as const, bytes }));

export default function Audit() {
  return (
    <AppShell title="Check The Books" intro="You are the outside auditor. Members bring you their phone copies and paper receipts." reset>
      <WithDemo>{(demo) => <Desk demo={demo} />}</WithDemo>
    </AppShell>
  );
}

function Desk({ demo }: { demo: Demo }) {
  const audit = useAudit(demo);
  const { loaded, verdict, add, reject, has } = audit;
  const [camera, setCamera] = useState<CameraState>("off");
  const [notice, setNotice] = useState<string | null>(null);
  const [collecting, setCollecting] = useState(false);
  const [toRestore, setToRestore] = useState<Finding[]>([]);
  const confirmRestore = useRef<ConfirmHandle>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { receipts, copies } = demo.pocket;
  const total = recorded(demo);
  const tenWork = total <= TEN_REBUILD && receipts.size >= total;
  const wiped = (demo.office?.books.length ?? 0) === 0;

  // On a phone the result sits below the scanner, so bring it into view.
  const outcome = verdict && `${verdict.code} ${loaded.length}`;
  const before = useRef(outcome);
  useEffect(() => {
    if (outcome && outcome !== before.current && !collecting && innerWidth < 1024) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "center" });
    }
    before.current = outcome;
  }, [outcome, collecting]);

  const loadReceipts = useCallback((payloads: Uint8Array[]) => {
    setNotice(null);
    void add(paper(payloads));
  }, [add]);
  const loadCopy = useCallback((bytes: Uint8Array) => {
    setNotice(null);
    void add([{ kind: "copy", bytes }]);
  }, [add]);
  const unreadable = useCallback((problem: Problem) => {
    if (problem === "code") reject("receipt", "NOT_A_RECEIPT");
    else if (problem === "repeat") reject("receipt", "DUPLICATE");
    else if (problem === "unfinished") setNotice("That was only part of a copy. Film the moving code, or load the whole GIF or file.");
    else setNotice("Nothing was found in this file. Load another one.");
  }, [reject]);

  const takeOne = () => {
    const next = [...receipts.values()].findLast((payload) => !has("receipt", payload));
    if (next) loadReceipts([next]);
    else setNotice("Every receipt is already loaded.");
  };

  const ten = () => chooseTen(total).flatMap((n) => receipts.get(n) ?? []);

  async function collectTen() {
    setCollecting(true);
    setNotice("This set was chosen in advance because it is known to work.");
    await audit.clear();
    for (const payload of ten()) {
      await add(paper([payload]));
      await pause();
    }
    setCollecting(false);
  }

  /** Keeps the comparison meaningful: a forgery needs honest receipts beside it. */
  function tryForged(kind: "badSignature" | "falseContent") {
    const forged = demo.pocket.forged[kind];
    if (kind === "badSignature") return loadReceipts([forged]);
    const company = wiped && tenWork ? ten() : loaded.length < 2 ? [receipts.get(28)!, receipts.get(30)!] : [];
    loadReceipts([...company.filter((payload) => !has("receipt", payload)), forged]);
  }

  async function putBack() {
    const [first] = toRestore;
    const rebuilt = verdict?.code === "REBUILT";
    await restore(toRestore);
    setNotice(
      rebuilt ? `The register is back. ${count(toRestore.length, "entry", "entries")}.`
        : toRestore.length === 1 ? `Entry ${first.n} is back in the books.`
        : `${number(toRestore.length)} entries are back in the books.`,
    );
  }

  const partial = verdict?.code === "REBUILT" && verdict.recovered < verdict.total;

  return (
    <>
      <div className="no-print">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-[17px] desk:grid-cols-[552px_1fr]">
          <div className="flex flex-col gap-4">
            <Scanner
              camera={camera} onCamera={setCamera} onReceipts={loadReceipts} onCopy={loadCopy} onProblem={unreadable}
              isLoaded={(payload) => has("receipt", payload)} hint="Point it at a phone's moving code or a paper receipt."
            />
            {loaded.length > 0 && (
              <section aria-label="Loaded items">
                <div className="flex items-center justify-between">
                  <h2 className="text-ui">{count(loaded.length, "item")} loaded</h2>
                  <button type="button" onClick={() => void audit.clear()} className="h-11 text-small underline underline-offset-4">Clear all</button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {loaded.map(({ id, kind, n }) => (
                    <li key={id}>
                      <button type="button" onClick={() => void audit.remove(id)} aria-label={kind === "copy" ? `Remove the copy of ${n} entries` : `Remove receipt ${n}`} className="flex h-12 min-w-12 items-center gap-1.5 border border-tile-line bg-white px-3 text-ui tabular-nums hover:border-control">
                        {kind === "copy" ? `Copy of ${number(n)}` : n} <X strokeWidth={1.5} className="size-3.5 text-muted" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
          <Result
            state={audit} camera={camera} notice={notice} headingRef={heading}
            actions={{
              onRestore: (findings) => { setToRestore(findings); confirmRestore.current?.open(); },
              onPrint: () => print(),
              onClear: () => void audit.clear(),
            }}
          />
        </div>

        <section aria-labelledby="aids" className="mt-6 bg-stone p-6 lg:p-8">
          <h2 id="aids" className="text-card">For the demo</h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <ArrowButton variant="outline" className="w-full" disabled={collecting} onClick={() => loadCopy(copies[0])}>Take one phone copy</ArrowButton>
              <p className="mt-2 text-small text-copy">Stands in for one customer's phone. It holds the whole book.</p>
            </div>
            <div>
              <ArrowButton variant="outline" className="w-full" disabled={collecting} onClick={takeOne}>Take one paper receipt</ArrowButton>
              <p className="mt-2 text-small text-copy">Finds a change. It cannot rebuild a wiped book alone.</p>
            </div>
            <div>
              <ArrowButton variant="outline" className="w-full" busy={collecting} disabled={!tenWork} onClick={collectTen}>Collect ten receipts</ArrowButton>
              <p className="mt-2 text-small text-copy">
                {tenWork ? "Paper only. This set was chosen in advance because it is known to work." : `Ten paper receipts rebuild up to ${TEN_REBUILD} entries. This book has more, so use a phone copy.`}
              </p>
            </div>
            <div>
              <div className="grid gap-2">
                <ArrowButton variant="outline" className="w-full min-w-0" disabled={collecting} onClick={() => tryForged("falseContent")}>Signed, but false</ArrowButton>
                <ArrowButton variant="outline" className="w-full min-w-0" disabled={collecting} onClick={() => tryForged("badSignature")}>Bad signature</ArrowButton>
              </div>
              <p className="mt-2 text-small text-copy">Try a forged receipt. Both should be refused.</p>
            </div>
          </div>
        </section>

        <Confirm
          ref={confirmRestore} onConfirm={putBack}
          title={partial ? "Put back only part of the register?" : verdict?.code === "REBUILT" ? "Put the register back?" : toRestore.length === 1 ? "Restore the entry?" : "Restore all?"}
          action={verdict?.code === "REBUILT" ? "Put it back" : "Restore"}
          text={partial ? `Only ${count(toRestore.length, "entry", "entries")} of ${number(verdict.total)} came back. The rest stay missing until you add a phone copy or more receipts.` : `This writes ${count(toRestore.length, "original entry", "original entries")} into the office's books.`}
        />
      </div>
      <DifferencesSheet verdict={verdict} loaded={loaded} />
    </>
  );
}
