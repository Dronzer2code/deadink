import type { ReactNode } from "react";
import { ArrowButton } from "@/components/arrow-button";
import type { Finding, Verdict, Version } from "@/engine/audit";
import type { RejectReason } from "@/engine/receipt";
import type { CameraState } from "@/components/scanner";
import { count, number, rupees } from "@/lib/format";
import type { AuditState, Kind, Loaded } from "./use-audit";

const THING: Record<Kind, string> = { receipt: "receipt", copy: "copy" };
const REJECTED: Record<RejectReason, (thing: string) => string> = {
  BAD_SIGNATURE: (thing) => `Refused. The office did not sign this ${thing}.`,
  WRONG_BOOK: (thing) => `This ${thing} belongs to a different office.`,
  NOT_A_RECEIPT: (thing) => `This is not a DeadInk ${thing}.`,
  DUPLICATE: (thing) => `That ${thing} is already loaded.`,
  DAMAGED_COPY: () => "Refused. The office signed this copy, but its entries do not fit together.",
};
/** Long lists would freeze the page. The rest are still restored. */
const ROWS_SHOWN = 200;

/** "1 phone copy and 2 receipts" */
function evidence(loaded: Loaded[]): string {
  const copies = loaded.filter(({ kind }) => kind === "copy").length;
  const receipts = loaded.length - copies;
  return [copies && count(copies, "phone copy", "phone copies"), receipts && count(receipts, "receipt")].filter(Boolean).join(" and ");
}

type Actions = { onRestore: (findings: Finding[]) => void; onPrint: () => void; onClear: () => void };

/** One sentence about the last action, shown above the verdict. */
export function statusLine({ rejected, failed }: AuditState, notice: string | null): { text: string; bad: boolean } {
  if (failed) return { text: "The check could not finish. Add a receipt to try again.", bad: true };
  if (rejected) return { text: REJECTED[rejected.reason](THING[rejected.kind]), bad: true };
  return { text: notice ?? "", bad: false };
}

const isTrouble = (verdict: Verdict | null) => verdict?.code === "CONTRADICTION" || verdict?.code === "TWO_VERSIONS";

export function Result({ state, camera, notice, actions, headingRef }: {
  state: AuditState; camera: CameraState; notice: string | null; actions: Actions; headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { verdict, progress, loaded } = state;
  const status = statusLine(state, notice);
  const view = verdict ? describe(verdict, loaded, actions) : waiting(camera);
  const busy = progress && progress.done < progress.total;
  return (
    <section
      aria-label="Result" aria-live="polite" aria-busy={Boolean(busy)}
      className={`flex min-h-[420px] flex-col bg-white p-6 lg:min-h-[560px] lg:p-10 ${isTrouble(verdict) ? "border-l-4 border-danger" : ""}`}
    >
      <p role={status.bad ? "alert" : undefined} className={`min-h-6 text-small ${status.bad ? "font-semibold text-danger" : "text-muted"}`}>{status.text}</p>
      <h2 ref={headingRef} tabIndex={-1} role={isTrouble(verdict) ? "alert" : undefined} className="mt-4 text-[32px] leading-9 text-ink outline-none lg:text-[48px] lg:leading-[52.8px]">{view.heading}</h2>
      <p className="mt-4 text-body text-copy">{busy ? `Checking the books. ${number(progress.done)} of ${number(progress.total)} entries checked.` : view.sentence}</p>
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
  if (camera === "asking") return { heading: "Allow the camera to scan.", sentence: "Or load images or files instead." };
  if (camera === "denied") return { heading: "The camera is blocked.", sentence: "Load images or files, or allow the camera in your browser settings." };
  if (camera === "none") return { heading: "No camera found.", sentence: "Load images or files instead." };
  return { heading: "Scan a copy or a receipt.", sentence: "One phone copy brings back everything saved in it. One paper receipt finds a change." };
}

const Original = ({ children }: { children: ReactNode }) => <span className="block text-royal">Original: {children}.</span>;
const Witnesses = ({ finding: { receipts, copies } }: { finding: Finding }) => {
  const list = [receipts && count(receipts, "receipt"), copies && count(copies, "phone copy", "phone copies")].filter(Boolean).join(" and ");
  return <p className="mt-3 text-body text-copy">{list} {receipts + copies === 1 ? "covers" : "cover"} this entry.</p>;
};

function describe(verdict: Verdict, loaded: Loaded[], { onRestore, onPrint, onClear }: Actions): View {
  switch (verdict.code) {
    case "BALANCED":
      return {
        heading: `The books balance. ${count(verdict.covered, "entry", "entries")} checked.`,
        sentence: `Entries after number ${number(verdict.covered)} are not covered.`,
        tiles: [["Checked against", evidence(loaded)], ["Entries checked", number(verdict.covered)], ["Changes found", 0]],
      };
    case "CHANGED": {
      const { findings } = verdict;
      const print = <ArrowButton variant="outline" onClick={onPrint}>Print differences</ArrowButton>;
      if (findings.length > 1) {
        return {
          heading: `${number(findings.length)} entries were changed.`,
          sentence: "Each one is listed with its original.",
          extra: <FindingList findings={findings} />,
          buttons: <><ArrowButton variant="ink" onClick={() => onRestore(findings)}>Restore all</ArrowButton>{print}</>,
        };
      }
      const [finding] = findings;
      const { n, kind, original, current } = finding;
      const books = current ? rupees(current.paise) : "Nothing";
      const sameAmount = current?.paise === original.paise;
      return {
        heading: <>Entry {number(n)} was {kind === "edited" ? "changed" : "deleted"}.<Original>{rupees(original.paise)}</Original></>,
        sentence: `Member ${original.member}. ${!current ? "It is missing from the books." : sameAmount ? "The amount is the same, but other details were changed." : `The books now say ${books}.`}`,
        extra: <Witnesses finding={finding} />,
        buttons: <><ArrowButton variant="ink" onClick={() => onRestore(findings)}>Restore the entry</ArrowButton>{print}</>,
        tiles: [["Member", original.member], ["Books say", books], ["Receipt says", rupees(original.paise)]],
      };
    }
    case "REBUILT": {
      const left = verdict.stillMissing.length;
      return {
        heading: `${number(verdict.recovered)} of ${number(verdict.total)} entries rebuilt from ${evidence(loaded)}.`,
        sentence: left
          ? `${count(left, "entry is", "entries are")} still missing. One paper receipt can work out about six missing entries. Add one phone copy, or more receipts.`
          : `Every entry up to number ${number(verdict.total)} is back.`,
        extra: (
          <>
            <div aria-hidden className="mt-6 h-1 bg-bar"><div className="h-full bg-royal transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(100 * verdict.recovered) / verdict.total}%` }} /></div>
            <FindingList findings={verdict.findings} rebuilt />
          </>
        ),
        buttons: <ArrowButton variant={left ? "outline" : "ink"} onClick={() => onRestore(verdict.findings)}>{left ? (verdict.recovered === 1 ? "Put back this entry" : `Put back these ${number(verdict.recovered)}`) : "Put the register back"}</ArrowButton>,
      };
    }
    case "NEED_MORE_RECEIPTS":
      return {
        heading: "Something was changed.",
        sentence: "Add a phone copy or another receipt to find out what.",
        extra: verdict.findings.length > 0 && <><p className="mt-6 text-body">Found so far:</p><FindingList findings={verdict.findings} /></>,
      };
    case "TWO_VERSIONS":
      return {
        heading: "The office signed two histories.",
        sentence: `Receipts up to ${verdict.after} and receipts from ${verdict.before} on disagree. Nothing was restored.`,
        extra: <VersionList versions={verdict.versions} after={verdict.after} before={verdict.before} />,
        buttons: <ArrowButton variant="outline" onClick={onClear}>Clear all</ArrowButton>,
      };
    case "CONTRADICTION":
      return {
        heading: "These contradict each other. Refused.",
        sentence: "At least one is false. Nothing was restored.",
        extra: <p className="mt-3 text-body text-copy">Remove one from the list, or clear them all.</p>,
        buttons: <ArrowButton variant="outline" onClick={onClear}>Clear all</ArrowButton>,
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
          {findings.slice(0, ROWS_SHOWN).map(({ n, original, current }) => (
            <tr key={n} className="h-11 border-b border-rule last:border-0">
              <td className="px-4">{number(n)}</td><td className="px-2">{original.member}</td>
              {!rebuilt && <td className="px-2 text-right">{current ? rupees(current.paise) : "Nothing"}</td>}
              <td className="px-4 text-right">{rupees(original.paise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {findings.length > ROWS_SHOWN && <p className="p-4 text-small text-muted">And {number(findings.length - ROWS_SHOWN)} more. All of them are restored together.</p>}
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
export function DifferencesSheet({ verdict, loaded }: { verdict: Verdict | null; loaded: Loaded[] }) {
  if (verdict?.code !== "CHANGED") return null;
  return (
    <section className="hidden p-[15mm] print:block">
      <style>{"@media print { @page { size: A4; margin: 0 } }"}</style>
      <h1 className="text-card">DeadInk audit: differences found</h1>
      <p className="mt-2 text-small">Simulated records. Checked against {evidence(loaded)}. Entries up to number {number(verdict.covered)} were covered.</p>
      <table className="mt-6 w-full border-collapse text-left text-small">
        <thead><tr>{["Entry", "Member", "Books say", "Receipt says", "Receipts and copies covering it"].map((head) => <th key={head} className="border border-ink p-2">{head}</th>)}</tr></thead>
        <tbody>
          {verdict.findings.map(({ n, original, current, receipts, copies }) => (
            <tr key={n}>{[n, original.member, current ? rupees(current.paise) : "Missing", rupees(original.paise), receipts + copies].map((cell, i) => <td key={i} className="border border-ink p-2">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p className="mt-12 text-small">Auditor's signature: ______________________</p>
    </section>
  );
}
