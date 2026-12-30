import { useEffect, useId, useRef, useState } from "react";
import { useMedia } from "@/lib/use-media";
import { frameModules, QUIET_ZONE } from "@/qr/encode";
import { frameSide, modulePixels, planToFit } from "@/transfer/fit";
import { frameLink } from "@/transfer/link";
import { createSender, type Plan } from "@/transfer/split";

const WIDEST = 480;
const SPEEDS = { "Very slow": 2, Slow: 5, Normal: 10, Fast: 15 } as const;
type Speed = keyof typeof SPEEDS;

/** Draws one frame: black on white, whole device pixels, four-module border. */
function draw(canvas: HTMLCanvasElement, link: string, pixels: number) {
  const { size, dark } = frameModules(link);
  const side = (size + 2 * QUIET_ZONE) * pixels;
  if (canvas.width !== side) canvas.width = canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) return;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, side, side);
  context.fillStyle = "#000000";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!dark[y * size + x]) continue;
      const from = x;
      while (x + 1 < size && dark[y * size + x + 1]) x++;
      context.fillRect((from + QUIET_ZONE) * pixels, (y + QUIET_ZONE) * pixels, (x - from + 1) * pixels, pixels);
    }
  }
}

/** Plays a Copy as a moving QR code, from the moment it is shown. Text takes the colour around it. */
export function AnimatedCode({ copy, label }: { copy: Uint8Array; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const next = useRef(0);
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  const [chosen, setChosen] = useState<Speed | null>(null);
  const [playing, setPlaying] = useState(true);
  const [width, setWidth] = useState(0);
  const [made, setMade] = useState<{ copy: Uint8Array; plan: Plan; side: number } | null>(null);
  const [shown, setShown] = useState(0);

  const speed = chosen ?? (calm ? "Very slow" : "Normal");
  const ready = made?.copy === copy ? made : null;
  const ratio = devicePixelRatio || 1;
  const pixels = ready && width > 0 ? modulePixels(width, ratio, ready.side) : 0;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  // Cut once per copy: another chunk size would make every phone start again.
  const waiting = !ready && width > 0;
  useEffect(() => {
    if (!waiting) return;
    let current = true;
    void planToFit(copy, width, devicePixelRatio || 1, location.origin)
      .then((plan) => {
        if (!current) return;
        next.current = 0;
        setMade({ copy, plan, side: frameSide(plan.chunkSize, location.origin) });
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
    // The width only matters at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [copy, waiting]);

  useEffect(() => {
    if (!ready || pixels === 0) return;
    const sender = createSender(copy, ready.plan);
    const show = (index: number) => {
      draw(canvas.current!, frameLink(sender.frame(index)), pixels);
      setShown(index + 1);
    };
    // Resizing clears a canvas, so a paused code is drawn again.
    if (!playing) return show(Math.max(0, next.current - 1));

    const every = 1000 / SPEEDS[speed];
    let due = 0;
    // The browser stops these calls in a hidden tab, so the code stops too.
    let request = requestAnimationFrame(function tick(now) {
      // Four milliseconds early is on time: screens refresh in steps.
      if (now >= due - 4) {
        show(next.current++);
        // After a stall, carry on at the chosen speed. Never catch up in a burst.
        due = due + every > now ? due + every : now + every;
      }
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [copy, ready, pixels, playing, speed]);

  const cssSide = ready ? (pixels * ready.side) / ratio : 0;
  const names = (Object.keys(SPEEDS) as Speed[]).filter((name) => name !== "Very slow" || calm);
  return (
    <div className="flex w-full flex-col gap-3" style={{ maxWidth: WIDEST }}>
      <div ref={box} className="grid aspect-square w-full place-items-center bg-white">
        <canvas ref={canvas} role="img" aria-label={label} style={{ width: cssSide, height: cssSide }} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 text-small">
        <button type="button" onClick={() => setPlaying(!playing)} className="h-11 min-w-16 text-left font-semibold underline underline-offset-4">
          {playing ? "Pause" : "Play"}
        </button>
        <SpeedChoice names={names} speed={speed} onChoose={setChosen} />
      </div>
      <p className="text-small tabular-nums">
        {ready ? `Picture ${shown}. A phone needs about ${ready.plan.chunks}, in any order.` : "Preparing the code."}
      </p>
      <p className="text-small">Warning: this code flashes quickly. If flashing patterns affect you, pause it and save the file instead.</p>
    </div>
  );
}

function SpeedChoice({ names, speed, onChoose }: { names: Speed[]; speed: Speed; onChoose: (speed: Speed) => void }) {
  const group = useId();
  return (
    <fieldset className="flex flex-wrap items-center gap-x-5">
      <legend className="sr-only">Speed</legend>
      {names.map((name) => (
        <label key={name} className="flex h-11 items-center gap-2">
          <input type="radio" name={group} checked={name === speed} onChange={() => onChoose(name)} className="size-4 accent-current" /> {name}
        </label>
      ))}
    </fieldset>
  );
}
