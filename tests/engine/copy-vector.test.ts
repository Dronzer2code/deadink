import { createCipheriv, createHash, createHmac, createPrivateKey, sign } from "node:crypto";
import { expect, test } from "vitest";
import vectors from "../../docs/engine-reference/test-vectors.json";
import stored from "./copy-vector.json";
import { createAuditor } from "@/engine/audit.ts";
import { fromBase64, type Bytes } from "@/engine/bytes.ts";
import { makeCopy } from "@/engine/copy.ts";
import { nextKey } from "@/engine/lock.ts";
import { chainStart } from "@/engine/blend.ts";
import { recordMany } from "@/engine/office.ts";

const unhex = (text: string) => Uint8Array.from(Buffer.from(text, "hex")) as Bytes;
const sha = (...parts: (string | Uint8Array)[]) => createHash("sha256").update(Buffer.concat(parts.map((part) => Buffer.from(part)))).digest();
const int = (value: number, size = 4) => {
  const out = Buffer.alloc(size);
  out.writeUIntBE(value, 0, size);
  return out;
};

/** Written from docs/COPY_SPEC.md and docs/TRD.md with node:crypto only. Shares no code with the engine. */
function copyByHand(time: number): string {
  let key: Uint8Array = unhex(vectors.k0);
  let head: Uint8Array = Buffer.alloc(32);
  const log: Buffer[] = [];
  for (const { n, time, member, type, paise, label } of vectors.entries) {
    key = sha("r", key);
    const text = Buffer.alloc(13);
    text.write(label);
    const entry = Buffer.concat([int(n), int(time), int(member), int(type, 1), int(paise, 6), text]);
    const tag = createHmac("sha256", sha("DEADINK-v1-mac", key)).update(entry).digest().subarray(0, 8);
    const cipher = createCipheriv("aes-256-ctr", sha("DEADINK-v1-enc", key), Buffer.alloc(16));
    const locked = Buffer.concat([cipher.update(entry), cipher.update(tag), cipher.final()]);
    head = sha(head, locked);
    log.push(locked);
  }
  const body = Buffer.concat([
    Buffer.from("DKCP"), int(1, 1), unhex(vectors.bookId), int(vectors.entries.length), int(time), head, ...log,
  ]);
  const der = Buffer.concat([unhex("302e020100300506032b657004220420"), unhex(vectors.ed25519Seed)]);
  return Buffer.concat([body, sign(null, body, createPrivateKey({ key: der, format: "der", type: "pkcs8" }))]).toString("hex");
}

test("a copy matches the stored bytes, computed two independent ways", async () => {
  const byHand = copyByHand(stored.time);
  expect(byHand).toBe(stored.copy);
  expect(byHand.slice(49 * 2, 89 * 2)).toBe(vectors.expected.locked1);

  const bookId = unhex(vectors.bookId);
  const signingKey = { secret: unhex(vectors.ed25519Seed), public: fromBase64(vectors.ed25519PublicKey) };
  const firstKey = unhex(vectors.k0);
  const empty = { bookId, signingKey, lockKey: await nextKey(firstKey), chainHead: chainStart(), locked: new Uint8Array(0) };
  const { office } = await recordMany(empty, vectors.entries);
  const copy = await makeCopy(office, stored.time);
  expect(Buffer.from(copy).toString("hex")).toBe(stored.copy);

  const auditor = createAuditor({ bookId, officePublic: signingKey.public, firstKey });
  const { verdict } = await auditor.audit([], { receipts: [], copies: [unhex(stored.copy)] });
  expect(verdict).toMatchObject({ code: "REBUILT", recovered: 8, findings: vectors.entries.map((original) => ({ original })) });
});
