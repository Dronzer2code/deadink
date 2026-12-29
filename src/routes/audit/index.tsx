import { X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell, Confirm, WithDemo, type ConfirmHandle } from "@/components/app-shell";
import { ArrowButton } from "@/components/arrow-button";
import { chooseTen, type Finding } from "@/engine/audit";
import { count } from "@/lib/format";
import { restore, type Demo } from "@/store/demo";
import { DifferencesSheet, Result } from "./result";
import { Scanner, type CameraState, type Problem } from "./scanner";
import { useAudit } from "./use-audit";

/** Pause between the ten receipts, so people can follow the count. */
const STEP_MS = 350;
const pause = () => new Promise((resolve) => setTimeout(resolve, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STEP_MS));

export default function Audit() {
  return (
    <AppShell title="Check The Books" intro="You are the outside auditor. Members bring you their receipts." reset>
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
  const receipts = demo.pocket.receipts;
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

  const load = useCallback((payloads: Uint8Array[]) => {
    setNotice(null);
    void add(payloads);
  }, [add]);
  const unreadable = useCallback((problem: Problem) => {
    if (problem === "code") reject("NOT_A_RECEIPT");
    else if (problem === "repeat") reject("DUPLICATE");
    else setNotice("No receipt found in this picture. Load another image.");
  }, [reject]);

  const takeOne = () => {
    const next = receipts.findLast((payload) => !has(payload));
    if (next) load([next]);
    else setNotice("Every receipt is already loaded.");
  };

  async function collectTen() {
    setCollecting(true);
    setNotice("This set was chosen in advance because it is known to work.");
    await audit.clear();
    for (const n of chooseTen(receipts.length)) {
      await add([receipts[n - 1]]);
      await pause();
    }
    setCollecting(false);
  }

  /** Keeps the comparison meaningful: a forgery needs honest receipts beside it. */
  function tryForged(kind: "badSignature" | "falseContent") {
    const forged = demo.pocket.forged[kind];
    if (kind === "badSignature") return load([forged]);
    const company = wiped
      ? chooseTen(receipts.length).map((n) => receipts[n - 1])
      : loaded.length < 2 ? [receipts[27], receipts[29]] : [];
    load([...company.filter((payload) => !has(payload)), forged]);
  }

  async function putBack() {
    const [first] = toRestore;
    const rebuilt = verdict?.code === "REBUILT";
    await restore(toRestore);
    setNotice(
      rebuilt ? `The register is back. ${count(toRestore.length, "entry", "entries")}.`
        : toRestore.length === 1 ? `Entry ${first.n} is back in the books.`
        : `${toRestore.length} entries are back in the books.`,
    );
  }

  return (
    <>
      <div className="no-print">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,440px)_1fr] lg:gap-[17px] desk:grid-cols-[552px_1fr]">
          <div className="flex flex-col gap-4">
            <Scanner camera={camera} onCamera={setCamera} onPayloads={load} onUnreadable={unreadable} isLoaded={has} />
            {loaded.length > 0 && (
              <section aria-label="Loaded receipts">
                <div className="flex items-center justify-between">
                  <h2 className="text-ui">{count(loaded.length, "receipt")} loaded</h2>
                  <button type="button" onClick={() => void audit.clear()} className="h-11 text-small underline underline-offset-4">Clear receipts</button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {loaded.map(({ id, n }) => (
                    <li key={id}>
                      <button type="button" onClick={() => void audit.remove(id)} aria-label={`Remove receipt ${n}`} className="flex h-12 min-w-12 items-center gap-1.5 border border-tile-line bg-white px-3 text-ui tabular-nums hover:border-control">
                        {n} <X strokeWidth={1.5} className="size-3.5 text-muted" aria-hidden />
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
          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            <div>
              <ArrowButton variant="outline" className="w-full" disabled={collecting} onClick={takeOne}>Take one from the Pocket</ArrowButton>
              <p className="mt-2 text-small text-copy">Stands in for a customer handing over a receipt.</p>
            </div>
            <div>
              <ArrowButton variant="outline" className="w-full" busy={collecting} onClick={collectTen}>Collect ten receipts</ArrowButton>
              <p className="mt-2 text-small text-copy">
                {receipts.length > 60 ? "Ten receipts rebuild up to 60 entries. This book has more, so some will stay missing." : "This set was chosen in advance because it is known to work."}
              </p>
            </div>
            <div>
              <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <ArrowButton variant="outline" className="w-full min-w-0" disabled={collecting} onClick={() => tryForged("falseContent")}>Signed, but false</ArrowButton>
                <ArrowButton variant="outline" className="w-full min-w-0" disabled={collecting} onClick={() => tryForged("badSignature")}>Bad signature</ArrowButton>
              </div>
              <p className="mt-2 text-small text-copy">Try a forged receipt. Both should be refused.</p>
            </div>
          </div>
          {wiped && loaded.length < chooseTen(receipts.length).length && <p className="mt-6 text-small text-copy">Below 30% of receipts a full rebuild is risky, unless the receipts are well spread like this set.</p>}
        </section>

        <Confirm
          ref={confirmRestore} onConfirm={putBack}
          title={verdict?.code === "REBUILT" ? "Put the register back?" : toRestore.length === 1 ? "Restore the entry?" : "Restore all?"}
          action={verdict?.code === "REBUILT" ? "Put it back" : "Restore"}
          text={`This writes ${count(toRestore.length, "original entry", "original entries")} into the office's books.`}
        />
      </div>
      <DifferencesSheet verdict={verdict} receipts={loaded.map(({ n }) => n)} />
    </>
  );
}
