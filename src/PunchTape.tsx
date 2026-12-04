export function PunchTape({
  text,
  orientation = "vertical",
}: {
  text: string;
  orientation?: "vertical" | "horizontal";
}) {
  const horizontal = orientation === "horizontal";
  const letters = Array.from(text).slice(0, horizontal ? 28 : 9);
  if (!horizontal) {
    const punches: string[] = [];
    const feed: string[] = [];
    for (const [row, letter] of letters.entries()) {
      const ascii = letter.charCodeAt(0);
      const code = ascii >= 32 && ascii < 127 ? ascii : 63;
      for (let track = 0; track < 8; track++) {
        const point = `M${2 * track + 1} ${4 * row + 2}h.01`;
        if (track === 3) feed.push(point);
        else if (code & (1 << (track < 3 ? track : track - 1))) punches.push(point);
      }
    }
    return (
      <span className="punch-tape" aria-hidden="true">
        <svg width="14" height={letters.length * 3.5} viewBox={`0 0 16 ${letters.length * 4 || 1}`}
          fill="none" strokeLinecap="round">
          <path d={punches.join(" ")} stroke="#697364" strokeWidth="1.65" />
          <path d={feed.join(" ")} stroke="#899085" strokeWidth="1.1" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className="project-tape"
      aria-hidden="true"
    >
      {letters.map((letter, index) => {
        const value = letter.charCodeAt(0);
        const code = value >= 32 && value < 127 ? value : 63;
        return (
          <span key={index} className="tape-character">
            {Array.from({ length: 8 }, (_, track) => {
              const feed = track === 3;
              const bit = track < 3 ? track : track - 1;
              const hole = feed
                ? "feed-hole"
                : code & (1 << bit)
                  ? "punched"
                  : undefined;
              return <i key={track} className={hole} />;
            })}
          </span>
        );
      })}
    </span>
  );
}
