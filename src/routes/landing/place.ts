import type { CSSProperties } from "react";

const px = (value?: number) => (value === undefined ? undefined : `${value}px`);

/**
 * Coordinates come straight from docs/DESIGN.md, measured on the 1440 px page.
 * `place(left, top)` sets the origin of a section or panel. Used with class "abs",
 * which only applies from 1200 px up.
 */
export const place = (left: number, top: number) => (x: number, y: number, w?: number, h?: number) =>
  ({ "--x": px(x - left), "--y": px(y - top), "--w": px(w), "--h": px(h) }) as CSSProperties;
