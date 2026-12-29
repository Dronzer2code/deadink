import { readCodes } from "./decode.ts";

const LONGEST_EDGE = 1280;
const EVERY_MS = 150;

export type CameraProblem = "none" | "denied";

/** Starts the camera and reports each code it reads. Returns a function that stops it. */
export async function startCamera(
  video: HTMLVideoElement,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError("none");
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    throw new CameraError(name === "NotFoundError" || name === "OverconstrainedError" ? "none" : "denied");
  }

  const canvas = document.createElement("canvas");
  let timer = 0;
  const stop = () => {
    clearTimeout(timer);
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    canvas.width = canvas.height = 0;
  };
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop, { once: true });

  video.srcObject = stream;
  await video.play().catch(() => undefined);
  const context = canvas.getContext("2d", { willReadFrequently: true });

  const scan = async () => {
    if (signal.aborted) return;
    if (context && !document.hidden && video.readyState >= 2 && video.videoWidth) {
      const scale = Math.min(1, LONGEST_EDGE / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const [text] = await readCodes(context.getImageData(0, 0, canvas.width, canvas.height)).catch(() => []);
      if (text && !signal.aborted) onText(text);
    }
    if (!signal.aborted) timer = window.setTimeout(scan, EVERY_MS);
  };
  void scan();
}

export class CameraError extends Error {
  readonly problem: CameraProblem;
  constructor(problem: CameraProblem) {
    super(problem === "none" ? "No camera found" : "The camera is blocked");
    this.problem = problem;
  }
}
