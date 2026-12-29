import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** The two colours of each slot, shown until the picture loads or if it cannot. */
const COLOURS: Record<string, [string, string]> = {
  a: ["transparent", "transparent"], b: ["#1c1008", "#a9c3d6"], c1: ["#ffffff", "#c9cdd2"], c2: ["#000c13", "#3b4650"], c3: ["#ff5400", "#7a2a05"],
  d: ["#72929f", "#d39b5b"], e: ["#8b918d", "#ffffff"], f: ["#c9b79c", "#e8dfd0"], g: ["#152e2e", "#d8d2bd"], h: ["#939eb0", "#024380"],
  i: ["#dfdeca", "#7e9468"], j: ["#5f8a6a", "#24402f"], k: ["#d9b04a", "#231b01"], l: ["#d79b6c", "#4d6a3a"], m: ["#7d8250", "#2c2f1c"],
  n: ["#061261", "#0c0c3c"], o: ["#3466a0", "#151f15"], p: ["#5ebce0", "#1e1b0c"], q1: ["#25667b", "#1e1b0c"], q2: ["#212403", "#8c8f45"],
  q3: ["#2d3412", "#7c8078"], r: ["#01469b", "#030a1c"],
};

export function Picture({ slot, alt = "", className, style, eager }: {
  slot: string; alt?: string; className?: string; style?: CSSProperties; eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [top, bottom] = COLOURS[slot];
  return (
    <span
      className={cn("block overflow-hidden", className)}
      style={{ ...style, background: top === "transparent" ? undefined : `linear-gradient(180deg, ${top}, ${bottom})` }}
    >
      {!failed && (
        <img
          src={`/images/${slot}.webp`} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-[400ms] ease-out group-hover/card:scale-[1.03] motion-reduce:transform-none"
        />
      )}
    </span>
  );
}
