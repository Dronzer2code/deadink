/** Arithmetic in GF(2^8) with the polynomial 0x11D. Addition is XOR. */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
let power = 1;
for (let i = 0; i < 255; i++) {
  EXP[i] = power;
  LOG[power] = i;
  power <<= 1;
  if (power & 256) power ^= 0x11d;
}
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

/** Full product table: MUL[(a << 8) | b]. */
const MUL = new Uint8Array(65536);
for (let a = 1; a < 256; a++) {
  for (let b = 1; b < 256; b++) MUL[(a << 8) | b] = EXP[LOG[a] + LOG[b]];
}

export const mul = (a: number, b: number): number => MUL[(a << 8) | b];

export function inverse(a: number): number {
  if (a === 0) throw new RangeError("Zero has no inverse");
  return EXP[255 - LOG[a]];
}

/** target[at + i] += factor * source[from + i], for i < length. */
export function addScaled(
  target: Uint8Array,
  at: number,
  source: Uint8Array,
  from: number,
  length: number,
  factor: number,
): void {
  if (factor === 0) return;
  const row = factor << 8;
  for (let i = 0; i < length; i++) target[at + i] ^= MUL[row | source[from + i]];
}

/**
 * Gauss-Jordan elimination in place, pivoting on the first `unknowns` columns.
 * Returns the pivot column of each leading row. Rows after those have zeros in
 * the first `unknowns` columns.
 */
export function reduce(rows: Uint8Array[], unknowns: number): number[] {
  const pivots: number[] = [];
  const width = rows[0]?.length ?? 0;
  for (let column = 0; column < unknowns && pivots.length < rows.length; column++) {
    const top = pivots.length;
    let found = top;
    while (found < rows.length && rows[found][column] === 0) found++;
    if (found === rows.length) continue;
    [rows[top], rows[found]] = [rows[found], rows[top]];

    const pivot = rows[top];
    const scale = inverse(pivot[column]);
    if (scale !== 1) {
      const row = scale << 8;
      for (let i = column; i < width; i++) pivot[i] = MUL[row | pivot[i]];
    }
    for (let r = 0; r < rows.length; r++) {
      if (r !== top && rows[r][column] !== 0) {
        addScaled(rows[r], column, pivot, column, width - column, rows[r][column]);
      }
    }
    pivots.push(column);
  }
  return pivots;
}
