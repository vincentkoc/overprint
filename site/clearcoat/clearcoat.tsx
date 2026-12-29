import {
  createMemo,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
} from "solid-js";
import {
  Badge,
  Button,
  Dialog,
  Icon,
  Notice,
  Select,
  Switch,
  Table,
} from "../../src/core";
import { dialogTrigger } from "../dialog-trigger";
import { glass, HEIGHT, outline, panels, paths, WIDTH } from "./car";
import { createHum } from "./hum";
import {
  centre,
  createPaint,
  FLOOR,
  jobs,
  overall,
  pads,
  panelAt,
  route,
  SOUNDINGS,
  TARGET,
  verdict,
  type Job,
  type Pad,
} from "./paint";
import { Section } from "./section";
import { createStage, type Speck, type Stage, type View } from "./stage";

type Tool = "light" | Pad;
const tools: { id: Tool; label: string; note: string }[] = [
  { id: "light", label: "Inspect", note: "Light and gauge" },
  ...(Object.keys(pads) as Pad[]).map((id) => ({ id, ...pads[id] })),
];
const RADIUS = 33;
const still = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.body.dataset.motion === "reduce";

export function Clearcoat() {
  const [job, setJob] = createSignal(jobs[0].id);
  const [attempt, setAttempt] = createSignal(1);
  const session = createMemo(() => ({
    job: jobs.find((j) => j.id === job())!,
    attempt: attempt(),
  }));
  return (
    <div
      class="clearcoat"
      style={{ "--spot": `var(--op-${session().job.ink})` }}
    >
      <div class="cc-title">
        <h1>Clearcoat</h1>
        <p>Lose the scratches. Keep the paint.</p>
        <Select
          label="Car"
          value={job()}
          onChange={setJob}
          options={jobs.map((j) => ({ label: j.label, value: j.id }))}
        />
      </div>
      <Show when={session()} keyed>
        {(s) => (
          <Bay
            job={s.job}
            restart={() => setAttempt((n) => n + 1)}
            next={() =>
              setJob(jobs[(jobs.indexOf(s.job) + 1) % jobs.length].id)
            }
          />
        )}
      </Show>
    </div>
  );
}

function Bay(p: { job: Job; restart: () => void; next: () => void }) {
  const paint = createPaint(p.job);
  const [audioBlocked, setAudioBlocked] = createSignal(false);
  const hum = createHum(setAudioBlocked);
  const [version, setVersion] = createSignal(0);
  const [tool, setTool] = createSignal<Tool>("light");
  const [panel, setPanel] = createSignal(1);
  const [measured, setMeasured] = createSignal<readonly number[]>([1]);
  const [sounded, setSounded] = createSignal<readonly number[]>([]);
  const [running, setRunning] = createSignal(false);
  const [rubbing, setRubbing] = createSignal(false);
  const [won, setWon] = createSignal(false);
  const [hot, setHot] = createSignal(false);
  const [split, setSplit] = createSignal<number>();
  const [sound, setSound] = createSignal(false);
  const [sheet, setSheet] = createSignal(false);
  const [narrow, setNarrow] = createSignal(false);
  const [view, setView] = createSignal<View>({
    x: 0,
    y: 0,
    w: WIDTH,
    h: HEIGHT,
  });
  const rows = createMemo(() => (version(), paint.report()));
  const gloss = () => overall(rows(), "gloss");
  const spent = () => rows().reduce((n, r) => Math.max(n, r.removed), 0);
  const result = createMemo(() => verdict(rows()));
  const name = () => panels[panel()].label;
  const isSounded = (i: number) => sounded().includes(i);

  let canvas!: HTMLCanvasElement;
  let stage: Stage | undefined;
  let frame = 0,
    last = 0,
    ticks = 0;
  let drag: { id: number; kind: Pad | "compare" } | undefined;
  let visited = false,
    changed = false,
    heat = 0,
    angle = 0;
  let sweep = 0;
  let specks: Speck[] = [];
  const light = { x: 215, y: 190 },
    aim = { x: 215, y: 190 },
    pad = { x: 545, y: 220 };
  let run: { cells: number[]; at: number; rate: number; kind: Pad } | undefined;

  function wake() {
    if (frame || !stage) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function choose(i: number) {
    setPanel(i);
    if (!measured().includes(i)) setMeasured([...measured(), i]);
    if (tool() === "light" && !visited)
      [aim.x, aim.y] = [panels[i].pin[0] - 30, panels[i].pin[1] - 20];
    wake();
  }
  function target(): View {
    if (!narrow()) return { x: 0, y: 0, w: WIDTH, h: HEIGHT };
    // Never slide the car out from under a finger mid-stroke.
    if (drag && drag.kind !== "compare") return view();
    const w = split() === undefined ? 440 : WIDTH,
      h = (w * canvas.clientHeight) / (canvas.clientWidth || 1);
    if (split() !== undefined) return { x: 0, y: (HEIGHT - h) / 2, w, h };
    const [x, y] = panels[panel()].pin;
    return {
      x: Math.max(20, Math.min(WIDTH - 20 - w, x - w / 2)),
      y: Math.max(10, Math.min(HEIGHT - 10 - h, y - h / 2)),
      w,
      h,
    };
  }

  // Celebrate once, when the car first meets the brief at rest.
  function judge() {
    if (won() || !verdict(paint.report()).passed) return;
    setWon(true);
    if (still()) return;
    setTool("light");
    sweep = 1;
  }
  function fling(kind: Pad, dt: number) {
    for (let n = dt * 46 + Math.random(); n >= 1; n--) {
      const a = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 130;
      specks.push({
        x: pad.x + Math.cos(a) * RADIUS,
        y: pad.y + Math.sin(a) * RADIUS,
        // Thrown along the spin, not straight out.
        vx: Math.cos(a + 1.1) * speed,
        vy: Math.sin(a + 1.1) * speed,
        size: 1.2 + Math.random() * 2.6,
        life: 1,
        kind,
      });
    }
  }

  function rub(kind: Pad, dt: number) {
    const dx = aim.x - pad.x,
      dy = aim.y - pad.y;
    const distance = Math.hypot(dx, dy);
    // Friction warms a pad that lingers, and a warm pad cuts faster.
    heat = Math.max(
      0,
      Math.min(1, heat + dt * (distance / dt < 130 ? 0.5 : -0.9)),
    );
    const steps = Math.max(1, Math.ceil(distance / 9));
    const dose = (dt * 3 * (1 + heat)) / steps;
    for (let i = 1; i <= steps; i++)
      if (
        paint.press(
          pad.x + (dx * i) / steps,
          pad.y + (dy * i) / steps,
          RADIUS,
          kind,
          dose,
        )
      )
        changed = true;
    pad.x = aim.x;
    pad.y = aim.y;
    const under = panelAt(pad.x, pad.y);
    if (under >= 0 && under !== panel()) choose(under);
  }
  function advance(dt: number) {
    if (!run) return;
    const end = Math.min(run.cells.length, run.at + Math.ceil(run.rate * dt));
    for (; run.at < end; run.at++) paint.work(run.cells[run.at], run.kind, 1);
    changed = true;
    const [x, y] = centre(run.cells[end - 1]);
    pad.x += (x - pad.x) * Math.min(1, dt * 22);
    pad.y += (y - pad.y) * Math.min(1, dt * 22);
    if (end === run.cells.length) {
      run = undefined;
      setRunning(false);
      judge();
    }
  }
  function tick(time: number) {
    frame = 0;
    const dt = Math.min(0.05, Math.max(0.001, (time - last) / 1000));
    last = time;
    ticks++;
    const calm = still();
    const kind = tool();
    const stroke = drag?.kind;
    const pressing = stroke !== undefined && stroke !== "compare";
    if (run) advance(dt);
    else if (pressing) rub(stroke, dt);
    else if (kind !== "light") {
      pad.x = aim.x;
      pad.y = aim.y;
    }
    if (!pressing) heat = Math.max(0, heat - dt * 0.9);
    setHot(heat > 0.55);
    if (run || pressing) angle += dt * (calm ? 0 : 15);

    if (!calm && kind !== "light" && (run || pressing)) fling(kind, dt);
    for (const s of specks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 1 - dt * 5;
      s.vy *= 1 - dt * 5;
      s.life -= dt * 1.5;
    }
    specks = specks.filter((s) => s.life > 0);

    if (sweep > 0) {
      sweep = Math.max(0, sweep - dt / 4.5);
      const t = 1 - sweep;
      aim.x = 215 + 620 * Math.sin(t * Math.PI);
      aim.y = 190 + 60 * Math.sin(t * Math.PI * 3);
    }
    const lit = kind === "light" ? aim : { x: pad.x - 74, y: pad.y - 52 };
    const ease = calm ? 1 : Math.min(1, dt * 14);
    light.x += (lit.x - light.x) * ease;
    light.y += (lit.y - light.y) * ease;

    const from = view(),
      to = target();
    const drift = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    const settled = drift + Math.abs(to.w - from.w) < 0.6;
    if (!settled) {
      const k = calm ? 1 : Math.min(1, dt * 9);
      const mix = (a: number, b: number) => a + (b - a) * k;
      setView({
        x: mix(from.x, to.x),
        y: mix(from.y, to.y),
        w: mix(from.w, to.w),
        h: mix(from.h, to.h),
      });
    }
    const busy = !!run || pressing;
    if (changed) stage!.refresh();
    // The numbers don't need sixty updates a second.
    if (changed && (!busy || ticks % 5 === 0)) {
      changed = false;
      setVersion((n) => n + 1);
    }
    if (sound()) hum.set(busy && kind !== "light", heat);
    stage!.draw({
      view: view(),
      light,
      split: split(),
      specks,
      pad:
        kind === "light" || split() !== undefined
          ? undefined
          : { ...pad, angle, kind, heat },
    });
    const moving =
      Math.hypot(lit.x - light.x, lit.y - light.y) > 0.4 || sweep > 0;
    if (busy || changed || moving || heat > 0 || !settled || specks.length)
      frame = requestAnimationFrame(tick);
  }

  function start(whole: boolean) {
    const kind = tool();
    if (kind === "light" || run || drag) return;
    hum.resume();
    const cells = whole ? panels.flatMap((_, i) => route(i)) : route(panel());
    setSplit(undefined);
    if (still()) {
      hum.preview();
      for (const cell of cells) paint.work(cell, kind, 1);
      settle();
      judge();
      return;
    }
    [pad.x, pad.y] = centre(cells[0]);
    run = { cells, at: 0, kind, rate: whole ? 3400 : 1300 };
    setRunning(true);
    wake();
  }
  /** Shows the latest numbers now, and reprints the paint on the next frame. */
  function settle() {
    changed = true;
    setVersion((n) => n + 1);
    wake();
  }
  function stop() {
    run = undefined;
    setRunning(false);
    settle();
  }
  function pick(next: Tool) {
    if (run || drag) return;
    setTool(next);
    sweep = 0;
    setSplit(undefined);
    if (next !== "light") {
      [aim.x, aim.y] = panels[panel()].pin;
    }
    wake();
  }
  function compare(on: boolean) {
    if (drag) return;
    setSplit(on ? WIDTH / 2 : undefined);
    wake();
  }

  function locate(e: PointerEvent) {
    const box = canvas.getBoundingClientRect(),
      v = view();
    return {
      x: v.x + ((e.clientX - box.left) / box.width) * v.w,
      y: v.y + ((e.clientY - box.top) / box.height) * v.h,
    };
  }
  function move(e: PointerEvent) {
    if (drag && drag.id !== e.pointerId) return;
    const at = locate(e);
    visited = true;
    sweep = 0;
    if (drag?.kind === "compare" && split() !== undefined)
      setSplit(Math.max(0, Math.min(WIDTH, at.x)));
    if (!run) Object.assign(aim, at);
    wake();
  }
  function down(e: PointerEvent) {
    if (e.button || run || drag) return;
    if (split() !== undefined) {
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, kind: "compare" };
      move(e);
      return;
    }
    move(e);
    const under = panelAt(aim.x, aim.y);
    const kind = tool();
    if (kind === "light") {
      if (under >= 0) choose(under);
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    pad.x = aim.x;
    pad.y = aim.y;
    hum.resume();
    drag = { id: e.pointerId, kind };
    setRubbing(true);
    if (under >= 0) choose(under);
  }
  function end(e: PointerEvent, complete: boolean) {
    if (drag?.id !== e.pointerId) return;
    const { kind } = drag;
    if (complete && kind !== "compare") {
      // A quick flick can end before the frame scheduled by pointerdown.
      move(e);
      const dt = Math.min(0.05, Math.max(0.016, (performance.now() - last) / 1000));
      rub(kind, dt);
    }
    drag = undefined;
    if (kind === "compare") return;
    setRubbing(false);
    settle();
    judge();
  }

  onMount(() => {
    stage = createStage(canvas, paint);
    const theme = () => {
      const style = getComputedStyle(canvas);
      stage!.theme(
        (token) =>
          token === "scheme"
            ? getComputedStyle(document.documentElement).colorScheme.trim()
            : style.getPropertyValue("--op-" + token).trim(),
        p.job.ink,
      );
      wake();
    };
    const size = new ResizeObserver(() => {
      const ratio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      setNarrow(canvas.clientWidth < 560);
      setView(target());
      wake();
    });
    const themes = new MutationObserver(theme);
    themes.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    theme();
    size.observe(canvas);
    if (!still()) sweep = 1;
    onCleanup(() => {
      size.disconnect();
      themes.disconnect();
      cancelAnimationFrame(frame);
      stage = undefined;
    });
  });
  onCleanup(() => hum.close());
  function toggleSound(enabled: boolean) {
    setAudioBlocked(false);
    if (!enabled) hum.close();
    setSound(enabled && hum.enable());
  }

  const usual = () => {
    const all = panels.map((_, i) => paint.total(i)).sort((a, b) => a - b);
    return Math.round(all[4]);
  };
  const coach = createMemo((): { text: string; bad?: boolean } => {
    const row = rows()[panel()],
      total = Math.round(paint.total(panel()));
    const label = name();
    if (row.burned)
      return {
        text: `You’re through the clear on the ${label.toLowerCase()}. No pad can put it back.`,
        bad: true,
      };
    if (won() && result().passed)
      return {
        text: `Show finish. ${gloss().toFixed(1)} gloss, and every panel keeps ${FLOOR} µm of clear or more.`,
      };
    if (hot())
      return { text: "The pad is hot and cutting faster. Keep it moving." };
    if (isSounded(panel())) {
      const left = row.clear.toFixed(0);
      return paint.resprayed[panel()]
        ? {
            text: `${total} µm of paint, but only ${left} µm of it is clear. This panel was painted twice. Go gently.`,
          }
        : {
            text: `${left} µm of clear on factory paint. Leave at least ${FLOOR}.`,
          };
    }
    if (total > 150)
      return {
        text: `${label} reads ${total} µm and most panels read about ${usual()}. Extra clear, or a second paint job? Sound it to find out.`,
      };
    if (tool() === "light")
      return {
        text: `${label} reads ${total} µm in total. Move the light to find swirls, then pick a pad.`,
      };
    return {
      text: `Drag to work by hand, or run a full pass over the ${label.toLowerCase()}.`,
    };
  });

  return (
    <>
      <div class="cc-bay">
        <div class="cc-hud">
          <div>
            <span class="op-meta">Gloss</span>
            <strong>{gloss().toFixed(1)}</strong>
            <span
              class="cc-scale"
              role="meter"
              aria-label="Gloss"
              aria-valuemin={50}
              aria-valuemax={100}
              aria-valuenow={Math.round(gloss())}
              aria-valuetext={`${gloss().toFixed(1)} gloss units, target ${TARGET}`}
            >
              <i
                style={{
                  width: Math.max(0, Math.min(100, gloss() * 2 - 100)) + "%",
                }}
              />
              <b style={{ left: TARGET * 2 - 100 + "%" }} />
            </span>
            <span class="op-meta">Target {TARGET}</span>
          </div>
          <div>
            <span class="op-meta">Max removal</span>
            <strong>
              {spent().toFixed(1)} <small>µm</small>
            </strong>
          </div>
        </div>
        <div
          class="cc-stage"
          data-tool={tool()}
          data-split={split() !== undefined ? "" : undefined}
        >
          <div aria-hidden="true" class="cc-register" />
          <canvas
            ref={canvas}
            aria-hidden="true"
            onPointerMove={move}
            onPointerDown={down}
            onPointerUp={(e) => end(e, true)}
            onPointerCancel={(e) => end(e, false)}
            onLostPointerCapture={(e) => end(e, false)}
          />
          <svg
            aria-hidden="true"
            viewBox={`${view().x} ${view().y} ${view().w} ${view().h}`}
          >
            <Show when={split() === undefined}>
              <path class="cc-outline" d={paths[panel()]} />
              <For each={panels}>
                {(_, i) => (
                  <Show when={(version(), paint.scorch(i()))}>
                    {(spot) => (
                      <g
                        class="cc-burn"
                        transform={`translate(${spot().x} ${spot().y})`}
                      >
                        <circle r={spot().radius} />
                        <circle r={spot().radius + 7} />
                        <path
                          d={`M0 ${-spot().radius - 7}V${-spot().radius - 22}`}
                        />
                        <g transform={`translate(0 ${-spot().radius - 32})`}>
                          <rect x="-58" y="-11" width="116" height="22" />
                          <text y="4.5" text-anchor="middle">
                            Burned through
                          </text>
                        </g>
                      </g>
                    )}
                  </Show>
                )}
              </For>
              <For
                each={measured().filter(
                  (i) => !((rubbing() || running()) && i === panel()),
                )}
              >
                {(i) => (
                  <g
                    class="cc-tag"
                    data-on={panel() === i ? "" : undefined}
                    transform={`translate(${panels[i].pin.join(" ")}) scale(${narrow() ? 1.15 : 1})`}
                  >
                    <rect x="-23" y="-10" width="46" height="20" />
                    <text y="4.5" text-anchor="middle">
                      {(version(), Math.round(paint.total(i)))}
                    </text>
                  </g>
                )}
              </For>
            </Show>
          </svg>
          <Show when={narrow() && split() === undefined}>
            <svg
              class="cc-map"
              aria-hidden="true"
              viewBox={`30 26 940 ${HEIGHT - 52}`}
            >
              <path d={outline} />
              <For each={paths}>
                {(d, i) => (
                  <path
                    d={d}
                    data-panel
                    data-on={panel() === i() ? "" : undefined}
                    onClick={() => !running() && choose(i())}
                  />
                )}
              </For>
              <For each={glass}>{(d) => <path d={d} />}</For>
            </svg>
          </Show>
          <Show when={won() && result().passed && split() === undefined}>
            <div class="cc-won" aria-hidden="true">
              <strong>{result().stamp}</strong>
            </div>
          </Show>
          <Show when={split() !== undefined}>
            <span class="cc-side">Before</span>
            <span class="cc-side" data-end>
              Now
            </span>
          </Show>
        </div>
        <Show when={split() !== undefined}>
          <input
            class="cc-split"
            type="range"
            min="0"
            max={WIDTH}
            value={split()}
            aria-label="Before and after position"
            aria-valuetext={`${Math.round(split()! / 10)}% before`}
            onInput={(e) => {
              setSplit(e.currentTarget.valueAsNumber);
              wake();
            }}
          />
        </Show>
        <div class="cc-dock">
          <div class="cc-tools" role="group" aria-label="Tool">
            <For each={tools}>
              {(t) => (
                <button
                  type="button"
                  aria-pressed={tool() === t.id}
                  disabled={running() || rubbing()}
                  data-pad={t.id}
                  onClick={() => pick(t.id)}
                >
                  <i aria-hidden="true" />
                  <span>
                    {t.label}
                    <small>{t.note}</small>
                  </span>
                </button>
              )}
            </For>
          </div>
          <div class="op-row">
            <Show
              when={!running()}
              fallback={
                <Button tone="primary" onClick={stop}>
                  <Icon name="pause" /> Stop
                </Button>
              }
            >
              <Show when={tool() !== "light" && split() === undefined}>
                <Button tone="primary" onClick={() => start(false)}>
                  {pads[tool() as Pad].label} {name().toLowerCase()}
                </Button>
                <Button onClick={() => start(true)}>
                  {pads[tool() as Pad].label} whole car
                </Button>
              </Show>
              <Button
                aria-pressed={split() !== undefined}
                onClick={() => compare(split() === undefined)}
              >
                Compare
              </Button>
              <Button
                tone={
                  won() || (tool() === "light" && version())
                    ? "primary"
                    : undefined
                }
                {...dialogTrigger(() => setSheet(true))}
              >
                Hand over <Icon name="arrow" />
              </Button>
            </Show>
          </div>
        </div>
        <div class="cc-coach" data-bad={coach().bad ? "" : undefined}>
          <span role="status">{coach().text}</span>
          <Show when={!isSounded(panel())}>
            <Button
              disabled={sounded().length >= SOUNDINGS}
              onClick={() => setSounded([...sounded(), panel()])}
            >
              <Icon name="pulse" />
              Sound {name().toLowerCase()} · {SOUNDINGS - sounded().length} left
            </Button>
          </Show>
        </div>
      </div>
      <div class="cc-panels">
        <div class="cc-head">
          <strong>Panels</strong>
          <span class="cc-units">Total µm · Gloss</span>
        </div>
        <div role="group" aria-label="Panels">
          <For each={panels}>
            {(item, i) => (
              <button
                type="button"
                aria-pressed={panel() === i()}
                onClick={() => choose(i())}
              >
                <span>{item.label}</span>
                <Show when={rows()[i()].burned}>
                  <Badge status="error">Burned</Badge>
                </Show>
                <b>
                  {measured().includes(i())
                    ? (version(), Math.round(paint.total(i())))
                    : "–"}
                </b>
                <i aria-hidden="true">
                  <span style={{ width: rows()[i()].gloss + "%" }} />
                </i>
                <b>{rows()[i()].gloss.toFixed(0)}</b>
              </button>
            )}
          </For>
        </div>
        <Show when={audioBlocked()}>
          <p role="status" class="cc-audio">
            Audio paused. Try switching sound off and on again.
          </p>
        </Show>
        <div class="cc-foot">
          <Switch
            label="Motor sound"
            checked={sound()}
            onChange={toggleSound}
          />
          <Button tone="quiet" onClick={p.restart}>
            Start over
          </Button>
        </div>
      </div>
      <Section
        paint={paint}
        panel={panel()}
        sounded={isSounded(panel())}
        version={version()}
      />
      <aside class="cc-brief">
        <strong>Finish criteria</strong>
        <p>
          Reach <b>{TARGET} gloss</b> across the car. Keep at least{" "}
          <b>{FLOOR} µm</b> of clear on every panel.
        </p>
        <p>
          The gauge reads all layers. Use your {SOUNDINGS} soundings to check
          how much clear is left where the paint looks unusually thick.
        </p>
      </aside>
      <Show when={sheet()}>
        <Dialog title="Handover sheet" open onClose={() => setSheet(false)}>
          <div
            class="cc-verdict"
            data-passed={result().passed ? "" : undefined}
          >
            <strong class="cc-stamp">{result().stamp}</strong>
            <div>
              <span class="op-meta">Gloss, before and after</span>
              <b>
                {overall(rows(), "before").toFixed(1)} → {gloss().toFixed(1)}
              </b>
            </div>
          </div>
          <Notice status={result().passed ? "success" : "neutral"}>
            {result().detail}
          </Notice>
          <Table
            caption="Clear coat by panel · µm"
            rowHeaders
            numericColumns={[1, 2, 3]}
            columns={["Panel", "Taken", "Left", "Gloss"]}
            rows={panels.map((item, i) => [
              item.label + (paint.resprayed[i] ? " · resprayed" : ""),
              rows()[i].removed.toFixed(1),
              rows()[i].clear.toFixed(1),
              rows()[i].gloss.toFixed(0),
            ])}
          />
          <div class="op-row">
            <Button onClick={() => setSheet(false)}>Keep working</Button>
            <Button
              tone="primary"
              onClick={() => (result().passed ? p.next() : p.restart())}
            >
              {result().passed ? "Next car" : "Start over"}
            </Button>
          </div>
        </Dialog>
      </Show>
    </>
  );
}
