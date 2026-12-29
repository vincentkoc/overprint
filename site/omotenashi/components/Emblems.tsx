import { For, Match, Switch } from "solid-js";
import type { EmblemKind } from "../data/contacts";

// Eight miniature printer's marks. All colours follow the active theme.
export function Emblem(p: { kind: EmblemKind }) {
  const sun = "var(--op-orange)";
  const ink = "var(--op-ink)";
  const paper = "var(--op-panel)";
  return (
    <svg
      class="om-emblem"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      stroke={ink}
      stroke-width="1.25"
      stroke-linejoin="round"
    >
      <Switch>
        <Match when={p.kind === "grid"}>
          <circle cx="52" cy="24" r="15" fill={sun} stroke="none" />
          <path d="M12 8V72M68 8V72M5 55H75M17 61H63M26 67H54" />
          <path d="M6 55 32 24 56 55Z" fill={ink} />
          <path
            d="M32 24 21 37 29 34 33 39 35 34 43 38Z"
            fill={paper}
            stroke="none"
          />
          <path d="M36 55 54 38 75 55Z" fill={paper} />
          <path d="M46 55 54 47 64 55" />
        </Match>
        <Match when={p.kind === "arch"}>
          <For each={[0, 5, 10, 15]}>
            {(i) => (
              <path
                d={`M${10 + i} 70V38a${30 - i} ${30 - i} 0 0 1 ${60 - i * 2} 0v32`}
              />
            )}
          </For>
          <circle cx="40" cy="44" r="9" fill={sun} stroke="none" />
          <path d="M5 70H75M25 59H55M25 64H55" />
        </Match>
        <Match when={p.kind === "compass"}>
          <circle cx="40" cy="40" r="29" />
          <For each={[0, 45, 90, 135]}>
            {(a) => (
              <path transform={`rotate(${a} 40 40)`} d="M40 4V16M40 64V76" />
            )}
          </For>
          <path d="M60 14 47 47 20 66 33 33Z" fill={paper} />
          <path d="M60 14 47 47 33 33Z" fill={sun} />
          <circle cx="40" cy="40" r="3" fill={ink} />
        </Match>
        <Match when={p.kind === "wave"}>
          <circle cx="46" cy="27" r="18" stroke="none" fill={sun} />
          <For each={[0, 6, 12, 18, 24]}>
            {(y) => (
              <path
                d="M5 39Q22 21 40 39T75 39"
                transform={`translate(0 ${y})`}
              />
            )}
          </For>
        </Match>
        <Match when={p.kind === "fold"}>
          <circle cx="52" cy="24" r="16" fill={sun} stroke="none" />
          <path d="M5 30 16 21 34 42 72 31 43 56 28 50 16 28Z" fill={paper} />
          <path d="M16 21 28 50 34 42Z" fill={ink} />
          <path d="M28 50 24 9 43 56Z" fill={paper} />
          <path d="M24 9 35 47 43 56 33 71 35 47M43 56 72 31" />
          <path d="M43 56 72 31 51 55Z" fill={ink} />
        </Match>
        <Match when={p.kind === "seal"}>
          <circle cx="40" cy="40" r="34" />
          <For each={[0, 60, 120, 180, 240, 300]}>
            {(a) => (
              <path
                transform={`rotate(${a} 40 40)`}
                d="M40 40Q22 24 40 10Q58 24 40 40Z"
              />
            )}
          </For>
          <circle cx="40" cy="40" r="7" fill={sun} stroke={paper} />
        </Match>
        <Match when={p.kind === "orbit"}>
          <circle cx="40" cy="40" r="21" fill={ink} />
          <circle cx="49" cy="32" r="15" fill={sun} stroke={paper} />
          <ellipse
            cx="40"
            cy="40"
            rx="38"
            ry="12"
            transform="rotate(-32 40 40)"
          />
          <path d="M21 50Q24 63 60 40" stroke={paper} />
          <circle cx="12" cy="47" r="3.5" fill={ink} />
        </Match>
        <Match when={p.kind === "lattice"}>
          <path d="M40 4 76 40 40 76 4 40Z" />
          <circle cx="40" cy="40" r="15" fill={sun} stroke="none" />
          <For each={[0, 90, 180, 270]}>
            {(a) => (
              <path
                transform={`rotate(${a} 40 40)`}
                d="M16 28H52V64M22 22H58V58M28 16H64V52"
              />
            )}
          </For>
        </Match>
      </Switch>
    </svg>
  );
}
