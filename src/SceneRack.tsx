import { useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Icon } from "./Icons";
import { coverFrameStyle, SceneCartridge } from "./WorkspaceParts";
import type { ArtworkFrame } from "./art/artworkFrame";

interface SceneRackProps {
  scenes: ReadonlyArray<{ id: string }>;
  active: string;
  onSelect: (id: string) => void;
  onImport: () => void;
  importing: boolean;
  artworkFrame: ArtworkFrame;
}

function revealCard(track: HTMLDivElement, card: HTMLButtonElement) {
  const frame = track.getBoundingClientRect();
  const rect = card.getBoundingClientRect();
  if (rect.left < frame.left + 5)
    track.scrollLeft += rect.left - frame.left - 5;
  else if (rect.right > frame.right - 5)
    track.scrollLeft += rect.right - frame.right + 5;
}

export function SceneRack({
  scenes,
  active,
  onSelect,
  onImport,
  importing,
  artworkFrame,
}: SceneRackProps) {
  const track = useRef<HTMLDivElement>(null);
  const [limits, setLimits] = useState({ start: true, end: false });
  const [focused, setFocused] = useState<string | null>(null);
  const entry =
    focused ??
    (scenes.some(({ id }) => id === active) ? active : scenes[0]?.id);

  useLayoutEffect(() => {
    const node = track.current!;
    const measure = () => {
      const start = node.scrollLeft < 2;
      const end = node.scrollLeft + node.clientWidth >= node.scrollWidth - 2;
      setLimits((old) =>
        old.start === start && old.end === end ? old : { start, end },
      );
    };
    measure();
    const size = new ResizeObserver(measure);
    size.observe(node);
    node.addEventListener("scroll", measure, { passive: true });
    return () => {
      size.disconnect();
      node.removeEventListener("scroll", measure);
    };
  }, []);

  useLayoutEffect(() => {
    const node = track.current;
    const card = node?.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    if (node && card) revealCard(node, card);
  }, [active]);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const node = event.currentTarget;
    const cards = Array.from(
      node.querySelectorAll<HTMLButtonElement>(".scene-cartridge"),
    );
    const from = cards.indexOf(event.target as HTMLButtonElement);
    if (from < 0) return;
    let next = from;
    switch (event.key) {
      case "ArrowLeft":
        next = Math.max(from - 1, 0);
        break;
      case "ArrowRight":
        next = Math.min(from + 1, cards.length - 1);
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = cards.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    cards[next].focus({ preventScroll: true });
    revealCard(node, cards[next]);
  }

  function page(direction: number) {
    const node = track.current;
    if (!node) return;
    const first = node.firstElementChild;
    if (!first) return;
    const step =
      first.getBoundingClientRect().width +
      parseFloat(getComputedStyle(node).columnGap);
    node.scrollBy({
      left: direction * step * Math.max(1, Math.floor(node.clientWidth / step)),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  return (
    <section
      id="scene-rack"
      className="scene-rack"
      aria-labelledby="rack-title"
    >
      <div className="rack-head">
        <h2 id="rack-title">
          Scene cartridges <small>{scenes.length}</small>
        </h2>
        <div className="rack-tools">
          <button
            className="import-cartridge"
            aria-busy={importing}
            disabled={importing}
            onClick={onImport}
          >
            <Icon name="image" size={16} />{" "}
            {importing
              ? "Fitting image…"
              : active === "image"
                ? "Replace image"
                : "Open custom image"}
          </button>
          <div
            className="rack-paging"
            role="group"
            aria-label="Browse scene cartridges"
          >
            <button
              aria-label="Previous cartridges"
              disabled={limits.start}
              onClick={() => page(-1)}
            >
              <Icon
                name="arrow"
                size={16}
                style={{ transform: "rotate(180deg)" }}
              />
            </button>
            <button
              aria-label="Next cartridges"
              disabled={limits.end}
              onClick={() => page(1)}
            >
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
      </div>
      <div
        className="rack-track"
        ref={track}
        style={coverFrameStyle(artworkFrame, "strip")}
        role="toolbar"
        aria-labelledby="rack-title"
        onKeyDown={navigate}
        onFocus={(event) => setFocused(event.target.dataset.scene ?? null)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(null);
        }}
      >
        {scenes.map(({ id }) => (
          <SceneCartridge
            key={id}
            id={id}
            selected={id === active}
            artworkFrame={artworkFrame}
            tabIndex={entry === id ? 0 : -1}
            onSelect={onSelect}
          />
        ))}
      </div>
    </section>
  );
}
