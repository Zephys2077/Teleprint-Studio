import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Dialog, type AudioController } from "./WorkspaceParts";
import { Icon } from "./Icons";
import { getSourceRevision, resolveSourceBlock } from "./export";
import {
  drawingLines,
  orderedDrawingPasses,
  sourceLabel,
  sourcePassTitle,
  sourceTokens,
} from "./export/sourcePresentation";
import { tokenizeCodeLines, type CodeHighlightColors, type CodeHighlightPreset, type CodeToken } from "./export/codeHighlight";
import { getPreset } from "./art";
import { getDrawingListing, getSourceBlocks } from "./art/source";
import type { RevealStyle } from "./art/reveal";
import { timeLabel, type Blocks } from "./project";
import "./sourceReader.css";

const CodeLine = memo(function CodeLine({
  code,
  needle,
  tokens,
}: {
  code: string;
  needle: string;
  tokens: readonly CodeToken[];
}) {
  // Search highlights cross token boundaries, including expressions with spaces.
  const matches: { start: number; end: number }[] = [];
  if (needle) {
    const lower = code.toLowerCase();
    for (
      let i = lower.indexOf(needle);
      i >= 0;
      i = lower.indexOf(needle, i + needle.length)
    ) {
      matches.push({ start: i, end: i + needle.length });
    }
  }
  let position = 0;
  return (
    <code>
      {tokens.map((token, i) => {
        const start = position;
        const end = start + token.text.length;
        position = end;
        const parts = [];
        let cursor = start;
        for (const match of matches) {
          if (match.end <= start || match.start >= end) continue;
          const a = Math.max(start, match.start),
            b = Math.min(end, match.end);
          if (cursor < a) parts.push(code.slice(cursor, a));
          parts.push(<mark key={a}>{code.slice(a, b)}</mark>);
          cursor = b;
        }
        parts.push(code.slice(cursor, end));
        return (
          <span key={i} className={"source-" + token.tone}>
            {parts}
          </span>
        );
      })}
      {!code && " "}
    </code>
  );
});

export function SourceReader({
  projectTitle,
  version,
  highlight,
  colors,
  id,
  blocks,
  sourceMode,
  fixedBlock,
  canUse,
  valuesAt,
  onClose,
  onUse,
  audio,
  duration,
  processingSpeed,
  revealStyle,
}: {
  projectTitle: string;
  version: 1 | 2;
  highlight: CodeHighlightPreset;
  colors: CodeHighlightColors;
  audio: AudioController;
  duration: number;
  processingSpeed?: number;
  revealStyle?: RevealStyle;
  id: string;
  blocks: Blocks;
  sourceMode: "fixed" | "follow";
  fixedBlock: number;
  canUse: boolean;
  valuesAt: (time: number) => Record<string, number>;
  onClose: () => void;
  onUse: (i: number) => void;
}) {
  const [follow, setFollow] = useState(sourceMode === "follow");
  const [pinned, setPinned] = useState(fixedBlock);
  const [search, setSearch] = useState("");
  const [full, setFull] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const copyField = useRef<HTMLTextAreaElement>(null);
  const [t, setT] = useState(audio.currentTime);
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setT(audio.currentTime());
    if (!audio.playing) return;
    const timer = setInterval(() => setT(audio.currentTime()), 100);
    return () => clearInterval(timer);
  }, [audio.currentTime, audio.playing]);

  const selected = follow
    ? Math.max(
        0,
        blocks.indexOf(
          resolveSourceBlock(id, t, "follow", 0, blocks, duration, processingSpeed)!,
        ),
      )
    : Math.max(0, Math.min(blocks.length - 1, pinned));
  const block = blocks[selected] ?? blocks[0];
  const label = block ? sourceLabel(block.file) : "";
  const complete = block ? getDrawingListing(block.file, version) : undefined;
  const hasCurrentSource =
    Boolean(complete) &&
    getSourceRevision(id, blocks) === getSourceRevision(id, getSourceBlocks(id, version, revealStyle));
  const [archived, setArchived] = useState<{
    block: Blocks[number];
    code?: string;
  } | null>(null);
  useEffect(() => {
    if (!block || hasCurrentSource) return;
    let active = true;
    // Historical snapshots can predate the canonical formatted listings.
    void import("./art/formatListing.mjs")
      .then(({ formatListing }) => formatListing(block.text, block.language))
      .then(({ code }) => {
        if (active) setArchived({ block, code });
      })
      .catch(() => {
        if (active) setArchived({ block });
      });
    return () => {
      active = false;
    };
  }, [block, hasCurrentSource]);
  const showFile = full && hasCurrentSource;
  const first = showFile || !hasCurrentSource ? 1 : (block?.startLine ?? 1);
  const source = hasCurrentSource
    ? showFile
      ? complete?.code
      : block?.text
    : archived?.block === block
      ? archived?.code
      : undefined;
  const useStudioInk = highlight === "off";
  const allLines = useMemo(() => {
    if (!source) return [];
    const listing = source.split("\n");
    const tokens = useStudioInk ? listing.map(sourceTokens) : tokenizeCodeLines(listing);
    return drawingLines(listing, first).map((row, i) => ({ ...row, tokens: tokens[i] }));
  }, [source, first, useStudioInk]);
  const orderedCues = useMemo(() => orderedDrawingPasses(blocks), [blocks]);
  const needle = search.trim().toLowerCase();
  const lines = useMemo(
    () =>
      needle
        ? allLines.filter((row) => row.code.toLowerCase().includes(needle))
        : allLines,
    [allLines, needle],
  );

  useLayoutEffect(() => {
    const view = viewport.current;
    if (!view) return;
    const active =
      showFile && !needle
        ? view.querySelector<HTMLElement>("[data-signature]")
        : null;
    view.scrollTop = active
      ? Math.max(0, active.offsetTop - view.clientHeight * 0.2)
      : 0;
  }, [block, needle, showFile]);
  useEffect(() => {
    setCopyStatus("");
    setManualCopy(false);
  }, [block, showFile]);
  useLayoutEffect(() => {
    if (manualCopy) {
      copyField.current?.focus();
      copyField.current?.select();
    }
  }, [manualCopy]);
  useEffect(() => {
    if (!copyStatus) return;
    const timer = window.setTimeout(() => setCopyStatus(""), 2200);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  const end = block ? block.startLine + block.text.split("\n").length - 1 : 0;
  const controls = getPreset(id, version).controls;
  return (
    <Dialog title="Source inspector" wide onClose={onClose}>
      <div className="manuscript">
        <div className="manuscript-toolbar">
          <strong dir="auto">{projectTitle}</strong>
          <label className="check">
            <input
              type="checkbox"
              checked={follow}
              onChange={(e) => {
                setPinned(selected);
                setFollow(e.target.checked);
              }}
            />
            Follow playhead
          </label>
        </div>
        <div className="reader-transport">
          <button
            className="icon-button"
            aria-label={
              audio.playing ? "Pause source preview" : "Play source preview"
            }
            onClick={() => (audio.playing ? audio.pause() : void audio.play())}
          >
            <Icon name={audio.playing ? "pause" : "play"} size={15} />
          </button>
          <input
            aria-label="Source playhead"
            aria-valuetext={timeLabel(t) + " of " + timeLabel(duration)}
            type="range"
            min={0}
            max={duration}
            step={0.01}
            value={t}
            onChange={(e) => {
              const time = +e.target.value;
              audio.seek(time);
              setT(time);
            }}
          />
          <output>{timeLabel(t)}</output>
        </div>
        <div className="reader-controls">
          <label>
            Drawing pass
            <select
              value={selected}
              onChange={(e) => {
                setPinned(+e.target.value);
                setFollow(false);
              }}
            >
              {orderedCues.map(({ cue, index }) => (
                <option key={index} value={index}>
                  {sourcePassTitle(cue.symbol)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Find in source
            <input
              type="search"
              placeholder="Find code…"
              value={search}
              onChange={(e) => {
                setPinned(selected);
                setSearch(e.target.value);
                setFollow(false);
              }}
            />
          </label>
        </div>
        {block ? (
          <>
            <div
              className="manuscript-sheet"
              data-highlight={highlight}
              style={{
                "--source-ink": colors.ink,
                "--source-keyword": colors.keyword,
                "--source-literal": colors.literal,
                "--source-call": colors.call,
                "--source-accent": colors.accent,
                "--source-active-row": colors.activeRow,
              } as CSSProperties}
            >
              <div className="manuscript-bar">
                <div className="manuscript-file">
                  <Icon name="code" size={17} />
                  <strong>{label}</strong>
                  <span>{block.language}</span>
                </div>
                <div
                  className="manuscript-scopes"
                  role="group"
                  aria-label="Source scope"
                >
                  <button
                    aria-pressed={!showFile}
                    onClick={() => setFull(false)}
                  >
                    Excerpt
                  </button>
                  <button
                    aria-pressed={showFile}
                    disabled={!hasCurrentSource}
                    onClick={() => setFull(true)}
                  >
                    Full file
                  </button>
                </div>
              </div>
              <div
                className="manuscript-lines"
                tabIndex={0}
                role="region"
                aria-label={label + " drawing code"}
                ref={viewport}
              >
                {lines.length ? (
                  lines.map((row) => (
                    <div
                      key={row.line}
                      className={
                        "manuscript-line" +
                        (row.line === (hasCurrentSource ? block.startLine : 1)
                          ? " signature"
                          : "")
                      }
                      data-signature={
                        row.line === (hasCurrentSource ? block.startLine : 1) ||
                        undefined
                      }
                      data-pass={
                        !useStudioInk && showFile && row.line >= block.startLine && row.line <= end
                          ? true : undefined
                      }
                    >
                      <span aria-hidden="true" className="manuscript-number">
                        {row.line}
                      </span>
                      <CodeLine code={row.code} needle={needle} tokens={row.tokens} />
                    </div>
                  ))
                ) : (
                  <p>
                    {source
                      ? "No lines match “" + search.trim() + "”."
                      : archived?.block === block
                        ? "This saved excerpt could not be formatted."
                        : "Preparing the saved excerpt…"}
                  </p>
                )}
              </div>
              <div className="manuscript-foot">
                <span>
                  {needle
                    ? lines.length +
                      (lines.length === 1
                        ? " matching line"
                        : " matching lines")
                    : showFile
                      ? "Formatted listing"
                      : hasCurrentSource
                        ? "Listing lines " + block.startLine + "–" + end
                        : "Archived excerpt"}
                </span>
                <button
                  aria-live="polite"
                  disabled={!source}
                  title={
                    showFile
                      ? "Copy drawing code from this file"
                      : "Copy this drawing pass"
                  }
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(source!);
                      setCopyStatus("Copied");
                    } catch {
                      setPinned(selected);
                      setFollow(false);
                      if (manualCopy) {
                        copyField.current?.focus();
                        copyField.current?.select();
                      } else setManualCopy(true);
                    }
                  }}
                >
                  <Icon name="copy" size={14} />
                  {copyStatus || "Copy code"}
                </button>
              </div>
              {manualCopy && (
                <label className="manuscript-copy">
                  Use your device’s Copy command to copy the selected code.
                  <textarea ref={copyField} aria-label="Code to copy" value={source} readOnly rows={3} spellCheck={false} />
                </label>
              )}
            </div>
            <div className="manuscript-actions">
              <details className="manuscript-values">
                <summary>Scene values</summary>
                <dl>
                  {Object.entries(valuesAt(t)).map(([key, value]) => (
                    <div key={key}>
                      <dt>
                        {controls.find((c) => c.key === key)?.label ?? key}
                      </dt>
                      <dd>{Number(value.toFixed(3))}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {canUse ? (
                <button className="primary" onClick={() => onUse(selected)}>
                  Use this excerpt
                </button>
              ) : <span className="archived-source-note">Archived source · read and copy</span>}
            </div>
          </>
        ) : (
          <p>The saved source revision is unavailable.</p>
        )}
      </div>
    </Dialog>
  );
}
