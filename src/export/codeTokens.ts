export type CodeTone = "ink" | "keyword" | "literal" | "call";
export type CodeToken = { text: string; tone: CodeTone };

const keywords = new Set((
  "as async await break case catch class const continue declare default delete do else " +
  "enum export extends finally for from function if implements import in instanceof " +
  "interface keyof let new of private protected public readonly return satisfies static " +
  "switch throw try type typeof var while yield void number string boolean unknown " +
  "precision lowp mediump highp uniform inout out layout int uint bool float " +
  "vec2 vec3 vec4 ivec2 ivec3 ivec4 mat2 mat3 mat4 sampler2D"
).split(" "));
const constants = new Set(["false", "true", "null", "undefined", "NaN", "Infinity"]);
const startsExpression = new Set([
  "(", "[", "{", "=", "=>", ",", ";", ":", "!", "?", "&", "|", "+", "-", "*", "%", "~",
  "return", "throw", "case", "yield",
]);

// Each token consumes the exact source, including escaped quotation marks and newlines.
const codePart = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?|0[xX][\da-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?n?|#[A-Za-z_]\w*|[A-Za-z_$][\w$]*|\s+|=>|./guy;
const templatePart = /\\[\s\S]|[^`\\$]+|\$(?!\{)|\$\{|`|\\/gy;
const regexpLiteral = /\/(?:\\.|\[(?:\\.|[^\]\\\r\n])*\]|[^[/\\\r\n])+\/[dgimsuvy]*/gy;
const callAhead = /\s*(?:\?\.\s*)?\(/y;

function append(rows: CodeToken[][], text: string, tone: CodeTone) {
  const fragments = text.split("\n");
  for (let i = 0; i < fragments.length; i++) {
    if (i) rows.push([]);
    const part = fragments[i];
    if (!part) continue;
    const row = rows[rows.length - 1];
    const previous = row.at(-1);
    if (previous?.tone === tone) previous.text += part;
    else row.push({ text: part, tone });
  }
}

/** Tokenize before filtering or wrapping so continued strings retain their ink. */
export function tokenizeCodeLines(lines: readonly string[]): CodeToken[][] {
  if (!lines.length) return [];
  const source = lines.join("\n");
  const rows: CodeToken[][] = [[]];
  const interpolationDepth: number[] = [];
  let inTemplate = false;
  let previous = "";
  let offset = 0;
  while (offset < source.length) {
    const pattern = inTemplate ? templatePart : codePart;
    pattern.lastIndex = offset;
    let text = pattern.exec(source)![0];
    let tone: CodeTone = "ink";
    if (inTemplate) {
      tone = "literal";
      if (text === "${") {
        interpolationDepth.push(0);
        inTemplate = false;
        tone = "ink";
        previous = "{";
      } else if (text === "`") {
        inTemplate = false;
        previous = "value";
      }
    } else if (text === "`") {
      inTemplate = true;
      tone = "literal";
    } else if (text === "}" && interpolationDepth.at(-1) === 0) {
      interpolationDepth.pop();
      inTemplate = true;
    } else if (!/^\s|^\/\/|^\/\*/.test(text)) {
      if (text === "/" && (!previous || startsExpression.has(previous))) {
        regexpLiteral.lastIndex = offset;
        const regex = regexpLiteral.exec(source);
        if (regex) { text = regex[0]; tone = "literal"; }
      }
      const member = previous === ".";
      if (/^['"\d]|^\.\d/.test(text) || (!member && constants.has(text))) tone = "literal";
      else if ((!member && keywords.has(text)) || text.startsWith("#")) tone = "keyword";
      else if (/^[A-Za-z_$]/.test(text)) {
        callAhead.lastIndex = offset + text.length;
        if (callAhead.test(source)) tone = "call";
      }
      if (interpolationDepth.length && (text === "{" || text === "}")) {
        interpolationDepth[interpolationDepth.length - 1] += text === "{" ? 1 : -1;
      }
      previous = text;
    }
    append(rows, text, tone);
    offset += text.length;
  }
  return rows;
}
