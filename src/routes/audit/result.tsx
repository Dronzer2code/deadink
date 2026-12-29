import type { ReactNode } from "react";
import { ArrowButton } from "@/components/arrow-button";
import type { Finding, Verdict, Version } from "@/engine/audit";
import type { RejectReason } from "@/engine/receipt";
import { count, rupees } from "@/lib/format";
import type { CameraState } from "./scanner";
import type { AuditState } from "./use-audit";

const REJECTED: Record<RejectReason, string> = {
  BAD_SIGNATURE: "Refused. The office did not sign this receipt.",
  WRONG_BOOK: "This receipt belongs to a different office.",
  NOT_A_RECEIPT: "This code is not a DeadInk receipt.",
  DUPLICATE: "That receipt is already loaded.",
};

type Actions = { onRestore: (findings: Finding[]) => void; onPrint: () => void; onClear: () => void };

/** One sentence about the last action, shown above the verdict. */
export function statusLine({ rejected, failed }: AuditState, notice: string | null): { text: string; bad: boolean } {
  if (failed) return { text: "The check could not finish. Add a receipt to try again.", bad: true };
  if (rejected) return { text: REJECTED[rejected], bad: true };
  return { text: notice ?? "", bad: false };
}

const isTrouble = (verdict: Verdict | null) => verdict?.code === "CONTRADICTION" || verdict?.code === "TWO_VERSIONS";

export function Result({ state, camera, notice, actions, headingRef }: {
  state: AuditState; camera: CameraState; notice: string | null; actions: Actions; headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { verdict, progress, loaded } = state;
  const status = statusLine(state, notice);
  const view = verdict ? describe(verdict, loaded.length, actions) : waiting(camera);
  const busy = progress && progress.done < progress.total;
  return (
    <section
      aria-label="Result" aria-live="polite" aria-busy={Boolean(busy)}
      className={`flex min-h-[420px] flex-col bg-white p-6 lg:min-h-[560px] lg:p-10 ${isTrouble(verdict) ? "border-l-4 border-danger" : ""}`}
    >
      <p role={status.bad ? "alert" : undefined} className={`min-h-6 text-small ${status.bad ? "font-semibold text-danger" : "text-muted"}`}>{status.text}</p>
      <h2 ref={headingRef} tabIndex={-1} role={isTrouble(verdict) ? "alert" : undefined} className="mt-4 text-[32px] leading-9 text-ink outline-none lg:text-[48px] lg:leading-[52.8px]">{view.heading}</h2>
      <p className="mt-4 text-body text-copy">{busy ? `Checking the books. ${progress.done} of ${progress.total} entries checked.` : view.sentence}</p>
      {view.extra}
      {view.buttons && <div className="mt-8 flex flex-col gap-3 md:flex-row md:flex-wrap">{view.buttons}</div>}
      {view.tiles && (
        <dl className="mt-auto grid gap-3 pt-10 md:grid-cols-3">
          {view.tiles.map(([label, value]) => (
            <div key={label} className="border border-tile-line p-4"><dt className="text-small text-muted">{label}</dt><dd className="mt-1 text-card text-royal tabular-nums">{value}</dd></div>
          ))}
        </dl>
      )}
    </section>
  );
}

type View = { heading: ReactNode; sentence: ReactNode; extra?: ReactNode; buttons?: ReactNode; tiles?: [string, ReactNode][] };

function waiting(camera: CameraState): View {
  if (camera === "asking") return { heading: "Allow the camera to scan.", sentence: "Or load receipt images instead." };
  if (camera === "denied") return { heading: "The camera is blocked.", sentence: "Load receipt images, or allow the camera in your browser settings." };
  if (camera === "none") return { heading: "No camera found.", sentence: "Load receipt images instead." };
  return { heading: "Scan one receipt to start.", sentence: "Any receipt issued after the entry in question will do." };
}

const Original = ({ children }: { children: ReactNode }) => <span className="block text-royal">Original: {children}.</span>;
const Witnesses = ({ value }: { value: number }) => (
  <p className="mt-3 text-body text-copy">{value === 1 ? "1 receipt covers this entry." : `${value} receipts cover this entry.`}</p>
);

function describe(verdict: Verdict, receipts: number, { onRestore, onPrint, onClear }: Actions): View {
  switch (verdict.code) {
    case "BALANCED":
      return {
        heading: `The books balance. ${count(verdict.covered, "entry", "entries")} checked.`,
        sentence: `Entries after receipt ${verdict.covered} are not covered.`,
        tiles: [["Receipts used", receipts], ["Entries checked", verdict.covered], ["Changes found", 0]],
      };
    case "CHANGED": {
      const { findings } = verdict;
      const print = <ArrowButton variant="outline" onClick={onPrint}>Print differences</ArrowButton>;
      if (findings.length > 1) {
        return {
          heading: `${findings.length} entries were changed.`,
          sentence: "Each one is listed with its original.",
          extra: <FindingList findings={findings} />,
          buttons: <><ArrowButton variant="ink" onClick={() => onRestore(findings)}>Restore all</ArrowButton>{print}</>,
        };
      }
      const [{ n, kind, original, current, witnesses }] = findings;
      const books = current ? rupees(current.paise) : "Nothing";
      const sameAmount = current?.paise === original.paise;
      return {
        heading: <>Entry {n} was {kind === "edited" ? "changed" : "deleted"}.<Original>{rupees(original.paise)}</Original></>,
        sentence: `Member ${original.member}. ${!current ? "It is missing from the books." : sameAmount ? "The amount is the same, but other details were changed." : `The books now say ${books}.`}`,
        extra: <Witnesses value={witnesses} />,
        buttons: <><ArrowButton variant="ink" onClick={() => onRestore(findings)}>Restore the entry</ArrowButton>{print}</>,
        tiles: [["Member", original.member], ["Books say", books], ["Receipt says", rupees(original.paise)]],
      };
    }
    case "REBUILT": {
      const left = verdict.stillMissing.length;
      return {
        heading: `${verdict.recovered} of ${verdict.total} entries rebuilt from ${count(receipts, "receipt")}.`,
        sentence: left ? `${count(left, "entry is", "entries are")} still missing. Add more receipts.` : `Every entry up to receipt ${verdict.total} is back.`,
        extra: (
          <>
            <div aria-hidden className="mt-6 h-1 bg-bar"><div className="h-full bg-royal transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(100 * verdict.recovered) / verdict.total}%` }} /></div>
            <FindingList findings={verdict.findings} rebuilt />
          </>
        ),
        buttons: <ArrowButton variant="ink" onClick={() => onRestore(verdict.findings)}>Put the register back</ArrowButton>,
      };
    }
    case "NEED_MORE_RECEIPTS":
      return {
        heading: "Something was changed.",
        sentence: "Add another receipt to find out what.",
        extra: verdict.findings.length > 0 && <><p className="mt-6 text-body">Found so far:</p><FindingList findings={verdict.findings} /></>,
      };
    case "TWO_VERSIONS":
      return {
        heading: "The office signed two histories.",
        sentence: `Receipts up to ${verdict.after} and receipts from ${verdict.before} on disagree. Nothing was restored.`,
        extra: <VersionList versions={verdict.versions} after={verdict.after} before={verdict.before} />,
        buttons: <ArrowButton variant="outline" onClick={onClear}>Clear receipts</ArrowButton>,
      };
    case "CONTRADICTION":
      return {
        heading: "These receipts contradict each other. Refused.",
        sentence: "At least one is false. Nothing was restored.",
        extra: <p className="mt-3 text-body text-copy">Remove a receipt from the list, or clear them all.</p>,
        buttons: <ArrowButton variant="outline" onClick={onClear}>Clear receipts</ArrowButton>,
      };
  }
}

function FindingList({ findings, rebuilt }: { findings: Finding[]; rebuilt?: boolean }) {
  return (
    <div tabIndex={0} role="region" aria-label={rebuilt ? "Restored entries" : "Changed entries"} className="mt-6 max-h-[300px] overflow-auto border border-tile-line">
      <table className="w-full text-left text-ui tabular-nums">
        <thead className="sticky top-0 bg-white text-small">
          <tr className="h-10 border-b border-rule">
            <th scope="col" className="px-4 font-semibold">Entry</th><th scope="col" className="px-2 font-semibold">Member</th>
            {!rebuilt && <th scope="col" className="px-2 text-right font-semibold">Books say</th>}
            <th scope="col" className="px-4 text-right font-semibold">Original</th>
          </tr>
        </thead>
        <tbody>
          {findings.map(({ n, original, current }) => (
            <tr key={n} className="h-11 border-b border-rule last:border-0">
              <td className="px-4">{n}</td><td className="px-2">{original.member}</td>
              {!rebuilt && <td className="px-2 text-right">{current ? rupees(current.paise) : "Nothing"}</td>}
              <td className="px-4 text-right">{rupees(original.paise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VersionList({ versions, after, before }: { versions: Version[]; after: number; before: number }) {
  const amount = (entry: Version["older"]) => (entry ? rupees(entry.paise) : "No such entry");
  return (
    <table className="mt-6 w-full border border-tile-line text-left text-ui tabular-nums">
      <thead className="text-small">
        <tr className="h-10 border-b border-rule">
          <th scope="col" className="px-4 font-semibold">Entry</th>
          <th scope="col" className="px-2 text-right font-semibold">Up to receipt {after}</th>
          <th scope="col" className="px-4 text-right font-semibold">From receipt {before}</th>
        </tr>
      </thead>
      <tbody>
        {versions.map(({ n, older, newer }) => (
          <tr key={n} className="h-11 border-b border-rule last:border-0"><td className="px-4">{n}</td><td className="px-2 text-right">{amount(older)}</td><td className="px-4 text-right">{amount(newer)}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

/** Paper version for the auditor's file. Only visible in print. */
export function DifferencesSheet({ verdict, receipts }: { verdict: Verdict | null; receipts: number[] }) {
  if (verdict?.code !== "CHANGED") return null;
  return (
    <section className="hidden p-[15mm] print:block">
      <style>{"@media print { @page { size: A4; margin: 0 } }"}</style>
      <h1 className="text-card">DeadInk audit: differences found</h1>
      <p className="mt-2 text-small">Simulated records. Checked against receipts {receipts.join(", ")}. Entries up to {verdict.covered} were covered.</p>
      <table className="mt-6 w-full border-collapse text-left text-small">
        <thead><tr>{["Entry", "Member", "Books say", "Receipt says", "Receipts covering it"].map((head) => <th key={head} className="border border-ink p-2">{head}</th>)}</tr></thead>
        <tbody>
          {verdict.findings.map(({ n, original, current, witnesses }) => (
            <tr key={n}>{[n, original.member, current ? rupees(current.paise) : "Missing", rupees(original.paise), witnesses].map((cell, i) => <td key={i} className="border border-ink p-2">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="mt-12 text-small">Auditor's signature: ______________________</p>
    </section>
  );
}
