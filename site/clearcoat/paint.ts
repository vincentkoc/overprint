import { edge, HEIGHT, inside, panels, WIDTH } from "./car";

// Every depth is in micrometres (µm). The figures are plausible, not measured.
export const CELL = 5;
export const COLUMNS = WIDTH / CELL;
export const ROWS = HEIGHT / CELL;
export const FLOOR = 30;
export const TARGET = 90;
export const SOUNDINGS = 3;

export const pads = {
  cut: { label: "Cut", note: "Wool and compound", removes: 4, haze: 1 },
  polish: { label: "Polish", note: "Firm foam", removes: 1.5, haze: 0.35 },
  finish: { label: "Finish", note: "Soft foam", removes: 0.4, haze: 0.04 },
} as const;
export type Pad = keyof typeof pads;

export type Layer = { label: string; depth: number; ink: string };
const factory: Layer[] = [
  { label: "Colour", depth: 16, ink: "body" },
  { label: "Primer", depth: 32, ink: "primer" },
  { label: "E-coat", depth: 20, ink: "ecoat" },
];
// A respray sits on the paint that was already there.
const respray: Layer[] = [
  { label: "New colour", depth: 18, ink: "body" },
  { label: "Filler", depth: 60, ink: "filler" },
  { label: "Old clear", depth: 38, ink: "clear" },
  ...factory.map((l) => ({ ...l, label: "Old " + l.label.toLowerCase() })),
];
const sum = (layers: Layer[]) => layers.reduce((n, l) => n + l.depth, 0);
export const FACTORY_BASE = sum(factory);

export const jobs = [
  {
    id: "coupe",
    label: "Blue coupé · Automatic car washes",
    ink: "blue",
    seed: 7,
    resprayed: ["trunk"],
  },
  {
    id: "find",
    label: "Orange coupé · Bought at auction",
    ink: "orange",
    seed: 23,
    resprayed: ["hood", "fender-l"],
  },
  {
    id: "rental",
    label: "Green coupé · Former rental",
    ink: "green",
    seed: 41,
    resprayed: ["door-r", "quarter-r"],
  },
];
export type Job = (typeof jobs)[number];

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Which panel each cell belongs to never changes between jobs.
const owner = new Int8Array(COLUMNS * ROWS).fill(-1);
const rim = new Float32Array(owner.length);
const members: number[][] = panels.map(() => []);
panels.forEach(({ shape }, p) => {
  for (let i = 0; i < owner.length; i++) {
    const x = ((i % COLUMNS) + 0.5) * CELL,
      y = (Math.floor(i / COLUMNS) + 0.5) * CELL;
    if (owner[i] >= 0 || !inside(shape, x, y)) continue;
    owner[i] = p;
    rim[i] = Math.max(0, 1 - edge(shape, x, y) / 10);
    members[p].push(i);
  }
});
export const centre = (cell: number) =>
  [
    ((cell % COLUMNS) + 0.5) * CELL,
    (Math.floor(cell / COLUMNS) + 0.5) * CELL,
  ] as const;
export function cellAt(x: number, y: number) {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return -1;
  return Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL);
}
export function panelAt(x: number, y: number) {
  const cell = cellAt(x, y);
  return cell < 0 ? -1 : owner[cell];
}
/** Cells in the order a machine covers them: overlapping rows, back and forth. */
export function route(panel: number) {
  const row = (cell: number) => Math.floor(Math.floor(cell / COLUMNS) / 6);
  return [...members[panel]].sort((a, b) => {
    const ra = row(a);
    if (ra !== row(b)) return ra - row(b);
    const order = (a % COLUMNS) - (b % COLUMNS);
    return ra % 2 ? -order : order;
  });
}

export type Scratch = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  length: number;
  bend: number;
  depth: number;
  cell: number;
};
export type PanelReport = {
  gloss: number;
  before: number;
  clear: number;
  removed: number;
  burned: number;
};

export function createPaint(job: Job) {
  const next = random(job.seed);
  const size = owner.length;
  const clear = new Float32Array(size),
    removed = new Float32Array(size),
    swirl = new Float32Array(size),
    haze = new Float32Array(size);
  const resprayed = panels.map((p) => job.resprayed.includes(p.id));
  const base = resprayed.map((r) => (r ? respray : factory));
  const scratches: Scratch[] = [];
  panels.forEach((_, p) => {
    const wear = resprayed[p] ? 1.5 : 3.1 + next() * 0.7;
    const film = resprayed[p] ? 34 : 44 + next() * 4;
    const phase = next() * 9;
    for (const cell of members[p]) {
      const [x, y] = centre(cell);
      const drift = Math.sin(x / 47 + phase) * Math.cos(y / 39 - phase);
      clear[cell] = film + drift * 1.5 - rim[cell] * 5;
      swirl[cell] = wear * (1 + drift * 0.22);
      if (next() > 0.55) continue;
      const angle = next() * Math.PI;
      const deep = next() < 0.006;
      scratches.push({
        x: x + (next() - 0.5) * CELL,
        y: y + (next() - 0.5) * CELL,
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        length: deep ? 26 + next() * 22 : 9 + next() * 17,
        bend: (next() - 0.5) * 5,
        // A few scratches run deeper than anyone should chase.
        depth: deep ? 8 + next() * 4 : swirl[cell] * (0.55 + next() * 0.45),
        cell,
      });
    }
  });

  const gloss = (cell: number) =>
    clear[cell] <= removed[cell]
      ? 12
      : 97 -
        34 * Math.pow(Math.max(0, swirl[cell] - removed[cell]) / 4, 0.7) -
        14 * haze[cell];
  function inspect(p: number) {
    let shine = 0,
      left = 0,
      taken = 0,
      burned = 0;
    for (const cell of members[p]) {
      shine += gloss(cell);
      left += Math.max(0, clear[cell] - removed[cell]);
      taken += removed[cell];
      if (removed[cell] >= clear[cell]) burned++;
    }
    const n = members[p].length;
    return { gloss: shine / n, clear: left / n, removed: taken / n, burned };
  }
  /** The middle of a panel's burned cells, if it has any. */
  function scorch(p: number) {
    const lost = members[p].filter((cell) => removed[cell] >= clear[cell]);
    if (!lost.length) return;
    const spot = [0, 0];
    for (const cell of lost)
      centre(cell).forEach((n, i) => (spot[i] += n / lost.length));
    return {
      x: spot[0],
      y: spot[1],
      radius: Math.max(
        16,
        Math.sqrt((lost.length * CELL * CELL) / Math.PI) + 8,
      ),
    };
  }
  const start = panels.map((_, p) => inspect(p).gloss);

  /** Works one cell. A dose of 1 is one steady pass. */
  function work(cell: number, pad: Pad, dose: number) {
    if (owner[cell] < 0) return false;
    const { removes, haze: finish } = pads[pad];
    removed[cell] = Math.min(
      clear[cell],
      removed[cell] + removes * dose * (1 + rim[cell] * 0.25),
    );
    haze[cell] += (finish - haze[cell]) * Math.min(1, dose * 0.9);
    return true;
  }
  return {
    scratches,
    resprayed,
    gloss,
    work,
    burned: (cell: number) => owner[cell] >= 0 && removed[cell] >= clear[cell],
    scorch,
    owner: (cell: number) => owner[cell],
    removedAt: (cell: number) => removed[cell],
    swirlAt: (cell: number) => swirl[cell],
    clearAt: (cell: number) => Math.max(0, clear[cell] - removed[cell]),
    /** Presses a round pad at a point. Pressure falls off towards its rim. */
    press(x: number, y: number, radius: number, pad: Pad, dose: number) {
      let touched = false;
      const reach = Math.ceil(radius / CELL);
      for (let r = -reach; r <= reach; r++)
        for (let c = -reach; c <= reach; c++) {
          const px = x + c * CELL,
            py = y + r * CELL;
          const cell = cellAt(px, py);
          if (cell < 0) continue;
          const [cx, cy] = centre(cell);
          const far = Math.hypot(cx - x, cy - y) / radius;
          if (far < 1 && work(cell, pad, dose * (1 - far * far)))
            touched = true;
        }
      return touched;
    },
    /** What a magnetic gauge sees: everything above the steel, as one number. */
    total: (p: number) => sum(base[p]) + inspect(p).clear,
    layers: (p: number): Layer[] => [
      { label: "Clear", depth: inspect(p).clear, ink: "clear" },
      ...base[p],
    ],
    report: (): PanelReport[] =>
      panels.map((_, p) => ({ ...inspect(p), before: start[p] })),
  };
}
export type Paint = ReturnType<typeof createPaint>;

const area = members.reduce((n, m) => n + m.length, 0);
export const overall = (rows: PanelReport[], key: "gloss" | "before") =>
  rows.reduce((n, r, p) => n + r[key] * members[p].length, 0) / area;

export function verdict(rows: PanelReport[]) {
  const names = (test: (r: PanelReport) => boolean) =>
    panels.filter((_, p) => test(rows[p])).map((p) => p.label.toLowerCase());
  const burned = names((r) => r.burned > 0);
  const thin = names((r) => r.clear < FLOOR);
  const shine = overall(rows, "gloss");
  if (burned.length)
    return {
      stamp: "Respray",
      passed: false,
      detail: `You went through the clear on the ${burned.join(", ")}. That needs new paint.`,
    };
  if (thin.length)
    return {
      stamp: "Too thin",
      passed: false,
      detail: `Under ${FLOOR} µm of clear left on the ${thin.join(", ")}. It shines today and fails in the sun.`,
    };
  if (shine >= TARGET)
    return {
      stamp: "Show finish",
      passed: true,
      detail: `Every panel keeps at least ${FLOOR} µm of clear. Hand over the keys.`,
    };
  return {
    stamp: "Not yet",
    passed: false,
    detail: `No harm done. Reach ${TARGET} gloss units to pass.`,
  };
}
