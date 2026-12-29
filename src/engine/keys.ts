import { fromBase64, toBase64Url, utf8, type Bytes } from "./bytes.ts";

/**
 * Ed25519 and X25519 through the browser's own crypto. Older browsers fall
 * back to @noble/curves, which is loaded only when it is needed.
 */
export type KeyPair = { secret: Bytes; public: Bytes };

const noble = () => import("@noble/curves/ed25519.js");

let nativeCurves: Promise<boolean> | undefined;
export function hasNativeCurves(): Promise<boolean> {
  nativeCurves ??= (async () => {
    try {
      await crypto.subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]);
      await crypto.subtle.generateKey({ name: "X25519" }, false, ["deriveBits"]);
      return true;
    } catch {
      return false;
    }
  })();
  return nativeCurves;
}

type Curve = "Ed25519" | "X25519";

async function generate(curve: Curve): Promise<KeyPair> {
  if (await hasNativeCurves()) {
    const usages: KeyUsage[] = curve === "Ed25519" ? ["sign", "verify"] : ["deriveBits"];
    const pair = (await crypto.subtle.generateKey({ name: curve }, true, usages)) as CryptoKeyPair;
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    return { secret: fromBase64(jwk.d!), public: fromBase64(jwk.x!) };
  }
  const { ed25519, x25519 } = await noble();
  const { secretKey, publicKey } = (curve === "Ed25519" ? ed25519 : x25519).keygen();
  return { secret: Uint8Array.from(secretKey), public: Uint8Array.from(publicKey) };
}

export const newSigningKey = (): Promise<KeyPair> => generate("Ed25519");
export const newExchangeKey = (): Promise<KeyPair> => generate("X25519");

const importSecret = (curve: Curve, pair: KeyPair, usages: KeyUsage[]) =>
  crypto.subtle.importKey(
    "jwk",
    { kty: "OKP", crv: curve, d: toBase64Url(pair.secret), x: toBase64Url(pair.public) },
    { name: curve },
    false,
    usages,
  );

export async function sign(pair: KeyPair, message: Uint8Array): Promise<Bytes> {
  if (await hasNativeCurves()) {
    const key = await importSecret("Ed25519", pair, ["sign"]);
    return new Uint8Array(await crypto.subtle.sign("Ed25519", key, message as Bytes));
  }
  const { ed25519 } = await noble();
  return Uint8Array.from(ed25519.sign(message, pair.secret));
}

export async function verify(publicKey: Uint8Array, signature: Uint8Array, message: Uint8Array): Promise<boolean> {
  if (await hasNativeCurves()) {
    const key = await crypto.subtle.importKey("raw", publicKey as Bytes, { name: "Ed25519" }, false, ["verify"]);
    return crypto.subtle.verify("Ed25519", key, signature as Bytes, message as Bytes);
  }
  const { ed25519 } = await noble();
  return ed25519.verify(signature, message, publicKey);
}

/**
 * The auditor's lock. The office calls this with its one-time secret and the
 * auditor's public key; the auditor calls it the other way round. Both get the
 * same first lock key, and the office then deletes its copy.
 */
export async function deriveFirstLockKey(own: KeyPair, otherPublic: Uint8Array, bookId: Uint8Array): Promise<Bytes> {
  let shared: Uint8Array;
  if (await hasNativeCurves()) {
    const secret = await importSecret("X25519", own, ["deriveBits"]);
    const other = await crypto.subtle.importKey("raw", otherPublic as Bytes, { name: "X25519" }, false, []);
    shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "X25519", public: other }, secret, 256));
  } else {
    const { x25519 } = await noble();
    shared = x25519.getSharedSecret(own.secret, otherPublic);
  }
  const material = await crypto.subtle.importKey("raw", shared as Bytes, "HKDF", false, ["deriveBits"]);
  const params = { name: "HKDF", hash: "SHA-256", salt: bookId as Bytes, info: utf8("DEADINK-v1-book") };
  return new Uint8Array(await crypto.subtle.deriveBits(params, material, 256));
}
