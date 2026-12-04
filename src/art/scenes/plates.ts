import { clamp, hex, light, mix, rgb, type Scene } from '../grid';
import { studyCells } from '../plates/studyCells';
/** Each specimen preserves the original study's per-cell glyphs and pigment. */
const plates = Object.fromEntries(Object.entries(studyCells).map(([name, base64]) => [name, Uint8Array.from(atob(base64), ch => ch.charCodeAt(0))])) as Record<string, Uint8Array>;
export function samplePlate(id: string, x: number, y: number) {
    const col = Math.floor(x), row = Math.floor(y * .6);
    if (col < 0 || col >= 100 || row < 0 || row >= 72)
        return 0;
    const bytes = plates[id], index = (row * 100 + col) * 4;
    const glyph = bytes[index + 3];
    return glyph ? ((glyph << 24) | (bytes[index] << 16) | (bytes[index + 1] << 8) | bytes[index + 2]) >>> 0 : 0;
}
/** Apply the strongest shift to pigments close to the swatch the artist changed. */
function shiftPigment(pigment: number, anchors: number[], replacements: number[]) {
    const red = pigment >> 16, green = (pigment >> 8) & 255, blue = pigment & 255;
    let redShift = 0, greenShift = 0, blueShift = 0, total = 0;
    for (let i = 0; i < anchors.length; i++) {
        const from = anchors[i], to = replacements[i];
        const r = from >> 16, g = (from >> 8) & 255, b = from & 255;
        const distance = (red-r)**2 + (green-g)**2 + (blue-b)**2;
        const weight = 1 / (2400 + distance)**2;
        total += weight;
        redShift += ((to >> 16) - r) * weight;
        greenShift += (((to >> 8) & 255) - g) * weight;
        blueShift += ((to & 255) - b) * weight;
    }
    const shade = Math.min(1, (.24*red + .54*green + .22*blue) / 90);
    return rgb(red + redShift*shade/total, green + greenShift*shade/total, blue + blueShift*shade/total);
}
export function paintPlate(s: Scene, i: number, j: number, sample: number, brightness = 1) {
    if (!sample)
        return;
    const original = sample & 0xffffff;
    let colour = original;
    if (s.palette !== 0) {
        const named = s.factoryColors ?? s.colors;
        const r = original >> 16, g = (original >> 8) & 255, b = original & 255;
        const lum = clamp((r * .24 + g * .54 + b * .22) / 238);
        const tint = r > g * 1.25 ? named[1] : g > b * 1.1 ? named[2] : named[3];
        colour = light(mix(tint, named[4], lum * .44), lum * 1.18);
    }
    if (s.factoryColors) colour = shiftPigment(colour, s.factoryColors, s.colors);
    s.grid.cell(i, j, String.fromCharCode(sample >>> 24), light(colour, brightness));
}
export function colourLuma(sample: number) {
    return ((sample >>> 16) & 255) * .24 + ((sample >>> 8) & 255) * .54 + (sample & 255) * .22;
}
export const plateBackground = { koi: hex('#050e11'), moth: hex('#080d0d'), tram: hex('#080c12') };
