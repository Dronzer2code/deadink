import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { AppShell, Confirm, StartAgain, WithDemo, type ConfirmHandle } from "@/components/app-shell";
import { ArrowButton, ArrowLink } from "@/components/arrow-button";
import { MAX_PAISE, type Entry } from "@/engine/entry";
import { count, day, number, rupees } from "@/lib/format";
import { useMedia } from "@/lib/use-media";
import { attack, deleteEntry, editAmount, type Demo } from "@/store/demo";

const PAGE = 50;
const CLEARING_MS = 700;

export default function Books() {
  return (
    <AppShell title="The Books" intro="You are the crooked manager. Change or delete any entry, then check it at the audit." reset>
      <WithDemo>{(demo) => (demo.office ? <Ledger demo={demo} /> : <Attacked />)}</WithDemo>
    </AppShell>
  );
}

function Attacked() {
  return (
    <section className="night on-dark px-6 py-16 text-white lg:px-14 lg:py-24">
      <h2 className="text-[40px] leading-[44px] lg:text-h2 lg:leading-[73.33px]">0 entries left.</h2>
      <p className="mt-4 text-body text-on-night">Phone copies, paper receipts and the auditor kit are kept elsewhere.</p>
      <div className="mt-10 flex flex-col gap-3 md:flex-row">
        <ArrowLink to="/audit" variant="white">Bring it back</ArrowLink>
        <StartAgain look="ghost" />
      </div>
    </section>
  );
}

function Ledger({ demo }: { demo: Demo }) {
  const books = demo.office!.books;
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [clearing, setClearing] = useState(false);
  const confirmAttack = useRef<ConfirmHandle>(null);
  const wide = useMedia("(width >= 768px)");

  const newestFirst = useMemo(() => books.toReversed(), [books]);
  const pages = Math.max(1, Math.ceil(books.length / PAGE));
  const shown = newestFirst.slice(Math.min(page, pages - 1) * PAGE).slice(0, PAGE);

  async function wipe() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setClearing(true);
      await new Promise((resolve) => setTimeout(resolve, CLEARING_MS));
    }
    await attack();
  }
  const finish = async (work: Promise<unknown>) => {
    await work;
    setEditing(null);
    setSaved(true);
  };
  const row = (entry: Entry, index: number) => ({
    entry, index, editing: editing === entry.n,
    onEdit: () => setEditing(entry.n), onCancel: () => setEditing(null),
    onSave: (paise: number) => finish(editAmount(entry.n, paise)),
    onDelete: () => finish(deleteEntry(entry.n)),
  });

  if (books.length === 0) {
    return (
      <section className="bg-white p-8 lg:p-10">
        <h2 className="text-card">The books are empty.</h2>
        <div className="mt-6 flex flex-col gap-3 md:flex-row"><ArrowLink to="/counter" variant="ink">Make a deposit</ArrowLink><ArrowLink to="/audit" variant="outline">Check them at the audit</ArrowLink></div>
      </section>
    );
  }

  return (
    <div className="pb-24 md:pb-0">
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-ui">{count(books.length, "entry", "entries")}</p>
        <div className="fixed inset-x-0 bottom-0 z-10 bg-paper p-4 md:static md:p-0">
          <ArrowButton variant="danger" className="w-full md:w-auto" onClick={() => confirmAttack.current?.open()}>ATTACK</ArrowButton>
        </div>
      </div>

      {wide ? (
      <table className={`w-full bg-white text-left tabular-nums ${clearing ? "clearing" : ""}`}>
        <caption className="sr-only">The office's own books, newest first</caption>
        <thead>
          <tr className="h-12 border-b border-rule text-small">
            <th scope="col" className="w-24 pr-8 text-right font-semibold">Entry</th><th scope="col" className="font-semibold">Member</th>
            <th scope="col" className="font-semibold">Label</th><th scope="col" className="font-semibold">Date</th>
            <th scope="col" className="w-64 text-right font-semibold">Amount</th><th scope="col" className="w-52 pr-6 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>{shown.map((entry, i) => <Row key={entry.n} {...row(entry, i)} />)}</tbody>
      </table>
      ) : (
        <ul className={`grid gap-3 tabular-nums ${clearing ? "clearing" : ""}`}>{shown.map((entry, i) => <CardRow key={entry.n} {...row(entry, i)} />)}</ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-4 text-ui">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="h-11 underline underline-offset-4 disabled:opacity-40">Newer</button>
          <span>Page {number(page + 1)} of {number(pages)}</span>
          <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} className="h-11 underline underline-offset-4 disabled:opacity-40">Older</button>
        </nav>
      )}
      <p role="status" className="mt-4 min-h-6 text-ui">{saved && <>Saved. <Link to="/audit" className="underline underline-offset-4">Check it at the audit</Link></>}</p>

      <Confirm
        ref={confirmAttack} title="Wipe the office database?" action="Wipe everything" danger onConfirm={wipe}
        text={`This erases all ${count(books.length, "simulated entry", "simulated entries")}. Phone copies, paper receipts and the auditor kit are kept elsewhere and are not touched.`}
      />
    </div>
  );
}

type RowProps = {
  entry: Entry; index: number; editing: boolean;
  onEdit: () => void; onCancel: () => void; onSave: (paise: number) => void; onDelete: () => void;
};
const LINK = "h-11 px-2 text-small underline underline-offset-4";

function Amount({ entry, editing, onSave, onCancel }: RowProps) {
  const [wrong, setWrong] = useState(false);
  if (!editing) return <>{rupees(entry.paise)}</>;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const paise = Math.round(Number(String(new FormData(event.currentTarget).get("amount")).replaceAll(",", "")) * 100);
    if (paise >= 1 && paise <= MAX_PAISE) onSave(paise);
    else setWrong(true);
  };
  return (
    <form id={`edit-${entry.n}`} noValidate onSubmit={submit} onKeyDown={(event) => event.key === "Escape" && onCancel()}>
      <input
        name="amount" autoFocus defaultValue={entry.paise / 100} inputMode="decimal" aria-label={`New amount for entry ${entry.n}, in rupees`} aria-invalid={wrong || undefined}
        onFocus={(event) => event.target.select()}
        className={`h-11 w-32 border bg-white px-3 text-right text-ui ${wrong ? "border-danger" : "border-control"}`}
      />
    </form>
  );
}

function Actions({ entry, editing, onEdit, onCancel, onDelete }: RowProps) {
  // The keys matter: without them React turns the pressed "Edit" button into "Save"
  // during the click, and the browser then submits the form at once.
  return editing ? (
    <><button key="save" type="submit" form={`edit-${entry.n}`} className={LINK}>Save</button><button key="cancel" type="button" onClick={onCancel} className={LINK}>Cancel</button></>
  ) : (
    <><button key="edit" type="button" onClick={onEdit} aria-label={`Edit entry ${entry.n}`} className={LINK}>Edit</button><button key="delete" type="button" onClick={onDelete} aria-label={`Delete entry ${entry.n}`} className={LINK}>Delete</button></>
  );
}

function Row(props: RowProps) {
  const { entry, index } = props;
  return (
    <tr className="h-14 border-b border-rule text-ui last:border-0" style={{ "--i": index } as React.CSSProperties}>
      <td className="pr-8 text-right">{entry.n}</td><td>{entry.member}</td><td>{entry.label}</td><td>{day(entry.time)}</td>
      <td className="text-right"><Amount {...props} /></td><td className="pr-4 text-right whitespace-nowrap"><Actions {...props} /></td>
    </tr>
  );
}

function CardRow(props: RowProps) {
  const { entry, index } = props;
  return (
    <li className="bg-white p-4 text-ui" style={{ "--i": index } as React.CSSProperties}>
      <div className="flex min-h-11 items-center justify-between"><span>Entry {entry.n}</span><Amount {...props} /></div>
      <p className="text-small text-muted">Member {entry.member}{entry.label && `, ${entry.label}`}, {day(entry.time)}</p>
      <div className="-ml-2"><Actions {...props} /></div>
    </li>
  );
}
