export type Point = readonly [number, number];
export type PaintingOptions = Readonly<Record<string, number | undefined>>;

export const GINGER = ["#cb785a", "#874e50", "#f3bb80", "#e7a28a"] as const;
export const BLUE = ["#879ca0", "#596978", "#c9d2c4", "#cf9a99"] as const;

export function ease(value: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

export function range(start: number, stop?: number, step = 1) {
  const first = stop === undefined ? 0 : start;
  const last = stop ?? start;
  return Array.from({ length: Math.max(0, Math.ceil((last - first) / step)) }, (_, index) => first + index * step);
}

export function blend(first: string, second: string, amount: number) {
  const color = (hex: string, offset: number) => parseInt(hex.slice(offset, offset + 2), 16);
  let result = "#";
  for (const offset of [1, 3, 5]) {
    const a = color(first, offset);
    result += Math.round(a + (color(second, offset) - a) * amount)
      .toString(16)
      .padStart(2, "0");
  }
  return result;
}
