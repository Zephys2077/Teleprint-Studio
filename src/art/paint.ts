import fragmentSource from './glyphs.frag.glsl?raw';
import { glyphRuns } from './plates/glyphMask';
import type { Grid } from './grid';
const cellWidth = 30, cellHeight = 50, atlasWidth = cellWidth * 16, atlasHeight = cellHeight * 6;
const coverage = new Uint8Array(atlasWidth * atlasHeight);
const runs = atob(glyphRuns);
for (let src = 0, dst = 0; src < runs.length; src += 2) {
    const count = runs.charCodeAt(src);
    coverage.fill(runs.charCodeAt(src + 1), dst, dst + count);
    dst += count;
}
const vertexSource = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;
type GPU = {
    gl: WebGL2RenderingContext;
    canvas: HTMLCanvasElement;
    program: WebGLProgram;
    cells: WebGLTexture;
    cellCols: number;
    cellRows: number;
    masks: WebGLTexture;
    activeMask?: Uint8Array;
    atmosphere: WebGLTexture;
    airWidth: number;
    airHeight: number;
    useAtmosphere: WebGLUniformLocation | null;
    grid: WebGLUniformLocation | null;
    size: WebGLUniformLocation | null;
    bg: WebGLUniformLocation | null;
    glow: WebGLUniformLocation | null;
    rim: WebGLUniformLocation | null;
};
let shared: GPU | null | undefined;
function createGpu(): GPU | null {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
    if (!gl)
        return null;
    const program = gl.createProgram();
    if (!program)
        return null;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
        const shader = gl.createShader(type);
        if (!shader)
            return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
            return null;
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        return null;
    gl.useProgram(program);
    function texture(unit: number, name: string, filter: number) {
        const tex = gl!.createTexture();
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.bindTexture(gl!.TEXTURE_2D, tex);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, filter);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, filter);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        gl!.uniform1i(gl!.getUniformLocation(program!, name), unit);
        return tex;
    }
    const cells = texture(0, 'cells', gl.NEAREST), masks = texture(1, 'masks', gl.NEAREST);
    if (!cells || !masks)
        return null;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, atlasWidth, atlasHeight, 0, gl.RED, gl.UNSIGNED_BYTE, coverage);
    const atmosphere = texture(2, 'atmosphere', gl.LINEAR);
    if (!atmosphere) return null;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); shared = null; });
    canvas.addEventListener('webglcontextrestored', () => { shared = undefined; });
    return { gl, canvas, program, cells, masks, atmosphere, cellCols: 0, cellRows: 0, airWidth: 1, airHeight: 1, useAtmosphere: gl.getUniformLocation(program, 'useAtmosphere'), grid: gl.getUniformLocation(program, 'gridSize'), size: gl.getUniformLocation(program, 'viewport'), bg: gl.getUniformLocation(program, 'paper'), glow: gl.getUniformLocation(program, 'underglow'), rim: gl.getUniformLocation(program, 'rimStrength') };
}
const filteredMasks = new Map<number, Uint8Array>();
const stride = atlasWidth + 1;
const sums = new Uint32Array(stride * (atlasHeight + 1));
for (let y = 0; y < atlasHeight; y++) {
    let row = 0;
    for (let x = 0; x < atlasWidth; x++) {
        row += coverage[y * atlasWidth + x];
        sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
}
/** Integrate the ink under one output pixel. Bounds stay inside the current character. */
function masksForFrame(grid: Grid, w: number, h: number) {
    const width = Math.max(1, Math.min(cellWidth, Math.round(cellWidth * grid.cols / w)));
    const height = Math.max(1, Math.min(cellHeight, Math.round(cellHeight * grid.rows / h)));
    if (width === 1 && height === 1)
        return coverage;
    const key = width * (cellHeight + 1) + height, existing = filteredMasks.get(key);
    if (existing)
        return existing;
    const data = new Uint8Array(coverage.length);
    // Thin glyphs occupy a fraction of a preview pixel. Preserve their tonal weight at small sizes.
    const exponent = .94 - .28 * Math.min(1, (Math.max(width, height) - 1) / 6);
    const left = new Int16Array(atlasWidth), right = new Int16Array(atlasWidth);
    for (let x = 0; x < atlasWidth; x++) {
        const origin = Math.floor(x / cellWidth) * cellWidth;
        left[x] = Math.max(origin, x - (width >> 1));
        right[x] = Math.min(origin + cellWidth, x + Math.ceil(width / 2));
    }
    // Interior samples have the same footprint. Repeated sums can reuse the exact
    // gamma-corrected byte without changing the shape or tonal weight of a glyph.
    const interior = width * height * 255;
    const corrected = new Uint16Array(interior + 1);
    for (let y = 0; y < atlasHeight; y++) {
        const origin = Math.floor(y / cellHeight) * cellHeight;
        const top = Math.max(origin, y - (height >> 1));
        const bottom = Math.min(origin + cellHeight, y + Math.ceil(height / 2));
        for (let x = 0; x < atlasWidth; x++) {
            const x0 = left[x], x1 = right[x];
            const total = sums[bottom * stride + x1] - sums[top * stride + x1] - sums[bottom * stride + x0] + sums[top * stride + x0];
            if (!total) continue;
            const limit = (x1 - x0) * (bottom - top) * 255;
            let value;
            if (limit === interior) {
                if (!corrected[total]) corrected[total] = 1 + Math.round(255 * (total / limit) ** exponent);
                value = corrected[total] - 1;
            } else value = Math.round(255 * (total / limit) ** exponent);
            data[y * atlasWidth + x] = value;
        }
    }
    if (filteredMasks.size >= 18) filteredMasks.delete(filteredMasks.keys().next().value!);
    filteredMasks.set(key, data);
    return data;
}
const glyphStarts = Array.from({ length: 95 }, (_, code) =>
    (code >> 4) * cellHeight * atlasWidth + (code & 15) * cellWidth);

/** Pixel centers determine which columns survive even when the grid is wider than the canvas. */
function pixelColumns(width: number, columns: number) {
    const starts = new Int32Array(columns + 1), glyphX = new Uint8Array(width);
    let nextColumn = 0;
    for (let x = 0; x < width; x++) {
        const u = (x + .5) * columns / width;
        const col = Math.floor(u);
        while (nextColumn <= col) starts[nextColumn++] = x;
        glyphX[x] = Math.floor((u % 1) * cellWidth);
    }
    starts.fill(width, nextColumn);
    return { starts, glyphX, columns };
}

type ColumnLayout = ReturnType<typeof pixelColumns>;
type Atmosphere = NonNullable<Grid['atmosphere']>;

function drawPaper(pixels: ImageData, layout: ColumnLayout, grid: Grid, w: number, h: number,
    masks: Uint8Array, bg: number, glow: number, rim: number) {
    const out = pixels.data, cells = grid.data;
    const { starts, glyphX } = layout;
    const red = bg >> 16, green = (bg >> 8) & 255, blue = bg & 255;
    out.set([red, green, blue, 255], 0);
    const words = new Uint32Array(out.buffer, out.byteOffset, w * h);
    words.fill(words[0]);
    const alpha = new Float64Array(256);
    for (let i = 0; i < alpha.length; i++) alpha[i] = glow + (1 - glow) * i / 255;
    for (let y = 0; y < h; y++) {
        const v = (y + .5) * grid.rows / h;
        const srcRow = Math.floor(v) * grid.cols * 4;
        const atlasY = Math.floor(v % 1 * cellHeight) * atlasWidth;
        for (let col = 0; col < grid.cols; col++) {
            const cell = srcRow + col * 4, code = cells[cell + 3] - 32;
            if (code <= 0 || code >= 95) continue;
            const glyph = glyphStarts[code] + atlasY;
            const r = cells[cell], g = cells[cell + 1], b = cells[cell + 2];
            const k = Math.max(0, b - r) * g / 65025 * rim;
            const dr = r + (209 - r) * k - red;
            const dg = g + (255 - g) * k - green;
            const db = b + (255 - b) * k - blue;
            let d = (y * w + starts[col]) * 4;
            const end = starts[col + 1];
            for (let x = starts[col]; x < end; x++, d += 4) {
                const a = alpha[masks[glyph + glyphX[x]]];
                out[d] = red + dr * a;
                out[d + 1] = green + dg * a;
                out[d + 2] = blue + db * a;
            }
        }
    }
}

function drawAtmosphere(pixels: ImageData, layout: ColumnLayout, grid: Grid, w: number, h: number,
    masks: Uint8Array, air: Atmosphere) {
    const { starts, glyphX } = layout;
    const out = pixels.data, cells = grid.data;
    const airX = new Int32Array(w), airMix = new Float32Array(w);
    for (let x = 0; x < w; x++) {
        const sample = Math.max(0, Math.min(air.width - 1.00001, (x + .5) * air.width / w - .5));
        airX[x] = Math.floor(sample) * 4;
        airMix[x] = sample % 1;
    }
    // Several output scanlines share each pair of sky rows. Interpolate across once
    // and retain double precision until the completed picture is written to ImageData.
    function sampleRow(row: number, dest: Float64Array) {
        const offset = Math.min(row, air.height - 1) * air.width * 4;
        for (let x = 0; x < w; x++) {
            const i = offset + airX[x], right = i + (air.width > 1 ? 4 : 0);
            const fraction = airMix[x];
            for (let ch = 0; ch < 3; ch++)
                dest[x * 3 + ch] = air.pixels[i + ch] * (1 - fraction) + air.pixels[right + ch] * fraction;
        }
    }
    let upper = new Float64Array(w * 3), lower = new Float64Array(w * 3);
    let previousRow = -2;
    for (let y = 0; y < h; y++) {
        const v = (y + .5) * grid.rows / h, srcRow = Math.floor(v) * grid.cols * 4;
        const atlasY = Math.floor(v % 1 * cellHeight) * atlasWidth;
        const airY = Math.max(0, Math.min(air.height - 1.00001, (y + .5) * air.height / h - .5));
        const row = Math.floor(airY), fy = airY % 1;
        if (row !== previousRow) {
            if (row === previousRow + 1) [upper, lower] = [lower, upper];
            else sampleRow(row, upper);
            sampleRow(row + 1, lower);
            previousRow = row;
        }
        for (let col = 0; col < grid.cols; col++) {
            const cell = srcRow + col * 4, code = cells[cell + 3] - 32;
            const visible = code > 0 && code < 95;
            const glyph = visible ? glyphStarts[code] + atlasY : 0;
            const end = starts[col + 1];
            let d = (y * w + starts[col]) * 4;
            for (let x = starts[col]; x < end; x++, d += 4) {
                const a = visible ? masks[glyph + glyphX[x]] / 255 : 0;
                for (let ch = 0; ch < 3; ch++) {
                    const i = x * 3 + ch;
                    const base = upper[i] * (1 - fy) + lower[i] * fy;
                    out[d + ch] = base + (Math.max(base, cells[cell + ch]) - base) * a;
                }
            }
        }
    }
}

const softwareFrames = new WeakMap<CanvasRenderingContext2D, {
    width: number; height: number; pixels: ImageData; layout: ColumnLayout;
}>();
/** A software atlas uses the same glyph coverage on machines without WebGL 2. */
function drawSoftware(ctx: CanvasRenderingContext2D, grid: Grid, w: number, h: number, bg: number, glow: number, rim: number) {
    let frame = softwareFrames.get(ctx);
    if (!frame || frame.width !== w || frame.height !== h) {
        const pixels = ctx.createImageData(w, h);
        pixels.data.fill(255);
        frame = {width: w, height: h, pixels, layout: pixelColumns(w, grid.cols)};
        softwareFrames.set(ctx, frame);
    } else if (frame.layout.columns !== grid.cols) {
        frame.layout = pixelColumns(w, grid.cols);
    }
    const masks = masksForFrame(grid, w, h);
    if (grid.atmosphere) drawAtmosphere(frame.pixels, frame.layout, grid, w, h, masks, grid.atmosphere);
    else drawPaper(frame.pixels, frame.layout, grid, w, h, masks, bg, glow, rim);
    ctx.putImageData(frame.pixels, 0, 0);
}
export function drawGrid(canvas: HTMLCanvasElement, grid: Grid, background: number, glow: number, rim: number) {
    const ctx = canvas.getContext('2d');
    if (!ctx)
        throw new Error('The browser could not open the artwork canvas. Close another preview and try again.');
    const w = canvas.width, h = canvas.height;
    if (shared === undefined)
        shared = createGpu();
    if (!shared || shared.gl.isContextLost()) {
        drawSoftware(ctx, grid, w, h, background, glow, rim);
        return;
    }
    const gpu = shared, gl = gpu.gl;
    if (gpu.canvas.width !== w)
        gpu.canvas.width = w;
    if (gpu.canvas.height !== h)
        gpu.canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.useProgram(gpu.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gpu.cells);
    if (gpu.cellCols !== grid.cols || gpu.cellRows !== grid.rows) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, grid.cols, grid.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, grid.data);
        gpu.cellCols = grid.cols;
        gpu.cellRows = grid.rows;
    } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.cols, grid.rows, gl.RGBA, gl.UNSIGNED_BYTE, grid.data);
    }
    const masks = masksForFrame(grid, w, h);
    if (masks !== gpu.activeMask) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, gpu.masks);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, atlasWidth, atlasHeight, gl.RED, gl.UNSIGNED_BYTE, masks);
        gpu.activeMask = masks;
    }
    gl.uniform1i(gpu.useAtmosphere, grid.atmosphere ? 1 : 0);
    if (grid.atmosphere) {
        const {width, height, pixels} = grid.atmosphere;
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, gpu.atmosphere);
        if (width !== gpu.airWidth || height !== gpu.airHeight) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            gpu.airWidth = width;
            gpu.airHeight = height;
        } else {
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        }
    }
    gl.uniform1f(gpu.glow, grid.atmosphere ? 0 : glow);
    gl.uniform1f(gpu.rim, rim);
    gl.uniform2f(gpu.size, w, h);
    gl.uniform2f(gpu.grid, grid.cols, grid.rows);
    gl.uniform3f(gpu.bg, (background >> 16) / 255, ((background >> 8) & 255) / 255, (background & 255) / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(gpu.canvas, 0, 0);
}
