import type { Entry } from "@/engine/entry";
import { dayAndTime, rupees } from "@/lib/format";
import { receiptLink } from "@/qr/encode";
import { Mark } from "./brand";
import { QrCode } from "./qr-code";

export type Paper = 58 | 80;
/** Printed code widths: 0.50 mm and 0.75 mm per module. */
const PRINT_WIDTH = { 58: "44.5mm", 80: "66.8mm" } as const;

/** One receipt, on screen or on paper. The code has the slip's full width on phones. */
export function ReceiptSlip({ payload, entry, paper = 80 }: { payload: Uint8Array; entry: Entry; paper?: Paper }) {
  return (
    <article className="receipt-slip w-full max-w-[390px] bg-white pt-8 pb-6 text-center text-ink" aria-label={`Receipt ${entry.n}`}>
      <p className="flex items-center justify-center gap-2">
        <Mark className="h-6" />
        <span aria-hidden className="text-[26px] leading-7 font-semilight tracking-[-0.065em]">DEADINK</span>
      </p>
      <h2 className="mt-5 text-ui font-semibold">Receipt {entry.n}</h2>
      <p className="mt-1 text-small text-muted">
        Member {entry.member}{entry.label && `, ${entry.label}`}
        <br />
        {dayAndTime(entry.time)}
      </p>
      <p className="mt-2 mb-3 text-[48px] leading-[56px]">{rupees(entry.paise)}</p>
      <QrCode link={receiptLink(payload)} label={`QR code of receipt ${entry.n}`} printWidth={PRINT_WIDTH[paper]} />
      <p className="mt-3 text-small text-copy">Checked at the audit.</p>
      <p className="text-small text-muted">Simulated record</p>
    </article>
  );
}
