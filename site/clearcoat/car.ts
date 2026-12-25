// The car is drawn from above in its own units, nose to the left. Panels are
// polygons so the paint model, the canvas and the outlines share one shape.
export const WIDTH = 1000;
export const HEIGHT = 440;
export type Point = [x: number, y: number];

function flatten(d: string): Point[] {
  const points: Point[] = [];
  for (const [, op, body] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = body
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (op !== "C") {
      points.push([n[0], n[1]]);
      continue;
    }
    const [x, y] = points[points.length - 1];
    for (let i = 1; i <= 14; i++) {
      const t = i / 14,
        u = 1 - t;
      const mix = (a: number, b: number, c: number, e: number) =>
        u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * e;
      points.push([mix(x, n[0], n[2], n[4]), mix(y, n[1], n[3], n[5])]);
    }
  }
  return points;
}
const mirror = (points: Point[]) =>
  points.map(([x, y]): Point => [x, HEIGHT - y]);
/** Closes a half drawn from the centre line with its reflection. */
const centred = (d: string) => {
  const half = flatten(d);
  return [...half, ...mirror(half).reverse()];
};
export const toPath = (points: Point[]) =>
  "M" +
  points.map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L") +
  "Z";

const fender = flatten(
  "M96 66C140 44 190 40 240 42C290 44 330 47 372 48.5L356 80C290 80 215 84 152 98",
);
const door = flatten(
  "M372 48.5C408 49.6 444 50 480 50C540 50 591 46.4 640 43L636 77L356 80",
);
const quarter = flatten(
  "M640 43C674 40.6 706 38.5 740 38C820 36 890 44 926 74L900 100C860 86 800 82 748 84L636 77",
);
// Facing left, the car's right side is at the top of the drawing.
export const panels = [
  {
    id: "nose",
    label: "Nose",
    shape: centred("M40 220C40 150 52 92 96 66L152 98C128 120 120 165 122 220"),
    pin: [80, 220],
  },
  {
    id: "hood",
    label: "Hood",
    shape: centred(
      "M122 220C120 165 128 120 152 98C215 84 290 80 356 80C340 125 334 175 334 220",
    ),
    pin: [232, 220],
  },
  { id: "fender-r", label: "Right fender", shape: fender, pin: [240, 62] },
  {
    id: "fender-l",
    label: "Left fender",
    shape: mirror(fender),
    pin: [240, 378],
  },
  { id: "door-r", label: "Right door", shape: door, pin: [500, 64] },
  { id: "door-l", label: "Left door", shape: mirror(door), pin: [500, 376] },
  {
    id: "roof",
    label: "Roof",
    shape: centred(
      "M430 220C430 180 434 145 446 106C510 98 590 98 648 106C656 145 660 180 660 220",
    ),
    pin: [545, 220],
  },
  { id: "quarter-r", label: "Right quarter", shape: quarter, pin: [780, 62] },
  {
    id: "quarter-l",
    label: "Left quarter",
    shape: mirror(quarter),
    pin: [780, 378],
  },
  {
    id: "trunk",
    label: "Trunk",
    shape: centred(
      "M770 220C770 175 764 130 748 84C800 82 860 86 900 100C922 140 928 180 928 220",
    ),
    pin: [848, 220],
  },
] satisfies { id: string; label: string; shape: Point[]; pin: Point }[];
export const paths = panels.map((p) => toPath(p.shape));

const side = flatten(
  "M356 80L446 106C510 98 590 98 648 106L748 84C660 75 440 73 356 80",
);
export const outline = toPath(
  centred(
    "M40 220C40 150 52 92 96 66C140 44 190 40 240 42C320 46 400 50 480 50C580 50 660 40 740 38C820 36 890 44 926 74C954 100 960 160 960 220",
  ),
);
export const tail = toPath(
  centred("M928 220C928 180 922 140 900 100L926 74C954 100 960 160 960 220"),
);
export const glass = [
  centred("M334 220C334 175 340 125 356 80L446 106C434 145 430 180 430 220"),
  centred("M660 220C660 180 656 145 648 106L748 84C764 130 770 175 770 220"),
  side,
  mirror(side),
].map(toPath);

export function inside(shape: Point[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i],
      [bx, by] = shape[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      hit = !hit;
  }
  return hit;
}
/** Distance to the nearest panel edge, where a machine cuts quickest. */
export function edge(shape: Point[], x: number, y: number) {
  let best = Infinity;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[j],
      dx = shape[i][0] - ax,
      dy = shape[i][1] - ay;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
    );
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}
