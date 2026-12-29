import { createAuditor, type Auditor, type AuditResult } from "@/engine/audit.ts";
import { toBase64 } from "@/engine/bytes.ts";
import type { Entry } from "@/engine/entry.ts";
import { firstLockKey, type AuditorKit } from "@/engine/office.ts";

export type AuditRequest = { id: number; kit: AuditorKit; books: Entry[]; payloads: Uint8Array[] };
export type AuditReply =
  | { id: number; type: "progress"; done: number; total: number }
  | { id: number; type: "result"; result: AuditResult }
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

const reply = (message: AuditReply) => self.postMessage(message);

self.onmessage = async ({ data }: MessageEvent<AuditRequest>) => {
  const { id, kit, books, payloads } = data;
  try {
    const auditor = await auditorFor(kit);
    const result = await auditor.audit(books, payloads, (done, total) => reply({ id, type: "progress", done, total }));
    reply({ id, type: "result", result });
  } catch {
    kept = null;
    reply({ id, type: "failed" });
  }
};
