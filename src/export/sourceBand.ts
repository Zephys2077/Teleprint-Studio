import type { SourceBlock } from "../art/model";
import { clamp, hex, mix } from "../art/grid";
import {
  defaultCodeBand,
  normalizeCodeBand,
  type CodeBandSettings,
  type CodeScrollHighlight,
} from "./codeScrollHighlight";
import {
  resolveCodeHighlight,
  tokenizeCodeLines,
  type CodeHighlightColors,
} from "./codeHighlight";
import {
  drawingLines,
  sourceLabel,
  sourcePassTitle,
  sourceTokens,
} from "./sourcePresentation";

const mono = 'Consolas, "Liberation Mono", monospace';
type Tokens = ReturnType<typeof sourceTokens>;
type Row = { tokens: Tokens; number: string; active: boolean; indent: number };

function smoothstep(t: number) {
  return t * t * (3 - 2 * t);
}

// The playhead gives the same row for a seek, paused preview or exported frame.
// Reflect at the ends to revisit short passages without snapping back to the top.
function bandPosition(lines: number[], elapsed: number, style: Exclude<CodeScrollHighlight, "off">) {
  const last = lines.length - 1;
  if (last < 1) return { row: lines[0] ?? 0, travel: lines[0] ?? 0, direction: 1 };
  const beat = Math.max(0, elapsed - 0.16) / (style === "sweep" ? 0.62 : 0.74);
  const tick = Math.floor(beat);
  const fraction = beat - tick;
  const phase = tick % (2 * last);
  const from = last - Math.abs(phase - last);
  const to = phase < last ? from + 1 : from - 1;
  const distance = lines[to] - lines[from];
  // Continuous travel eases into the two end rows so a sweep turns without a jolt.
  let sweep = fraction;
  if (from === 0 || from === last) sweep -= fraction * (1 - fraction) ** 2;
  if (to === 0 || to === last) sweep += fraction ** 2 * (1 - fraction);
  const travel = lines[from] + distance * sweep;
  const direction = Math.sign(distance);
  if (style === "sweep") return { row: travel, travel, direction };
  const glide = style === "step" ? 0 : smoothstep(Math.max(0, (fraction - 0.35) / 0.65));
  return { row: lines[from] + distance * glide, travel, direction };
}

const paper = 0x151917;
const cssHex = (value: number) => "#" + value.toString(16).padStart(6, "0");

function luminance(value: number) {
  const linear = (byte: number) => {
    const channel = byte / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(value >> 16) + 0.7152 * linear((value >> 8) & 255) + 0.0722 * linear(value & 255);
}

// Only the narrow rail takes the bright accent. Everything passing under the
// type, including the outline's horizontal rules, keeps a 4.5:1 contrast.
function bandInks(settings: CodeBandSettings, theme: CodeHighlightColors) {
  let edge = hex(settings.color);
  const picked = edge;
  for (let i = 1; i <= 16 && luminance(edge) < 0.20; i++) edge = mix(picked, 0xffffff, i / 16);
  const normal = settings.color === defaultCodeBand.color ? 0x243d30 : mix(paper, edge, 0.20);
  let fill = settings.strength <= 65
    ? mix(paper, normal, settings.strength / 65)
    : mix(normal, edge, (settings.strength - 65) / 350);
  const weakestInk = Math.min(...[theme.ink, theme.call, theme.keyword, theme.literal, "#a0aaa1"].map(color => luminance(hex(color))));
  const maxLuminance = (weakestInk + 0.05) / 4.5 - 0.05;
  const requested = fill;
  for (let i = 1; i <= 32 && luminance(fill) > maxLuminance; i++) fill = mix(requested, paper, i / 32);
  const edgeWeight = 0.55 + 0.45 * clamp((settings.strength - 20) / 45);
  edge = mix(paper, edge, edgeWeight);
  return {
    edge: cssHex(edge),
    rail: cssHex(mix(paper, edge, 0.42)),
    fill: cssHex(fill),
    wash: cssHex(mix(paper, fill, settings.treatment === "outline" ? 0.28 : 0.62)),
    trailEnd: cssHex(mix(paper, fill, 0.26)),
  };
}

function paintHighlight(
  ctx: CanvasRenderingContext2D, inks: ReturnType<typeof bandInks>, treatment: CodeBandSettings["treatment"],
  width: number, leading: number, rail: number, top: number, head: number, lines: number,
) {
  const height = lines * leading;
  const hairline = Math.max(1, Math.round(rail / 3));
  if (treatment === "trail") {
    const gradient = ctx.createLinearGradient(0, top, 0, top + height);
    const peak = clamp((head + leading * 0.5 - top) / height);
    gradient.addColorStop(0, inks.trailEnd);
    gradient.addColorStop(peak, inks.fill);
    gradient.addColorStop(1, inks.trailEnd);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, top, width, height);
  } else {
    if (lines > 1 || treatment === "outline") {
      ctx.fillStyle = inks.wash;
      ctx.fillRect(0, top, width, height);
    }
    ctx.fillStyle = inks.fill;
    if (treatment === "outline") {
      ctx.fillRect(0, top, width, hairline);
      ctx.fillRect(0, top + height - hairline, width, hairline);
      ctx.fillStyle = inks.rail;
      ctx.fillRect(width - hairline, top, hairline, height);
    } else {
      ctx.fillRect(0, head, width, leading);
    }
  }
  if (lines > 1) {
    ctx.fillStyle = inks.rail;
    ctx.fillRect(0, top, hairline, height);
  }
  ctx.fillStyle = inks.edge;
  ctx.fillRect(0, head, rail, leading);
}

// Feed the paper in small groups. The band can cross several lines on screen
// before the paper catches up; the whole band stays inside the reading window.
function readingOffset(row: number, travel: number, visible: number, rowCount: number) {
  const stride = Math.max(1, Math.floor(visible / 2));
  const lead = Math.max(0, visible - stride - 1);
  const page = Math.max(0, travel - lead) / stride;
  const whole = Math.floor(page);
  const feed = smoothstep(Math.max(0, ((page - whole) - 0.5) * 2));
  const wanted = (whole + feed) * stride;
  return Math.max(0, row - visible + 1, Math.min(wanted, row, rowCount - visible));
}

function wrap(text: string, columns: number, tokens: Tokens) {
  const rows: Pick<Row, "tokens" | "indent">[] = [];
  const hanging = Math.min(
    (text.match(/^ */)?.[0].length ?? 0) + 2,
    Math.floor(columns / 3),
  );
  let start = 0;
  do {
    const indent = start ? hanging : 0;
    const limit = columns - indent;
    // A glyph string can include code points represented by surrogate pairs.
    const slice = Array.from(text.slice(start)).slice(0, limit).join("");
    let count = slice.length;
    if (start + count < text.length) {
      const breakAt = [...slice.matchAll(/[\s,()+*/-]/g)].at(-1)?.index;
      if (breakAt !== undefined && breakAt >= count / 2) count = breakAt + 1;
    }
    const end = start + count;
    let position = 0;
    const row: Tokens = [];
    for (const token of tokens) {
      const a = Math.max(start - position, 0);
      const b = Math.min(end - position, token.text.length);
      if (a < b) row.push({ text: token.text.slice(a, b), tone: token.tone });
      position += token.text.length;
      if (position >= end) break;
    }
    rows.push({ tokens: row, indent });
    start = end;
  } while (start < text.length);
  return rows;
}

function fitCaption(ctx: CanvasRenderingContext2D, caption: string, limit: number) {
  if (ctx.measureText(caption).width <= limit) return caption;
  const chars = Array.from(caption);
  if (ctx.measureText("…").width > limit) return "";
  while (chars.length && ctx.measureText(chars.join("") + "…").width > limit) chars.pop();
  return chars.join("") + "…";
}

function makeBand(
  width: number,
  height: number,
  scale: number,
  fontSize: number,
  block: SourceBlock,
  follow: boolean,
  theme: CodeHighlightColors,
  scrollHighlight: CodeScrollHighlight,
  settings: CodeBandSettings,
  projectTitle?: string,
) {
  const enhanced = theme !== resolveCodeHighlight("off");
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d", { alpha: false })!;
  const size = Math.max(1, fontSize * scale);
  const pad = Math.round(30 * scale);
  const leading = Math.max(1, Math.round(size * 1.35));
  ctx.font = size + "px " + mono;
  const charWidth = ctx.measureText("0").width;
  const excerpt = block.text.replace(/\r/g, "").split("\n");
  const lastLine = block.startLine + excerpt.length - 1;
  const context = follow ? block.context : undefined;
  const gutter =
    (String(lastLine + (context?.after.length ?? 0)).length + 1.6) * charWidth;
  const columns = Math.max(
    8,
    Math.floor((width - 2 * pad - gutter) / charWidth),
  );
  const rowsFor = (lines: string[], first: number, active: boolean): Row[] => {
    const expanded = lines.map((line) => line.replace(/\t/g, "    "));
    const highlighted = active && enhanced ? tokenizeCodeLines(expanded) : null;
    return drawingLines(expanded, first).flatMap(({ code, line }, index) =>
      wrap(code, columns, highlighted?.[index] ?? sourceTokens(code)).map((row, i) => ({
        ...row,
        active,
        number: i ? "" : String(line),
      })),
    );
  };
  let rows = rowsFor(excerpt, block.startLine, true);
  const titleSize = Math.max(18 * scale, Math.min(30 * scale, size * 0.94));
  const ruleY = Math.round(pad * 0.98 + titleSize);
  const bodyY = Math.round(ruleY + Math.max(7 * scale, size * 0.32));
  const bodyBottom = height - Math.round(10 * scale);
  const visible = Math.max(1, Math.floor((bodyBottom - bodyY) / leading));

  if (context && rows.length < visible) {
    const spare = visible - rows.length;
    const before = rowsFor(
      context.before,
      block.startLine - context.before.length,
      false,
    );
    const after = rowsFor(context.after, lastLine + 1, false);
    const count = Math.max(Math.floor(spare / 3), spare - after.length);
    let start = Math.max(0, before.length - count);
    while (start < before.length && before[start].indent) start++;
    const preceding = before.slice(start);
    rows = [...preceding, ...rows, ...after.slice(0, spare - preceding.length)];
  }
  const pass = sourcePassTitle(block.symbol);
  const heading = projectTitle?.trim();
  const metadataFont = Math.round(titleSize * 0.73 * 10) / 10 + "px " + mono;
  const headingFont = "600 " + titleSize + "px Arial, sans-serif";
  const available = Math.max(0, width - 2 * pad);
  ctx.font = metadataFont;
  const detail = fitCaption(ctx, heading ? pass : sourceLabel(block.file), available * .4);
  const titleRoom = available - (detail ? ctx.measureText(detail).width + size : 0);
  ctx.font = headingFont;
  const title = fitCaption(ctx, heading || pass, titleRoom);
  const firstActive = rows.findIndex((row) => row.active);
  const legacyStationary = scrollHighlight === "off"
    && settings.lines === 1 && settings.treatment === "block"
    && settings.strength === defaultCodeBand.strength && settings.color === defaultCodeBand.color;
  const bandLines = legacyStationary ? [] : rows.flatMap((row, i) =>
    row.active && (follow || i < visible) && row.tokens.some(token => /\S/.test(token.text)) ? [i] : [],
  );
  const firstBandRow = bandLines[0] ?? firstActive;
  const lastBandRow = bandLines.at(-1) ?? firstBandRow;
  const bandSize = Math.min(settings.lines, visible, lastBandRow - firstBandRow + 1);
  const inks = bandInks(settings, theme);
  const railWidth = Math.max(2, Math.round(3 * scale));
  const maxScroll = Math.max(0, rows.length - visible) * leading;
  // Moving the band never changes the type. Measure each visible run once
  // at this panel's font size and reuse its advance throughout the passage.
  const advances = new Map<string, number>();
  function advance(text: string) {
    let width = advances.get(text);
    if (width === undefined) {
      width = ctx.measureText(text).width;
      advances.set(text, width);
    }
    return width;
  }
  let painted = "";

  return (elapsed: number) => {
    // Hold each baseline while reading, then glide into the next on exact pixels.
    const steps = Math.max(0, (elapsed - 1.45) / 0.82);
    const fraction = Math.min(1, (steps % 1) / 0.34);
    const eased = fraction * fraction * (3 - 2 * fraction);
    let offset = follow
      ? Math.min(maxScroll, Math.round((Math.floor(steps) + eased) * leading))
      : 0;
    let groupY = bodyY + firstBandRow * leading - offset;
    let bandY = groupY;
    if (scrollHighlight !== "off" && bandLines.length) {
      const { row, travel, direction } = bandPosition(bandLines, elapsed * settings.speed, scrollHighlight);
      // The centered block and frame cover adjacent printed rows. The trail
      // grows behind the lead and pivots within the same group at either end.
      const rowsBeforeLead = settings.treatment === "trail"
        ? (direction > 0 ? bandSize - 1 : 0)
        : Math.floor((bandSize - 1) / 2);
      const group = clamp(row - rowsBeforeLead, firstBandRow, lastBandRow - bandSize + 1);
      if (follow) {
        const paperOffset = readingOffset(row, travel, visible, rows.length);
        offset = Math.round(clamp(paperOffset, group + bandSize - visible, group) * leading);
      }
      groupY = bodyY + Math.round(group * leading) - offset;
      bandY = bodyY + Math.round(row * leading) - offset;
    }
    const entry = follow ? Math.min(10, Math.floor(elapsed * 32)) / 10 : 1;
    const state = offset + "|" + entry + "|" + groupY + "|" + bandY;
    if (painted === state) return surface;
    painted = state;
    ctx.fillStyle = "#151917";
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.font = metadataFont;
    ctx.fillStyle = "#a6b0a8";
    ctx.fillText(detail, width - pad, ruleY / 2);
    ctx.textAlign = "left";
    ctx.font = headingFont;
    ctx.fillStyle = "#f1f2e9";
    ctx.fillText(title, pad, ruleY / 2);
    ctx.fillStyle = "#3a413c";
    ctx.fillRect(pad, ruleY, width - 2 * pad, Math.max(1, Math.round(scale)));
    ctx.fillStyle = theme.accent;
    ctx.fillRect(
      pad,
      ruleY,
      Math.round((12 + 35 * entry) * scale),
      Math.max(1, Math.round(2 * scale)),
    );

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bodyY, width, bodyBottom - bodyY);
    ctx.clip();
    if (bandLines.length) {
      paintHighlight(ctx, inks, settings.treatment, width, leading, railWidth, groupY, bandY, bandSize);
    }
    ctx.font = size + "px " + mono;
    const start = Math.floor(offset / leading);
    for (let i = start; i < Math.min(rows.length, start + visible + 2); i++) {
      const row = rows[i];
      const y = bodyY + i * leading - offset;
      const mid = Math.round(y + leading / 2);
      if (legacyStationary && i === firstActive) {
        ctx.fillStyle = theme.activeRow;
        ctx.fillRect(0, y, width, leading);
        ctx.fillStyle = theme.accent;
        ctx.fillRect(0, y, Math.max(2, Math.round(3 * scale)), leading);
      }
      ctx.textAlign = "right";
      ctx.fillStyle = row.active ? "#a0aaa1" : "#7b877e";
      ctx.fillText(row.number, Math.round(pad + gutter - 1.5 * charWidth), mid);
      let x = pad + gutter + row.indent * charWidth;
      ctx.textAlign = "left";
      for (const token of row.tokens) {
        ctx.fillStyle = row.active ? theme[token.tone] : theme.context;
        ctx.fillText(token.text, Math.round(x), mid);
        x += advance(token.text);
      }
    }
    ctx.restore();
    return surface;
  };
}

const panels = new WeakMap<
  HTMLCanvasElement,
  {
    key: string;
    block: SourceBlock;
    theme: CodeHighlightColors;
    frame: ReturnType<typeof makeBand>;
  }
>();

export function drawSourceBand(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  top: number,
  block: SourceBlock,
  fontSize: number,
  follow: boolean,
  elapsed: number,
  theme: CodeHighlightColors,
  scrollHighlight: CodeScrollHighlight = "off",
  band: CodeBandSettings = defaultCodeBand,
  projectTitle?: string,
) {
  const { width, height } = canvas;
  const key = [width, height, top, fontSize, follow, scrollHighlight,
    band.lines, band.treatment, band.strength, band.color, scrollHighlight === "off" ? 1 : band.speed,
    projectTitle ?? "",
  ].join("|");
  let panel = panels.get(canvas);
  if (!panel || panel.key !== key || panel.block !== block || panel.theme !== theme) {
    const scale = Math.min(width, height) / 1080;
    panel = {
      key,
      block,
      theme,
      frame: makeBand(width, height - top, scale, fontSize, block, follow, theme, scrollHighlight, normalizeCodeBand(band), projectTitle),
    };
    panels.set(canvas, panel);
  }
  ctx.drawImage(panel.frame(elapsed), 0, top);
}
