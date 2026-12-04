import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import "./imageFraming.css";

interface FramingProps {
  image: HTMLImageElement;
  values: Record<string, number>;
  onChange: (delta: Record<string, number>) => void;
}

export function ImageFraming({ image, values, onChange }: FramingProps) {
  const picture = useRef<HTMLImageElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  const pointer = useRef<number | null>(null);
  const [drag, setDrag] = useState<{x: number; y: number} | null>(null);
  const x = values.focusX ?? 50;
  const y = values.focusY ?? 50;
  const pointSelected = values.focusPlaced === 1;
  const hasAnchor = pointSelected || x !== 50 || y !== 50;
  const percent = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
  function place(nextX: number, nextY: number) {
    const focusX = percent(nextX), focusY = percent(nextY);
    if (!pointSelected || focusX !== x || focusY !== y)
      onChange({focusPlaced: 1, focusX, focusY});
  }
  function position(event: PointerEvent<HTMLButtonElement>) {
    const box = picture.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return null;
    return {x: percent(100 * (event.clientX - box.left) / box.width), y: percent(100 * (event.clientY - box.top) / box.height)};
  }
  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary || pointer.current !== null) return;
    const point = position(event);
    if (!point) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag(point);
  }
  function finishDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId !== pointer.current) return;
    if (event.type === "pointerup") {
      const point = position(event);
      if (point) place(point.x, point.y);
    }
    pointer.current = null;
    setDrag(null);
  }
  function nudge(event: KeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 10 : 1;
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    const delta = offsets[event.key];
    if (!delta && event.key !== "Home") return;
    event.preventDefault();
    if (delta) place(x + delta[0], y + delta[1]);
    else place(50, 50);
  }
  return (
    <details className="image-camera">
      <summary>Camera framing</summary>
      <p id="focal-instructions">
        Choose a point to anchor the zoom and guide the first strokes in Artist’s sequence.
        Drag to place it, or use the arrow keys. Hold Shift for larger steps.
      </p>
      <div className="focal-mat">
        <button className="focal-picture" ref={picker} type="button" aria-label="Place image focal point"
          aria-describedby="focal-instructions focal-position" onKeyDown={nudge}
          onClick={event => { if (event.detail === 0 && !pointSelected) place(x, y); }}
          onPointerDown={startDrag} onPointerMove={event => {
            if (event.pointerId === pointer.current) setDrag(position(event));
          }} onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}
          style={{ "--focus-x": (drag?.x ?? x) + "%", "--focus-y": (drag?.y ?? y) + "%" } as CSSProperties}>
          <span className="focal-reference">
            <img ref={picture} src={image.src} alt="" draggable={false} />
            {(drag || hasAnchor) && <span className="focal-reticle" aria-hidden="true" />}
          </span>
        </button>
      </div>
      <div className="camera-options">
        <label><input type="checkbox" checked={values.cameraFixed === 1}
          onChange={event => onChange({ cameraFixed: event.target.checked ? 1 : 0 })} /> Fixed camera</label>
        <output id="focal-position" aria-live="polite">{hasAnchor
          ? (pointSelected ? "" : "Zoom anchor · ") + x + "% across · " + y + "% down"
          : "Automatic focus"}</output>
        {hasAnchor && <button type="button" className="camera-reset"
          onClick={() => {
            picker.current?.focus();
            onChange({focusPlaced: 0, focusX: 50, focusY: 50});
          }}>Use automatic focus</button>}
      </div>
    </details>
  );
}
