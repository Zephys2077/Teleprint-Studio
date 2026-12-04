import { clamp } from "../grid";

/** Place a knee or elbow between two joints while retaining both bone lengths. */
export function bendJoint(
  rootX: number,
  rootY: number,
  endX: number,
  endY: number,
  upper: number,
  lower: number,
  direction: -1 | 1,
) {
  const dx = endX - rootX,
    dy = endY - rootY;
  const span = clamp(
    Math.hypot(dx, dy),
    Math.max(0.001, Math.abs(upper - lower)),
    upper + lower,
  );
  const cosine =
    (span * span + upper * upper - lower * lower) / (2 * span * upper);
  const angle =
    Math.atan2(dy, dx) + direction * Math.acos(clamp(cosine, -1, 1));
  const x = rootX + upper * Math.cos(angle),
    y = rootY + upper * Math.sin(angle);
  return { x, y, angle, nextAngle: Math.atan2(endY - y, endX - x) };
}
