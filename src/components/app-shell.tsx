import { useEffect, useId, useRef, type ReactNode } from "react";
import { canSave } from "@/store/storage";
import { resetDemo, startDemo, useDemo, type Demo } from "@/store/demo";
import { ArrowButton } from "./arrow-button";
import { SiteNav } from "./site-nav";

const DEMO_NOTE = "Simulated records. In this demo the auditor kit is kept in this browser.";

/** Header, title row and footnote shared by the app routes. */
export function AppShell({ title, intro, reset, note = DEMO_NOTE, children }: {
  title: string; intro?: string; reset?: boolean; note?: string; children: ReactNode;
}) {
  useEffect(() => {
    document.title = `${title} | DeadInk`;
    return () => void (document.title = "DeadInk");
  }, [title]);
  return (
    <div className="flex min-h-dvh flex-col bg-paper print:bg-white">
      <div className="no-print bg-royal"><SiteNav /></div>
      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-8 pb-10 outline-none md:px-6 lg:px-8 lg:pt-16 desk:px-10">
        <div className="no-print mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h1 className="text-[40px] leading-[44px] text-heading lg:text-h2 lg:leading-[73.33px]">{title}</h1>
            {intro && <p className="mt-3 max-w-[70ch] text-body text-copy">{intro}</p>}
          </div>
          {reset && <StartAgain />}
        </div>
        {children}
      </main>
      <p className="no-print mx-auto w-full max-w-[1440px] px-4 pb-6 text-small text-muted md:px-6 lg:px-8 desk:px-10">
        {note}
        {!canSave() && " This browser is not saving data. A reload will lose the demo."}
      </p>
    </div>
  );
}

/** Loads or creates the demo, then renders with it. */
export function WithDemo({ children }: { children: (demo: Demo) => ReactNode }) {
  const demo = useDemo();
  useEffect(() => void startDemo().catch(() => undefined), []);
  if (demo) return children(demo);
  return (
    <div role="status" className="grid gap-2">
      <span className="sr-only">Setting up thirty made-up entries</span>
      {Array.from({ length: 8 }, (_, i) => <span key={i} aria-hidden className="h-14 bg-tile" />)}
    </div>
  );
}

export function StartAgain({ look = "link" }: { look?: "link" | "ghost" | "white" | "ink" }) {
  const dialog = useRef<ConfirmHandle>(null);
  return (
    <>
      {look === "link" ? (
        <button type="button" onClick={() => dialog.current?.open()} className="h-11 text-ui underline underline-offset-4">Start again</button>
      ) : (
        <ArrowButton variant={look} onClick={() => dialog.current?.open()}>Start again</ArrowButton>
      )}
      <Confirm
        ref={dialog} title="Start again?" action="Start again" danger onConfirm={resetDemo}
        text="This clears the books, the receipts and the auditor kit on this device."
      />
    </>
  );
}

export type ConfirmHandle = { open: () => void };

/** Uses the browser's own dialog: focus is trapped, Escape closes, focus returns. */
export function Confirm({ ref, title, text, action, danger, onConfirm }: {
  ref: React.RefObject<ConfirmHandle | null>; title: string; text: string; action: string; danger?: boolean; onConfirm: () => Promise<unknown> | void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    ref.current = {
      open: () => {
        dialog.current?.showModal();
        cancel.current?.focus();
      },
    };
    return () => void (ref.current = null);
  }, [ref]);
  return (
    <dialog ref={dialog} aria-labelledby={id} className="m-auto w-[min(480px,calc(100%-32px))] bg-white p-8 text-left text-ink">
      <h2 id={id} className="text-card">{title}</h2>
      <p className="mt-3 text-body text-copy">{text}</p>
      <div className="mt-8 flex flex-col-reverse gap-3 md:flex-row md:justify-end">
        <ArrowButton ref={cancel} variant="outline" onClick={() => dialog.current?.close()}>Cancel</ArrowButton>
        <ArrowButton
          variant={danger ? "danger" : "ink"}
          onClick={() => {
            dialog.current?.close();
            void onConfirm();
          }}
        >
          {action}
        </ArrowButton>
      </div>
    </dialog>
  );
}
