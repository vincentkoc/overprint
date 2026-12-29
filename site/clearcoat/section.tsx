import { createMemo, For, Show } from "solid-js";
import { panels } from "./car";
import { FACTORY_BASE, FLOOR, type Layer, type Paint } from "./paint";

const ZOOM = 11;
const fills: Record<string, string> = {
  body: "var(--spot)",
  clear: "var(--op-highlight)",
  primer: "var(--op-edge)",
  filler: "var(--op-lilac)",
  ecoat: "var(--op-ink)",
};

/** The paint in cross-section: every layer, and a close view of the surface. */
export function Section(p: {
  paint: Paint;
  panel: number;
  sounded: boolean;
  version: number;
}) {
  const total = createMemo(() => (p.version, p.paint.total(p.panel)));
  const stack = createMemo(() => {
    p.version;
    const layers: Layer[] = p.sounded
      ? p.paint.layers(p.panel)
      : [
          { label: "Clear?", depth: total() - FACTORY_BASE, ink: "clear" },
          { label: "Colour?", depth: 16, ink: "body" },
          { label: "Primer?", depth: 32, ink: "primer" },
          { label: "E-coat?", depth: 20, ink: "ecoat" },
        ];
    let y = 232 - total();
    return layers.map((layer) => {
      const top = y;
      y += layer.depth;
      return { ...layer, top };
    });
  });
  // Follow the same few scratches so a reader can watch them get shallower.
  const sample = createMemo(() => {
    const own = p.paint.scratches.filter(
      (s) => p.paint.owner(s.cell) === p.panel,
    );
    const deep = own.find((s) => s.depth > 7);
    const picked = Array.from(
      { length: 9 },
      (_, i) => own[Math.floor(((i + 0.5) * own.length) / 9)],
    ).filter(Boolean);
    if (deep) picked[6] = deep;
    return picked;
  });
  const surface = createMemo(() => {
    p.version;
    return sample().map((s) => ({
      cut: p.paint.removedAt(s.cell),
      depth: s.depth,
    }));
  });
  const taken = () =>
    surface().reduce((n, s) => n + s.cut, 0) / (surface().length || 1);
  const profile = createMemo(() => {
    const step = 336 / (surface().length || 1);
    let d = "M0 " + (34 + (surface()[0]?.cut ?? 0) * ZOOM);
    surface().forEach(({ cut, depth }, i) => {
      const x = (i + 0.5) * step,
        y = 34 + cut * ZOOM;
      d += `L${x - 7} ${y}`;
      if (depth > cut) d += `L${x} ${34 + depth * ZOOM}`;
      d += `L${x + 7} ${y}`;
    });
    return (
      d + `L336 ${34 + (surface().at(-1)?.cut ?? 0) * ZOOM}L336 208L0 208Z`
    );
  });
  const remaining = () => surface().filter((s) => s.depth > s.cut).length;
  return (
    <figure class="cc-section">
      <figcaption>
        <strong>{panels[p.panel].label} in section</strong>
        <span class="op-meta">{p.sounded ? "Measured" : "Assumed layers"}</span>
      </figcaption>
      <div class="cc-cuts">
        <svg
          viewBox={total() > 150 ? "0 0 190 250" : "0 100 190 150"}
          role="img"
          aria-label={
            `${Math.round(total())} µm of paint in total. ` +
            (p.sounded
              ? stack()
                  .map((l) => `${l.label} ${l.depth.toFixed(0)} µm`)
                  .join(", ")
              : "Layers not measured yet.")
          }
        >
          <For each={stack()}>
            {(l) => (
              <>
                <rect
                  x="0"
                  y={l.top}
                  width="84"
                  height={Math.max(0, l.depth)}
                  fill={fills[l.ink]}
                  stroke="var(--op-ink)"
                  stroke-dasharray={p.sounded ? undefined : "4 3"}
                />
                <text x="94" y={l.top + l.depth / 2 + 4}>
                  {l.label}
                </text>
                <text x="190" y={l.top + l.depth / 2 + 4} text-anchor="end">
                  {p.sounded ? l.depth.toFixed(0) : ""}
                </text>
              </>
            )}
          </For>
          <Show when={total() > 150 && !p.sounded}>
            <path d="M0 120H190" class="cc-original" />
            <text x="190" y="114" text-anchor="end">
              Factory
            </text>
          </Show>
          <path d="M0 232H84V250H0Z" class="cc-steel" />
          <text x="94" y="246">
            Steel
          </text>
        </svg>
        <div class="cc-close">
          <svg
            viewBox="0 0 336 208"
            role="img"
            aria-label={`Surface close up. ${taken().toFixed(1)} µm removed. ${remaining()} of ${surface().length} sampled scratches remain.`}
          >
            <path d={profile()} class="cc-surface" />
            <path d="M0 34H336" class="cc-original" />
            <text x="336" y="24" text-anchor="end">
              Original surface
            </text>
            <text x="8" y="196">
              Surface × {ZOOM}
            </text>
          </svg>
          <dl>
            <div>
              <dt>Taken off</dt>
              <dd>{taken().toFixed(1)} µm</dd>
            </div>
            <div>
              <dt>Clear left</dt>
              <dd
                data-low={
                  p.sounded && stack()[0].depth < FLOOR ? "" : undefined
                }
              >
                <Show when={p.sounded} fallback="Unknown">
                  {stack()[0].depth.toFixed(1)} µm
                </Show>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </figure>
  );
}
