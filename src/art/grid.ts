import type { ArtOptions } from './model';
export const TAU = Math.PI * 2;
export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const rgb = (r: number, g: number, b: number) => (clamp(r, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(b, 0, 255);
export const hex = (value: string) => parseInt(value.slice(1), 16);
export function mix(a: number, b: number, fraction: number) {
    const k = clamp(fraction);
    return rgb((a >> 16) * (1 - k) + (b >> 16) * k, ((a >> 8) & 255) * (1 - k) + ((b >> 8) & 255) * k, (a & 255) * (1 - k) + (b & 255) * k);
}
export function light(c: number, amount: number) {
    return rgb((c >> 16) * amount, ((c >> 8) & 255) * amount, (c & 255) * amount);
}
export function hash(x: number, y: number, seed = 0): number {
    let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export const mark = (ramp: string, value: number) => ramp[Math.min(ramp.length - 1, Math.floor(clamp(value) * ramp.length))];
export const ellipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
/** World units are square. Character cells are taller than they are wide. */
export function gridGeometry(w: number, h: number, columns: number, minimumWidth = 83, minimumHeight = 103, centerY = 58) {
    const worldWidth = Math.max(minimumWidth, minimumHeight * w / h);
    const cols = Math.round(clamp(columns, 24, 240) * worldWidth / 100);
    const rows = Math.max(4, Math.round(cols * h / w / 1.6));
    const dx = worldWidth / cols, dy = worldWidth * h / w / rows;
    return { cols, rows, dx, dy, left: 50 - worldWidth / 2, top: centerY - rows * dy / 2 };
}
export class Grid {
    data: Uint8Array;
    atmosphere?: { width: number; height: number; pixels: Uint8Array };
    cols: number;
    rows: number;
    dx: number;
    dy: number;
    left: number;
    top: number;
    constructor(w: number, h: number, columns: number, minimumWidth = 83, minimumHeight = 103, centerY = 58) {
        const frame = gridGeometry(w, h, columns, minimumWidth, minimumHeight, centerY);
        this.cols = frame.cols; this.rows = frame.rows;
        this.dx = frame.dx; this.dy = frame.dy;
        this.left = frame.left; this.top = frame.top;
        this.data = new Uint8Array(this.cols * this.rows * 4);
    }
    cell(i: number, j: number, glyph: string, colour: number) {
        if (i < 0 || i >= this.cols || j < 0 || j >= this.rows)
            return;
        const n = (j * this.cols + i) * 4;
        this.data[n] = colour >> 16;
        this.data[n + 1] = colour >> 8;
        this.data[n + 2] = colour;
        this.data[n + 3] = glyph.charCodeAt(0) || 32;
    }
    point(x: number, y: number, glyph: string, colour: number) {
        this.cell(Math.floor((x - this.left) / this.dx), Math.floor((y - this.top) / this.dy), glyph, colour);
    }
    ground(x: number, y: number, glyph: string, colour: number) {
        const i = Math.floor((x - this.left) / this.dx), j = Math.floor((y - this.top) / this.dy);
        if (i < 0 || i >= this.cols || j < 0 || j >= this.rows || this.data[(j * this.cols + i) * 4 + 3]) return;
        this.cell(i, j, glyph, colour);
    }
    region(left: number, top: number, right: number, bottom: number, fn: (x: number, y: number, col: number, row: number) => void) {
        const x0 = Math.max(0, Math.floor((left - this.left) / this.dx));
        const x1 = Math.min(this.cols, Math.ceil((right - this.left) / this.dx));
        const y0 = Math.max(0, Math.floor((top - this.top) / this.dy));
        const y1 = Math.min(this.rows, Math.ceil((bottom - this.top) / this.dy));
        for (let j = y0; j < y1; j++) {
            const y = this.top + (j + .5) * this.dy;
            for (let i = x0; i < x1; i++) fn(this.left + (i + .5) * this.dx, y, i, j);
        }
    }
    stroke(x0: number, y0: number, x1: number, y1: number, glyph: string, colour: number) {
        const steps = Math.ceil(Math.max(Math.abs(x1 - x0) / this.dx, Math.abs(y1 - y0) / this.dy)) * 2 || 1;
        for (let k = 0; k <= steps; k++)
            this.point(x0 + (x1 - x0) * k / steps, y0 + (y1 - y0) * k / steps, glyph, colour);
    }
    polygon(points: readonly (readonly [number, number])[], shade: (x: number, y: number, col: number, row: number) => void, shiftY = 0) {
        let top = Infinity, bottom = -Infinity;
        for (const p of points) {
            top = Math.min(top, p[1]);
            bottom = Math.max(bottom, p[1]);
        }
        const first = Math.max(0, Math.ceil((top + shiftY - this.top) / this.dy - 0.5));
        const end = Math.min(this.rows, Math.ceil((bottom + shiftY - this.top) / this.dy - 0.5));
        const intersections: number[] = [];
        for (let row = first; row < end; row++) {
            const y = this.top + (row + 0.5) * this.dy - shiftY;
            intersections.length = 0;
            for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                const [ax, ay] = points[j], [bx, by] = points[i];
                if ((ay > y) !== (by > y)) intersections.push(ax + (y - ay) * (bx - ax) / (by - ay));
            }
            intersections.sort((a, b) => a - b);
            for (let i = 0; i + 1 < intersections.length; i += 2) {
                const left = Math.max(0, Math.ceil((intersections[i] - this.left) / this.dx - 0.5));
                const right = Math.min(this.cols, Math.ceil((intersections[i + 1] - this.left) / this.dx - 0.5));
                for (let col = left; col < right; col++)
                    shade(this.left + (col + 0.5) * this.dx, y, col, row);
            }
        }
    }
    each(fn: (x: number, y: number, col: number, row: number) => void) {
        for (let j = 0; j < this.rows; j++) {
            const y = this.top + (j + .5) * this.dy;
            for (let i = 0; i < this.cols; i++)
                fn(this.left + (i + .5) * this.dx, y, i, j);
        }
    }
    caption(text: string, y: number, colour: number) {
        const line = text.replace(/[^ -~]/g, ' ').slice(0, Math.max(1, this.cols - 8));
        const first = Math.floor((this.cols - line.length) / 2);
        const row = Math.floor((y - this.top) / this.dy);
        for (let i = 0; i < line.length; i++)
            this.cell(first + i, row, line[i], colour);
    }
}
export interface Scene extends ArtOptions {
    grid: Grid;
    colors: number[];
    /** Retained for matching embedded study pigments to individually edited swatches. */
    factoryColors?: number[];
    value: Record<string, number>;
    sound: number;
}
export function stars(s: Scene, density = .018, tint = 0x849dac) {
    const { grid, time, seed } = s;
    grid.each((_x, _y, i, j) => {
        const n = hash(i, j, seed);
        if (n > 1 - density) {
            const k = hash(i + 3, j + 7, seed);
            grid.cell(i, j, k > .94 ? '+' : k > .54 ? "'" : '.', light(tint, (.16 + .64 * k) * (.84 + .16 * Math.sin(time * .9 + k * 30))));
        }
    });
}
