import type { Entry } from "@/engine/entry";
import { dayAndTime, rupees } from "@/lib/format";
import { qrMatrix, receiptLink } from "@/qr/encode";

const WIDTH = 1170;
const HEIGHT = 1640;

/** The slip as a PNG at three times screen size. The audit screen can load it back. */
export async function receiptImage(payload: Uint8Array, entry: Entry): Promise<Blob> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.textAlign = "center";
  const family = getComputedStyle(document.body).fontFamily;
  const write = (text: string, y: number, size: number, weight = 400, colour = "#000c13") => {
    context.font = `${weight} ${size}px ${family}`;
    context.fillStyle = colour;
    context.fillText(text, WIDTH / 2, y, WIDTH - 60);
  };
  write("DEADINK", 130, 78, 350);
  write(`Receipt ${entry.n}`, 220, 48, 600);
  write(`Member ${entry.member}${entry.label && `, ${entry.label}`}`, 278, 40, 400, "#545456");
  write(dayAndTime(entry.time), 330, 40, 400, "#545456");
  write(rupees(entry.paise), 450, 132);

  const { size, path } = qrMatrix(receiptLink(payload));
  const module = 12;
  context.save();
  context.translate((WIDTH - size * module) / 2, 480);
  context.scale(module, module);
  context.fillStyle = "#000000";
  context.fill(new Path2D(path));
  context.restore();

  write("Checked at the audit. Simulated record.", 1600, 40, 400, "#545456");
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image"))), "image/png"));
}
