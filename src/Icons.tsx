import type { CSSProperties } from "react";

const paths = {
  export: "M12 3v11m-4-4 4 4 4-4M4 15v5h16v-5",
  save: "m4 12 5 5L20 6",
  unsaved: "m12 3 10 17H2zM12 9v5m0 2v1",
  undo: "M8 5 3 10l5 5M4 10h9a6 6 0 0 1 6 6v2",
  redo: "m16 5 5 5-5 5m4-5h-9a6 6 0 0 0-6 6v2",
  edit: "m5 15 10-10 4 4L9 19l-5 1zM13 7l4 4",
  audio: "M4 10v4m4-8v12m4-16v20m4-17v14m4-10v6",
  code: "m8 7-5 5 5 5m8-10 5 5-5 5m-3-14-2 18",
  grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  expand: "M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5",
  chevron: "m6 9 6 6 6-6",
  arrow: "m9 5 7 7-7 7",
  close: "m6 6 12 12M6 18 18 6",
  add: "M12 5v14M5 12h14",
  play: "m7 4 14 8-14 8z",
  pause: "M7 4h3v16H7zm7 0h3v16h-3z",
  rewind: "M5 5v14m13-14L7 12l11 7z",
  volume: "M3 9h4l5-4v14l-5-4H3zm13-1c2 2 2 6 0 8m3-11c4 4 4 10 0 14",
  mute: "M3 9h4l5-4v14l-5-4H3zm14 0 5 6m0-6-5 6",
  reset: "M4 7v5h5m-4-1a8 8 0 1 1 2 7",
  folder: "M3 6h6l2 2h10v12H3z",
  image: "M3 4h18v16H3zm2 14 5-6 4 3 3-4 4 6",
  sliders: "M4 6h8m4 0h4m-8-3v6M4 16h3m4 0h9m-13-3v6",
  globe:
    "M4 12h16m-8-9a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm0 0c-4 5-4 13 0 18 4-5 4-13 0-18",
  copy: "M8 8h12v13H8zM4 16H3V3h13v1",
  letter: "M3 5h18v14H3zM3 6l9 7 9-7",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  lock: "M6 10h12v11H6zm3 0V6a3 3 0 1 1 6 0v4",
  unlock: "M6 10h12v11H6zm3 0V6a3 3 0 0 1 6 0",
  shuffle:
    "M3 6h3c5 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-4m3-5c1-2 2-3 4-3h4m-4-4 4 4-4 4",
  list: "M4 6h16M4 12h16M4 18h16",
  screen: "M3 4h18v13H3zm9 13v3m-5 1h10",
  film: "M3 4h18v16H3zm4 0v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4",
  loop: "M4 11V9c0-2 2-4 5-4h9m-3-3 3 3-3 3m5 5v2c0 2-2 4-5 4H6m3-3-3 3 3 3",
  clock: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zm0 4v6l4 2",
  search: "M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14zm5 12 6 6",
} as const;
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 18,
  style,
}: {
  name: IconName;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill={name === "play" || name === "pause" ? "currentColor" : "none"}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name]} />
    </svg>
  );
}
