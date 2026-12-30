import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowButton } from "@/components/arrow-button";
import { number } from "@/lib/format";
import { CameraError, startCamera } from "@/qr/camera";
import { loadDecoder, readCodes, readGifCodes } from "@/qr/decode";
import { payloadFromLink } from "@/qr/encode";
import { copyFromFile } from "@/transfer/file";
import { frameFromLink } from "@/transfer/link";
import { createReceiver } from "@/transfer/split";

export type CameraState = "off" | "asking" | "on" | "none" | "denied";
/** Why a picture, file or scanned code was not used. */
export type Problem = "image" | "code" | "repeat" | "unfinished";
type Progress = { have: number; need: number };

const HINT_AFTER_MS = 8000;
const SAME_CODE_MS = 3000;
const IS_GIF = [0x47, 0x49, 0x46];

/**
 * Camera and file input for anything DeadInk hands out: paper receipts, animated
 * codes, GIFs and copy files. It only collects. Checking is the audit's job.
 */
export function Scanner({ camera, onCamera, onReceipts, onCopy, onProblem, isLoaded, first, hint }: {
  camera: CameraState;
  onCamera: (state: CameraState) => void;
  onReceipts: (payloads: Uint8Array[]) => void;
  onCopy: (copy: Uint8Array) => void;
  onProblem: (problem: Problem) => void;
  isLoaded?: (payload: Uint8Array) => boolean;
  /** A frame that opened this page, so it is not lost. */
  first?: string;
  hint: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const stop = useRef<AbortController | null>(null);
  const seen = useRef({ text: "", at: 0 });
  const receiver = useRef(createReceiver());
  const finishing = useRef(false);
  const [slow, setSlow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    // Fetched during the first visit, so scanning still works if the network drops.
    void loadDecoder().catch(() => undefined);
    const halt = () => {
      stop.current?.abort();
      stop.current = null;
    };
    const hidden = () => {
      if (document.hidden && stop.current) {
        halt();
        onCamera("off");
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      halt();
    };
  }, [onCamera]);

  useEffect(() => {
    if (camera !== "on") return setSlow(false);
    const timer = setInterval(() => setSlow(Date.now() - seen.current.at > HINT_AFTER_MS), 1000);
    return () => clearInterval(timer);
  }, [camera]);

  /** Collects one frame. Returns true once a whole copy has arrived. */
  async function collect(frame: Uint8Array): Promise<boolean> {
    if (finishing.current) return false;
    if (receiver.current.add(frame) === "ignored") return false;
    const state = receiver.current.progress();
    setProgress(state && { have: state.have, need: state.need });
    if (!state || state.have < state.need) return false;
    finishing.current = true;
    const copy = await receiver.current.finish().catch(() => null);
    finishing.current = false;
    if (!copy) return false;
    receiver.current = createReceiver();
    setProgress(null);
    onCopy(copy);
    return true;
  }

  const firstUsed = useRef(false);
  useEffect(() => {
    const frame = first && !firstUsed.current ? frameFromLink(first) : null;
    firstUsed.current = true;
    if (frame) void collect(frame);
    // Only the frame that opened the page counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function heard(text: string) {
    const now = Date.now();
    const repeated = text === seen.current.text && now - seen.current.at < SAME_CODE_MS;
    seen.current = { text, at: now };
    if (repeated) return;
    const frame = frameFromLink(text);
    if (frame) return void collect(frame).then((complete) => complete && turnOff());
    const payload = payloadFromLink(text);
    if (!payload) onProblem("code");
    else if (isLoaded?.(payload)) onProblem("repeat");
    else onReceipts([payload]);
  }

  function turnOff() {
    stop.current?.abort();
    stop.current = null;
    onCamera("off");
  }

  async function start() {
    stop.current?.abort();
    const controller = new AbortController();
    stop.current = controller;
    seen.current = { text: "", at: Date.now() };
    onCamera("asking");
    try {
      await startCamera(video.current!, heard, controller.signal, { continuous: true });
      if (!controller.signal.aborted) onCamera("on");
    } catch (error) {
      if (!controller.signal.aborted) onCamera(error instanceof CameraError ? error.problem : "denied");
    }
  }

  /** What one chosen file holds, whatever kind of file it is. */
  async function readFile(file: File): Promise<Problem | null> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const copy = copyFromFile(bytes);
    if (copy) {
      onCopy(copy);
      return null;
    }
    if (IS_GIF.every((byte, i) => bytes[i] === byte)) {
      receiver.current = createReceiver();
      const frames: Uint8Array[] = [];
      let whole = false;
      await readGifCodes(bytes, (text) => {
        const frame = frameFromLink(text);
        if (!frame) return false;
        frames.push(frame);
        receiver.current.add(frame);
        const state = receiver.current.progress();
        setProgress(state && { have: state.have, need: state.need });
        return Boolean(state && state.have >= state.need);
      });
      if (frames.length) {
        const made = await receiver.current.finish().catch(() => null);
        whole = Boolean(made);
        if (made) onCopy(made);
        receiver.current = createReceiver();
        setProgress(null);
        return whole ? null : "unfinished";
      }
    }
    const texts = await readCodes(file, 12).catch(() => []);
    const payloads = texts.map(payloadFromLink).filter((payload) => payload !== null);
    if (payloads.length) {
      onReceipts(payloads);
      return null;
    }
    if (texts.some((text) => frameFromLink(text))) return "unfinished";
    return texts.length ? "code" : "image";
  }

  async function readFiles(event: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(event.target.files ?? [])];
    event.target.value = "";
    if (chosen.length === 0) return;
    setBusy(true);
    let problem: Problem | null = null;
    // One after another: a large GIF needs a lot of memory.
    for (const file of chosen) problem = (await readFile(file).catch((): Problem => "image")) ?? problem;
    setBusy(false);
    if (problem) onProblem(problem);
  }

  const live = camera === "on" || camera === "asking";
  const words = camera !== "on" ? hint
    : progress ? "Keep the moving code inside the square."
    : slow ? "Move closer, or add light."
    : "Hold the whole code inside the square.";
  return (
    <section aria-label="Scan" className="on-dark flex flex-col items-center gap-5 bg-glass-solid p-4 text-white md:p-8">
      <div className="relative grid aspect-square w-full max-w-[320px] place-items-center border border-white/50 max-md:max-w-none">
        <video ref={video} muted playsInline aria-label="Camera view" className={`absolute inset-0 size-full object-cover ${camera === "on" ? "" : "invisible"}`} />
        {!live && <ArrowButton variant="white" onClick={start}>{camera === "off" ? "Start the camera" : "Try the camera again"}</ArrowButton>}
        {camera === "asking" && <p className="px-6 text-center text-body">Waiting for the camera.</p>}
      </div>
      <p className="min-h-6 text-center text-body text-white/85">{words}</p>
      {progress && (
        <div className="w-full max-w-[320px] max-md:max-w-none">
          <div role="progressbar" aria-label="Moving code" aria-valuemin={0} aria-valuemax={progress.need} aria-valuenow={Math.min(progress.have, progress.need)} className="h-1 bg-white/25">
            <div className="h-full bg-white" style={{ width: `${Math.min(100, (100 * progress.have) / progress.need)}%` }} />
          </div>
          <p className="mt-2 text-small text-white/85">{number(Math.min(progress.have, progress.need))} of {number(progress.need)} pieces</p>
        </div>
      )}
      {live && <button type="button" className="h-11 text-small underline underline-offset-4" onClick={turnOff}>Stop the camera</button>}
      <input ref={files} type="file" accept="image/*,.gif,.deadink,.txt" multiple className="sr-only" tabIndex={-1} aria-label="Receipt images or copy files" onChange={readFiles} />
      <ArrowButton variant="white" busy={busy} className="w-full max-w-[320px] max-md:max-w-none" onClick={() => files.current?.click()}>Load images or files</ArrowButton>
    </section>
  );
}
