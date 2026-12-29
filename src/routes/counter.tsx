import { useId, useState, type FormEvent, type ReactNode } from "react";
import { AppShell, StartAgain, WithDemo } from "@/components/app-shell";
import { ArrowButton, ArrowLink } from "@/components/arrow-button";
import { Mark } from "@/components/brand";
import { ReceiptSlip } from "@/components/receipt-slip";
import { fitLabel, MAX_ENTRIES, MAX_PAISE } from "@/engine/entry";
import { readReceipt } from "@/engine/receipt";
import { count, rupees } from "@/lib/format";
import { receiptPath } from "@/qr/encode";
import { addFiveCustomers, deposit, type Demo } from "@/store/demo";

const AMOUNT_ERROR = `Enter an amount above ₹0 and up to ${rupees(MAX_PAISE)}.`;
const MEMBER_ERROR = "Enter a member number.";

export default function Counter() {
  return (
    <AppShell title="Make A Deposit" intro="You are a member paying in. The receipt you get also carries six small blocks from everyone who paid before you.">
      <WithDemo>{(demo) => <Desk demo={demo} />}</WithDemo>
    </AppShell>
  );
}

function Desk({ demo }: { demo: Demo }) {
  const [latest, setLatest] = useState<Uint8Array | null>(null);
  const [adding, setAdding] = useState(false);
  const newest = demo.pocket.receipts.length;
  // A reset replaces the book, so an older receipt no longer belongs to it.
  const receipt = latest && demo.pocket.receipts.some((p) => p.length === latest.length && p.every((b, i) => b === latest[i])) ? readReceipt(latest) : null;
  const open = Boolean(demo.office?.software);

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-[17px] desk:grid-cols-[552px_1fr]">
        <section aria-label="Deposit form" className="bg-white p-6 lg:p-10">
          {!open ? <Closed demo={demo} /> : newest >= MAX_ENTRIES ? (
            <><p className="text-card">This book is full. Start a new one.</p><div className="mt-6"><StartAgain look="ink" /></div></>
          ) : (
            <DepositForm key={demo.kit.officePublic.join()} nextMember={1001 + newest} onIssued={setLatest} />
          )}
        </section>

        <section aria-label="Latest receipt" aria-live="polite" className="on-dark flex flex-col items-center gap-6 bg-royal p-4 py-8 text-white md:p-8">
          {receipt && latest ? (
            <>
              <h2 className="text-card">Receipt {receipt.entry.n} issued.</h2>
              <ReceiptSlip payload={latest} entry={receipt.entry} />
              <p className="max-w-[46ch] text-center text-body">
                {newest === receipt.entry.n
                  ? "Not protected yet. The next customer's receipt will carry this entry."
                  : `Carried by ${count(newest - receipt.entry.n, "later receipt")}.`}
              </p>
              <div className="flex w-full flex-col justify-center gap-3 md:w-auto md:flex-row">
                <ArrowLink to={receiptPath(latest)} target="_blank" variant="white">View receipt</ArrowLink>
                <ArrowButton variant="ghost" onClick={() => setLatest(null)}>New deposit</ArrowButton>
              </div>
              <p className="text-small text-on-royal">Point a phone camera at the code to open it there.</p>
            </>
          ) : (
            <div className="m-auto py-16 text-center">
              <Mark className="mx-auto h-[62px]" />
              <p className="mt-6 text-card">Your receipt will appear here.</p>
            </div>
          )}
        </section>
      </div>

      {open && newest < MAX_ENTRIES && (
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ArrowButton
            variant="outline" busy={adding} className="w-full md:w-auto"
            onClick={async () => {
              setAdding(true);
              await addFiveCustomers().finally(() => setAdding(false));
            }}
          >
            Add five customers
          </ArrowButton>
          <p className="text-small text-muted">Made-up people who pay in after you. The book has {count(newest, "entry", "entries")}.</p>
        </div>
      )}
    </>
  );
}

function Closed({ demo }: { demo: Demo }) {
  return demo.office ? (
    <>
      <p className="text-card">The books are back, but this office's keys were wiped.</p>
      <p className="mt-3 text-body text-body">New deposits need a new book.</p>
      <div className="mt-6"><StartAgain look="ink" /></div>
    </>
  ) : (
    <>
      <p className="text-card">The office database is gone.</p>
      <p className="mt-3 text-body text-body">The receipts are not. They are in people's pockets.</p>
      <ArrowLink to="/audit" variant="ink" className="mt-6">Rebuild it at the audit</ArrowLink>
    </>
  );
}

function DepositForm({ nextMember, onIssued }: { nextMember: number; onIssued: (payload: Uint8Array) => void }) {
  const [errors, setErrors] = useState<{ member?: string; amount?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const member = Number(data.get("member"));
    const amount = Number(String(data.get("amount")).replaceAll(",", ""));
    const next = {
      member: Number.isInteger(member) && member > 0 && member < 2 ** 32 ? undefined : MEMBER_ERROR,
      amount: Number.isFinite(amount) && Math.round(amount * 100) >= 1 && Math.round(amount * 100) <= MAX_PAISE ? undefined : AMOUNT_ERROR,
    };
    setErrors(next);
    if (next.member || next.amount) {
      form.querySelector<HTMLInputElement>(next.member ? "[name=member]" : "[name=amount]")?.focus();
      return;
    }
    setBusy(true);
    setFailed(false);
    try {
      onIssued(await deposit({ member, rupees: amount, label: fitLabel(String(data.get("label")).trim()) }));
      form.reset();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={busy} className="grid gap-6">
        <legend className="sr-only">Deposit</legend>
        <Field name="member" label="Member number" defaultValue={String(nextMember)} inputMode="numeric" error={errors.member} />
        <Field name="amount" label="Amount in rupees" inputMode="decimal" error={errors.amount} />
        <Field name="label" label="Label (optional)" help="Use a made-up name." maxLength={13} autoComplete="off" />
        <ArrowButton type="submit" variant="ink" busy={busy} className="w-full md:w-auto md:justify-self-start">{busy ? "Issuing" : "Issue receipt"}</ArrowButton>
      </fieldset>
      {failed && (
        <div role="alert" className="mt-6 border-l-4 border-danger bg-paper p-4">
          <p>The receipt could not be made. Nothing was saved.</p>
          <button type="submit" className="mt-2 h-11 underline underline-offset-4">Try again</button>
        </div>
      )}
    </form>
  );
}

function Field({ label, help, error, ...input }: { label: string; help?: string; error?: string } & React.ComponentProps<"input">) {
  const id = useId();
  const note: ReactNode = error ?? help;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-small text-body">{label}</label>
      <input
        id={id} {...input} aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined}
        className={`h-12 w-full border bg-white px-4 text-ui text-ink tabular-nums ${error ? "border-danger" : "border-control"}`}
      />
      {note && <p id={`${id}-note`} className={`mt-1.5 text-small ${error ? "text-danger" : "text-muted"}`}>{note}</p>}
    </div>
  );
}
