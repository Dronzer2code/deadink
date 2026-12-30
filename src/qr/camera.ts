import { readCodes } from "./decode.ts";

const LONGEST_EDGE = 1280;
const EVERY_MS = 150;
/** Continuous mode reads the middle square only: fewer pixels, so more codes per second. */
const SQUARE_EDGE = 1080;
/** Some browsers send no video frames while the picture is hidden. Look anyway after this long. */
const FRAME_WAIT_MS = 250;

export type CameraProblem = "none" | "denied";

export type CameraOptions = {
  /** For animated codes: reads as fast as the device manages, one picture at a time. */
  continuous?: boolean;
};

/** Starts the camera and reports the text of each code it reads, repeats too. `signal` stops it. */
export async function startCamera(
  video: HTMLVideoElement,
  onText: (text: string) => void,
  signal: AbortSignal,
  { continuous = false }: CameraOptions = {},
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
  let waiting = 0;
  const cancelNext = () => {
    clearTimeout(timer);
    if (waiting) video.cancelVideoFrameCallback(waiting);
    waiting = 0;
  };
  const stop = () => {
    cancelNext();
    stream.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    canvas.width = canvas.height = 0;
  };
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop, { once: true });

  video.srcObject = stream;
  await video.play().catch(() => undefined);
  const context = canvas.getContext("2d", { willReadFrequently: true });

  /** Draws the current picture, or the middle square of it, at a size worth reading. */
  const grab = (): ImageData | null => {
    if (!context || document.hidden || video.readyState < 2 || !video.videoWidth) return null;
    const { videoWidth: fullWidth, videoHeight: fullHeight } = video;
    const width = continuous ? Math.min(fullWidth, fullHeight) : fullWidth;
    const height = continuous ? width : fullHeight;
    const scale = Math.min(1, (continuous ? SQUARE_EDGE : LONGEST_EDGE) / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.drawImage(video, (fullWidth - width) / 2, (fullHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
    return context.getImageData(0, 0, canvas.width, canvas.height);
  };

  /** Asked for only after a decode has finished, so decodes never overlap. */
  const next = () => {
    if (!continuous) {
      timer = window.setTimeout(scan, EVERY_MS);
      return;
    }
    const go = () => {
      cancelNext();
      void scan();
    };
    const byFrame = "requestVideoFrameCallback" in video;
    if (byFrame) waiting = video.requestVideoFrameCallback(go);
    timer = window.setTimeout(go, byFrame ? FRAME_WAIT_MS : 0);
  };

  const scan = async () => {
    if (signal.aborted) return;
    const picture = grab();
    const [text] = picture ? await readCodes(picture).catch(() => []) : [];
    if (signal.aborted) return;
    if (text) onText(text);
    if (!signal.aborted) next();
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
