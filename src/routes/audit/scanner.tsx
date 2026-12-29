import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowButton } from "@/components/arrow-button";
import { CameraError, startCamera } from "@/qr/camera";
import { loadDecoder, readCodes } from "@/qr/decode";
import { payloadFromLink } from "@/qr/encode";

export type CameraState = "off" | "asking" | "on" | "none" | "denied";
/** Why a picture or a scanned code was not used. */
export type Problem = "image" | "code" | "repeat";
const HINT_AFTER_MS = 8000;
const SAME_CODE_MS = 3000;

export function Scanner({ camera, onCamera, onPayloads, onUnreadable, isLoaded }: {
  camera: CameraState;
  onCamera: (state: CameraState) => void;
  onPayloads: (payloads: Uint8Array[]) => void;
  onUnreadable: (problem: Problem) => void;
  isLoaded: (payload: Uint8Array) => boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const stop = useRef<AbortController | null>(null);
  const seen = useRef({ text: "", at: 0 });
  const [slow, setSlow] = useState(false);
  const [reading, setReading] = useState(false);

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

  function heard(text: string) {
    const now = Date.now();
    const repeated = text === seen.current.text && now - seen.current.at < SAME_CODE_MS;
    seen.current = { text, at: now };
    if (repeated) return;
    const payload = payloadFromLink(text);
    if (!payload) onUnreadable("code");
    else if (isLoaded(payload)) onUnreadable("repeat");
    else onPayloads([payload]);
  }

  async function start() {
    stop.current?.abort();
    const controller = new AbortController();
    stop.current = controller;
    seen.current = { text: "", at: Date.now() };
    onCamera("asking");
    try {
      await startCamera(video.current!, heard, controller.signal);
      if (!controller.signal.aborted) onCamera("on");
    } catch (error) {
      if (!controller.signal.aborted) onCamera(error instanceof CameraError ? error.problem : "denied");
    }
  }

  async function readImages(event: ChangeEvent<HTMLInputElement>) {
    const chosen = [...(event.target.files ?? [])];
    event.target.value = "";
    if (chosen.length === 0) return;
    setReading(true);
    try {
      const texts = (await Promise.all(chosen.map((file) => readCodes(file, 12).catch(() => [])))).flat();
      const payloads = texts.map(payloadFromLink).filter((payload) => payload !== null);
      if (payloads.length) onPayloads(payloads);
      else onUnreadable(texts.length ? "code" : "image");
    } finally {
      setReading(false);
    }
  }

  const live = camera === "on" || camera === "asking";
  return (
    <section aria-label="Scan receipts" className="on-dark flex flex-col items-center gap-5 bg-glass-solid p-4 text-white md:p-8">
      <div className="relative grid aspect-square w-full max-w-[320px] place-items-center border border-white/50 max-md:max-w-none">
        <video ref={video} muted playsInline aria-label="Camera view" className={`absolute inset-0 size-full object-cover ${camera === "on" ? "" : "invisible"}`} />
        {!live && <ArrowButton variant="white" onClick={start}>{camera === "off" ? "Start the camera" : "Try the camera again"}</ArrowButton>}
        {camera === "asking" && <p className="px-6 text-center text-body">Waiting for the camera.</p>}
      </div>
      <p role="status" className="min-h-6 text-center text-body text-white/85">
        {camera === "on" ? (slow ? "Move closer, or add light." : "Hold the whole code inside the square.") : "Point it at the code on a receipt."}
      </p>
      {live && (
        <button type="button" className="h-11 text-small underline underline-offset-4" onClick={() => { stop.current?.abort(); onCamera("off"); }}>Stop the camera</button>
      )}
      <input ref={files} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-label="Receipt images" onChange={readImages} />
      <ArrowButton variant="white" busy={reading} className="w-full max-w-[320px] max-md:max-w-none" onClick={() => files.current?.click()}>Load receipt images</ArrowButton>
    </section>
  );
}
