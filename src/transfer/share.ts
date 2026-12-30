import { copyFileName, copyToText } from "./file.ts";

const textFile = (text: string, count: number) => new File([text], copyFileName(count, "text"), { type: "text/plain" });

/** Most desktop browsers cannot share files, and some have no share at all. */
export function canShareFiles(): boolean {
  try {
    return typeof navigator.share === "function" && navigator.canShare?.({ files: [textFile("", 1)] }) === true;
  } catch {
    return false;
  }
}

/** Shares the text form: browsers refuse file types they do not know. Call it straight from a click. */
export async function shareCopy(copy: Uint8Array, count: number): Promise<"shared" | "cancelled" | "unsupported"> {
  if (!canShareFiles()) return "unsupported";
  try {
    await navigator.share({ files: [textFile(copyToText(copy), count)], title: `DeadInk copy, ${count} entries` });
    return "shared";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "cancelled" : "unsupported";
  }
}

export function saveBytes(bytes: Uint8Array, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
