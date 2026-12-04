import { format } from "prettier/standalone";
import * as typescript from "prettier/plugins/typescript";
import * as estree from "prettier/plugins/estree";

function keepLineBreaks(text) {
  return text.replace(/[^\r\n]/g, " ");
}

async function typescriptListing(source) {
  const parser = typescript.parsers.typescript;
  const original = await parser.parse(source, { filepath: "study.ts" });
  const ranges = [
    ...original.comments,
    ...original.body.filter((node) => node.type === "ImportDeclaration"),
  ].sort((a, b) => a.range[0] - b.range[0] || b.range[1] - a.range[1]);
  const segments = [];
  let cursor = 0;
  for (const {
    range: [start, end],
  } of ranges) {
    if (end <= cursor) continue;
    segments.push(
      source.slice(cursor, start),
      keepLineBreaks(source.slice(Math.max(cursor, start), end)),
    );
    cursor = end;
  }
  segments.push(source.slice(cursor));
  const code = (
    await format(segments.join(""), {
      parser: "typescript",
      plugins: [typescript, estree],
      printWidth: 74,
      tabWidth: 2,
      endOfLine: "lf",
    })
  ).trimEnd();
  const formatted = await parser.parse(code, { filepath: "study.ts" });
  const functions = {};
  for (const statement of formatted.body) {
    const node = statement.declaration ?? statement;
    if (node.type === "FunctionDeclaration" && node.id) {
      functions[node.id.name] = [
        statement.loc.start.line,
        statement.loc.end.line,
      ];
    }
  }
  return { code, functions };
}

/** The shader is formatted in its authored file. Its preprocessor lines stay intact. */
function shaderListing(source) {
  const lexemes =
    /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g;
  const code = source
    .replace(lexemes, (match) =>
      match.startsWith("/") ? keepLineBreaks(match) : match,
    )
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const functions = {};
  const lines = code.split("\n");
  let current;
  let depth = 0;
  for (const [index, line] of lines.entries()) {
    if (!current) {
      const signature = /^\s*\w+\s+(\w+)\s*\([^;]*\)\s*\{/.exec(line);
      if (!signature) continue;
      current = { name: signature[1], start: index + 1 };
    }
    for (const brace of line.match(/[{}]/g) ?? [])
      depth += brace === "{" ? 1 : -1;
    if (depth === 0) {
      functions[current.name] = [current.start, index + 1];
      current = undefined;
    }
  }
  return { code, functions };
}

export function formatListing(source, language) {
  return language === "GLSL"
    ? Promise.resolve(shaderListing(source))
    : typescriptListing(source);
}
