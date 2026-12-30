import { useState, type ReactNode } from "react";
import { ArrowButton } from "@/components/arrow-button";
import { fileSize } from "@/lib/format";
import { copyFileName } from "@/transfer/file";
import { estimateGifBytes } from "@/transfer/gif";
import { requestGif } from "@/transfer/gif-client";
import { saveBytes, shareCopy } from "@/transfer/share";

/** Every way to keep a copy apart from filming the code. */
export function CopyActions({ copy, count, look = "outline", children }: {
  copy: Uint8Array; count: number; look?: "outline" | "ghost"; children?: ReactNode;
}) {
  const [note, setNote] = useState("");
  const [making, setMaking] = useState<string | null>(null);

  async function share() {
    setNote("");
    const outcome = await shareCopy(copy, count).catch(() => "unsupported" as const);
    if (outcome === "unsupported") {
      saveBytes(copy, copyFileName(count, "binary"), "application/octet-stream");
      setNote("This browser cannot share files. The copy was saved instead: attach it to an email or a message.");
    }
  }

  async function saveGif() {
    setNote("");
    setMaking("0%");
    try {
      const gif = await requestGif(copy, (done, total) => setMaking(`${Math.floor((100 * done) / total)}%`));
      saveBytes(gif, copyFileName(count, "gif"), "image/gif");
      setNote("For email, send the file instead. Some mail apps shrink or freeze GIFs.");
    } catch {
      setNote("The GIF could not be made. Save the file instead.");
    } finally {
      setMaking(null);
    }
  }

  return (
    <div className="w-full">
      <div className="grid gap-3 md:grid-cols-2">
        <ArrowButton variant={look} onClick={() => saveBytes(copy, copyFileName(count, "binary"), "application/octet-stream")}>Save file</ArrowButton>
        <ArrowButton variant={look} onClick={share}>Share</ArrowButton>
        <ArrowButton variant={look} busy={making !== null} onClick={saveGif}>{making ? `Making GIF ${making}` : "Save GIF"}</ArrowButton>
        {children}
      </div>
      <p className="mt-3 text-small">File {fileSize(copy.length)}, GIF about {fileSize(estimateGifBytes(copy.length))}. Sharing by email stores the locked copy with the mail provider.</p>
      <p role="status" className="mt-1 min-h-5 text-small">{note}</p>
    </div>
  );
}
