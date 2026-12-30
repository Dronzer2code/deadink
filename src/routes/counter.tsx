import { useId, useState, type FormEvent, type ReactNode } from "react";
import { AnimatedCode } from "@/components/animated-code";
import { AppShell, StartAgain, WithDemo } from "@/components/app-shell";
import { ArrowButton, ArrowLink } from "@/components/arrow-button";
import { Mark } from "@/components/brand";
import { CopyActions } from "@/components/copy-actions";
import { equalBytes } from "@/engine/bytes";
import { readCopyInfo } from "@/engine/copy";
import { fitLabel, MAX_ENTRIES, MAX_PAISE } from "@/engine/entry";
import { readReceipt } from "@/engine/receipt";
import { count, dayAndTime, number, rupees } from "@/lib/format";
import { receiptPath } from "@/qr/encode";
import { addFiveCustomers, addMany, deposit, recorded, type Demo, type Issued } from "@/store/demo";

const AMOUNT_ERROR = `Enter an amount above ₹0 and up to ${rupees(MAX_PAISE)}.`;
const MEMBER_ERROR = "Enter a member number.";

export default function Counter() {
  return (
    <AppShell title="Make A Deposit" intro="You are a member paying in. You leave with the whole book on your phone, locked, and can print a receipt if you want paper.">
      <WithDemo>{(demo) => <Desk demo={demo} />}</WithDemo>
    </AppShell>
  );
}

const BULK = [10_000, 100_000];

function Desk({ demo }: { demo: Demo }) {
  const [latest, setLatest] = useState<Issued | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const total = recorded(demo);
  const receipt = latest && readReceipt(latest.payload);
  const info = latest && readCopyInfo(latest.copy);
  // A reset replaces the book, so an older receipt no longer belongs to it.
  const mine = receipt && info && equalBytes(receipt.bookId, demo.kit.bookId);
  const open = Boolean(demo.office?.software);

  async function add(label: string, job: () => Promise<void>) {
    setFailed(false);
    setAdding(label);
    await job().catch(() => setFailed(true));
    setAdding(null);
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-[17px] desk:grid-cols-[552px_1fr]">
        <section aria-label="Deposit form" className="self-start bg-white p-6 lg:p-10">
          {!open ? <Closed demo={demo} /> : total >= MAX_ENTRIES ? (
            <><p className="text-card">This book is full. Start a new one.</p><div className="mt-6"><StartAgain look="ink" /></div></>
          ) : (
            <DepositForm key={demo.kit.officePublic.join()} nextMember={1001 + total} onIssued={setLatest} />
          )}
        </section>

        <section aria-label="Latest receipt" className="on-dark flex flex-col items-center gap-6 bg-royal p-4 py-8 text-white md:p-8">
          {mine && latest ? (
            <>
              <div role="status"><h2 className="text-card">Receipt {number(receipt.entry.n)} issued.</h2></div>
              <div className="w-full max-w-[520px] bg-white p-4 pt-6 text-center text-ink md:p-6">
                <p className="text-small text-muted">Member {receipt.entry.member}{receipt.entry.label && `, ${receipt.entry.label}`}, {dayAndTime(receipt.entry.time)}</p>
                <p className="mt-1 mb-4 text-[40px] leading-[48px]">{rupees(receipt.entry.paise)}</p>
                <AnimatedCode copy={latest.copy} label={`Moving code with all ${number(info.count)} locked entries`} />
              </div>
              <div className="max-w-[520px] text-center">
                <p className="text-body">Film this with your phone. It carries all {count(info.count, "entry", "entries")}, locked, and this one copy can bring them all back.</p>
                <p className="mt-2 text-small text-on-royal">Point your normal camera at it to open the page that saves it, or open My Copy.</p>
              </div>
              <div className="w-full max-w-[520px] text-on-royal">
                <CopyActions copy={latest.copy} count={info.count} look="ghost">
                  <ArrowLink to={receiptPath(latest.payload)} target="_blank" variant="white">Print receipt</ArrowLink>
                </CopyActions>
              </div>
            </>
          ) : (
            <div className="m-auto py-16 text-center">
              <Mark className="mx-auto h-[62px]" />
              <p className="mt-6 text-card">Your receipt will appear here.</p>
            </div>
          )}
        </section>
      </div>

      {open && total < MAX_ENTRIES && (
        <section aria-labelledby="aids" className="mt-6 bg-stone p-6 lg:p-8">
          <h2 id="aids" className="text-card">For the demo</h2>
          <p className="mt-2 text-small text-copy">Made-up people who pay in after you. The book has {count(total, "entry", "entries")}.</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            <ArrowButton variant="outline" busy={adding === "five"} disabled={adding !== null} onClick={() => add("five", addFiveCustomers)}>Add five customers</ArrowButton>
            {BULK.map((amount) => (
              <ArrowButton
                key={amount} variant="outline" busy={adding?.startsWith(String(amount))} disabled={adding !== null || total + amount > MAX_ENTRIES}
                onClick={() => add(`${amount} 0`, () => addMany(amount, (done, all) => setAdding(`${amount} ${Math.floor((100 * done) / all)}`)))}
              >
                {adding?.startsWith(`${amount} `) ? `Adding ${adding.split(" ")[1]}%` : `Add ${number(amount)} entries`}
              </ArrowButton>
            ))}
          </div>
          <p role="status" className="mt-3 text-small text-copy">{failed ? "The entries could not be added. Nothing was changed." : "The large sets show a book of real size. They get no paper receipts."}</p>
        </section>
      )}
    </>
  );
}

function Closed({ demo }: { demo: Demo }) {
  return demo.office ? (
    <>
      <p className="text-card">The books are back, but this office's keys were wiped.</p>
      <p className="mt-3 text-body text-copy">New deposits need a new book.</p>
      <div className="mt-6"><StartAgain look="ink" /></div>
    </>
  ) : (
    <>
      <p className="text-card">The office database is gone.</p>
      <p className="mt-3 text-body text-copy">The copies are not. They are on people's phones.</p>
      <ArrowLink to="/audit" variant="ink" className="mt-6">Rebuild it at the audit</ArrowLink>
    </>
  );
}

function DepositForm({ nextMember, onIssued }: { nextMember: number; onIssued: (issued: Issued) => void }) {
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
      <label htmlFor={id} className="mb-1.5 block text-small text-copy">{label}</label>
      <input
        id={id} {...input} aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined}
        className={`h-12 w-full border bg-white px-4 text-ui text-ink tabular-nums ${error ? "border-danger" : "border-control"}`}
      />
      {note && <p id={`${id}-note`} className={`mt-1.5 text-small ${error ? "text-danger" : "text-muted"}`}>{note}</p>}
    </div>
  );
}
