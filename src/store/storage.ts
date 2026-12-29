import { fromBase64, toBase64 } from "@/engine/bytes.ts";

/** localStorage with bytes support, and memory as a fallback in private mode. */
const memory = new Map<string, string>();
let persistent: boolean | undefined;

export function canSave(): boolean {
  if (persistent === undefined) {
    try {
      localStorage.setItem("deadink.probe", "1");
      localStorage.removeItem("deadink.probe");
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  return persistent;
}

const encode = (_key: string, value: unknown) =>
  value instanceof Uint8Array ? { $bytes: toBase64(value) } : value;

const decode = (_key: string, value: unknown) =>
  value && typeof value === "object" && "$bytes" in value ? fromBase64(value.$bytes as string) : value;

export function load<T>(key: string): T | null {
  const text = canSave() ? localStorage.getItem(key) : (memory.get(key) ?? null);
  if (text === null) return null;
  try {
    return JSON.parse(text, decode) as T;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  const text = JSON.stringify(value, encode);
  if (canSave()) {
    try {
      localStorage.setItem(key, text);
      return;
    } catch {
      persistent = false;
    }
  }
  memory.set(key, text);
}

export function erase(key: string): void {
  memory.delete(key);
  if (canSave()) localStorage.removeItem(key);
}
