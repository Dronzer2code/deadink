import { X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { AppShell } from "@/components/app-shell";
import { ArrowButton, ArrowLink } from "@/components/arrow-button";
import { QrCode } from "@/components/qr-code";
import { ReceiptSlip, type Paper } from "@/components/receipt-slip";
import { readReceipt, type Receipt as ReceiptData } from "@/engine/receipt";
import { receiptImage } from "@/lib/receipt-image";
import { payloadFromLink, receiptLink } from "@/qr/encode";

/** Drawn only from the data after "#" in the address. Nothing is fetched or stored. */
export default function Receipt() {
  const { hash } = useLocation();
  const receipt = useMemo(() => {
    const payload = payloadFromLink(hash);
    return payload && readReceipt(payload);
  }, [hash]);

  return (
    <AppShell title="Your Receipt">
      {receipt ? <Slip receipt={receipt} /> : (
        <section className="mx-auto max-w-[552px] bg-white p-8 text-center lg:p-12">
          {hash.length > 1 ? (
            <><h2 className="text-card">This receipt could not be read.</h2><p className="mt-3 text-body text-copy">Scan the code again, holding the phone still.</p></>
          ) : (
            <><h2 className="text-card">No receipt here yet.</h2><ArrowLink to="/counter" variant="ink" className="mt-6">Make a deposit</ArrowLink></>
          )}
        </section>
      )}
    </AppShell>
  );
}

function Slip({ receipt }: { receipt: ReceiptData }) {
  const { payload, entry } = receipt;
  const [paper, setPaper] = useState<Paper>(80);
  const [saveFailed, setSaveFailed] = useState(false);
  const full = useRef<HTMLDialogElement>(null);
  const awake = useRef<WakeLockSentinel | null>(null);

  async function saveImage() {
    setSaveFailed(false);
    try {
      const url = URL.createObjectURL(await receiptImage(payload, entry));
      const link = Object.assign(document.createElement("a"), { href: url, download: `deadink-receipt-${entry.n}.png` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setSaveFailed(true);
    }
  }

  async function showFull() {
    full.current?.showModal();
    awake.current = (await navigator.wakeLock?.request("screen").catch(() => null)) ?? null;
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <style>{`@media print { @page { size: ${paper}mm ${paper === 80 ? 200 : 170}mm } }`}</style>
      <ReceiptSlip payload={payload} entry={entry} paper={paper} />
      <div className="no-print flex w-full max-w-[390px] flex-col gap-3">
        <ArrowButton variant="ink" onClick={saveImage}>Save image</ArrowButton>
        {saveFailed && <p role="alert" className="text-small text-danger">The image could not be saved. Take a screenshot instead.</p>}
        <ArrowButton variant="outline" onClick={showFull}>Show full screen</ArrowButton>
        <ArrowButton variant="outline" onClick={() => print()}>Print</ArrowButton>
        <fieldset className="flex items-center gap-5 text-small text-copy">
          <legend className="sr-only">Paper width</legend>
          {([80, 58] as const).map((size) => (
            <label key={size} className="flex h-11 items-center gap-2">
              <input type="radio" name="paper" checked={paper === size} onChange={() => setPaper(size)} className="size-4 accent-royal" /> {size} mm paper
            </label>
          ))}
        </fieldset>
      </div>
      <dialog
        ref={full} aria-label={`Receipt ${entry.n}, full screen`} onClose={() => void awake.current?.release()}
        className="no-print m-0 h-dvh max-h-none w-full max-w-none bg-white"
      >
        <button type="button" aria-label="Close" onClick={() => full.current?.close()} className="absolute top-2 right-2 grid size-11 place-items-center"><X /></button>
        <div className="grid h-full place-items-center"><div className="w-[min(100vw,calc(100dvh-112px))]"><QrCode link={receiptLink(payload)} label={`QR code of receipt ${entry.n}`} /></div></div>
      </dialog>
    </div>
  );
}
