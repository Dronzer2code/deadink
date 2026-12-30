import { createAuditor, type Auditor, type AuditResult } from "@/engine/audit.ts";
import { toBase64 } from "@/engine/bytes.ts";
import type { Entry } from "@/engine/entry.ts";
import { firstLockKey, recordMany, type AuditorKit, type OfficeState } from "@/engine/office.ts";

type Evidence = { receipts: Uint8Array[]; copies: Uint8Array[] };
export type Jobs = {
  audit: { ask: { kit: AuditorKit; books: Entry[]; evidence: Evidence }; answer: AuditResult };
  record: { ask: { office: OfficeState; drafts: Omit<Entry, "n">[] }; answer: { office: OfficeState; entries: Entry[] } };
};
export type Request = { [K in keyof Jobs]: { id: number; job: K; ask: Jobs[K]["ask"] } }[keyof Jobs];
export type Reply =
  | { id: number; type: "progress"; done: number; total: number }
  | { id: number; type: "answer"; answer: unknown }
  | { id: number; type: "failed" };

/** The auditor is kept between requests, so adding one more receipt is quick. */
let kept: { book: string; auditor: Promise<Auditor> } | null = null;

function auditorFor(kit: AuditorKit): Promise<Auditor> {
  const book = toBase64(kit.officePublic);
  if (kept?.book !== book) {
    kept = { book, auditor: firstLockKey(kit).then((firstKey) => createAuditor({ ...kit, firstKey })) };
  }
  return kept!.auditor;
}

const reply = (message: Reply) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const { id } = data;
  const progress = (done: number, total: number) => reply({ id, type: "progress", done, total });
  try {
    if (data.job === "audit") {
      const { kit, books, evidence } = data.ask;
      const auditor = await auditorFor(kit);
      reply({ id, type: "answer", answer: await auditor.audit(books, evidence, progress) });
    } else {
      const { office, drafts } = data.ask;
      reply({ id, type: "answer", answer: await recordMany(office, drafts, progress) });
    }
  } catch {
    kept = null;
    reply({ id, type: "failed" });
  }
};
