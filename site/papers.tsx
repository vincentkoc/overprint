import { batch, createSignal, For, Show } from "solid-js";
import { Badge, Button, Icon, LiveRegion, Log, Notice } from "../src/core";

// A fixed, synthetic note. Nothing here is compiled: each state pairs a source with its proof.
type File = { name: string; lines: string[] };
const wrong = "Table~\\ref{tab:drying} lists the median drying time.";
const right = "Table~\\ref{tab:dry} lists the median drying time.";
const target = 13;
const note = (line13: string): File => ({
  name: "note.tex",
  lines: [
    "\\documentclass[11pt]{article}",
    "\\usepackage{booktabs}",
    "\\title{Drying time of iron-gall ink on three papers}",
    "\\author{Field note 7}\\date{}",
    "\\begin{document}",
    "\\maketitle",
    "\\section{Method}\\label{sec:method}",
    "We ruled 40 strokes of iron-gall ink on each paper",
    "at 21\\,\\textdegree C and 48\\,\\% relative humidity.",
    "A stroke counted as dry once a pressed blotter",
    "lifted no visible ink.",
    "\\section{Results}",
    line13,
    "Coated art paper took longest: its coating",
    "absorbs little ink, so the stroke dries in air",
    "(Section~\\ref{sec:method}).",
    "\\input{table-drying}",
    "\\end{document}",
  ],
});
const table: File = {
  name: "table-drying.tex",
  lines: [
    "\\begin{table}[h]",
    "\\caption{Median drying time per paper}",
    "\\label{tab:dry}",
    "\\begin{tabular}{lrr}",
    "\\toprule",
    "Paper & Strokes & Median (s) \\\\",
    "\\midrule",
    "Cotton rag & 40 & 96 \\\\",
    "Wove bond & 40 & 118 \\\\",
    "Coated art & 40 & 212 \\\\",
    "\\bottomrule",
    "\\end{tabular}",
    "\\end{table}",
  ],
};
const rows = [
  ["Cotton rag", "40", "96"],
  ["Wove bond", "40", "118"],
  ["Coated art", "40", "212"],
];
const warning =
  "LaTeX Warning: Reference `tab:drying' on page 1 undefined on input line 13.";
// The log shows the latest simulated build only, so repeated refreshes never pile up.
const build = (at: string, clean: boolean) => [
  "Simulated proof at " + at + " · no TeX ran",
  "(./note.tex (./table-drying.tex))",
  ...(clean ? [] : [warning]),
  "Output written on note.pdf (1 page).",
  clean ? "No warnings." : "1 warning.",
];
const time = (n: number) => "10:" + String(n).padStart(2, "0");
// Warning: the reference is unresolved. Edited: the source is fixed, the proof is not. Clean: both agree.
type State = "warning" | "edited" | "clean";
const once = (run: () => void) => (e: MouseEvent) => {
  if (e.detail < 2) run();
};

export default function Papers() {
  let root!: HTMLDivElement;
  const [state, setState] = createSignal<State>("warning");
  // The proof only changes on refresh, so it keeps its own copy of the state.
  const [proof, setProof] = createSignal<"warning" | "clean">("warning");
  const [file, setFile] = createSignal("note.tex");
  const [followed, setFollowed] = createSignal(false);
  const [built, setBuilt] = createSignal(24);
  const [lines, setLines] = createSignal(build(time(24), false));
  const [message, setMessage] = createSignal("");
  const files = () => [note(state() === "warning" ? wrong : right), table];
  const shown = () => files().find((f) => f.name === file())!;
  const status = () =>
    state() === "warning"
      ? "1 warning"
      : state() === "edited"
        ? "Proof out of date"
        : "No warnings";
  function focus(selector: string) {
    queueMicrotask(() => root.querySelector<HTMLElement>(selector)?.focus());
  }
  function follow() {
    batch(() => {
      setFile("note.tex");
      setFollowed(true);
    });
    setMessage(
      "Line 13 of note.tex. The reference tab:drying is not defined. A correction is suggested.",
    );
    focus("[data-line='13']");
  }
  function apply() {
    if (state() !== "warning") return;
    setState("edited");
    setMessage(
      "Correction applied to line 13. The proof is out of date. Refresh the proof to check it.",
    );
    focus(".papers-refresh");
    // The second press of a double click lands on the lines that moved up and would take focus.
    const hold = (e: MouseEvent) => {
      if (e.detail > 1) e.preventDefault();
    };
    document.addEventListener("mousedown", hold, true);
    setTimeout(
      () => document.removeEventListener("mousedown", hold, true),
      600,
    );
  }
  function refresh() {
    const next = built() + 1;
    setBuilt(next);
    const clean = state() !== "warning";
    setProof(clean ? "clean" : "warning");
    if (clean) setState("clean");
    setLines(build(time(next), clean));
    setMessage(
      clean
        ? "Proof refreshed at " +
            time(next) +
            ". Table 1 resolves. No warnings."
        : "Proof refreshed at " +
            time(next) +
            ". 1 warning remains: tab:drying is not defined.",
    );
    focus(".papers-state");
  }
  function reset() {
    batch(() => {
      setState("warning");
      setProof("warning");
      setFile("note.tex");
      setFollowed(false);
      setBuilt(24);
      setLines(build(time(24), false));
    });
    setMessage("Reset. The note is back to its first draft with 1 warning.");
  }
  return (
    <div class="papers" ref={root}>
      <div class="bar page-title">
        <div>
          <div class="op-meta">Simulation · fixed note · nothing compiled</div>
          <h1>
            Papers<span class="period">.</span>
          </h1>
        </div>
        <Button onClick={reset}>
          <Icon name="back" size={15} /> Reset
        </Button>
      </div>
      <LiveRegion message={message()} />
      <section class="sheet papers-checks" aria-labelledby="papers-checks">
        <div class="bar">
          <h2 id="papers-checks">Checks</h2>
          <Badge
            status={
              state() === "warning"
                ? "error"
                : state() === "edited"
                  ? "pending"
                  : "success"
            }
          >
            {status()}
          </Badge>
        </div>
        <p class="op-help">
          This is a simulation with fixed examples. It does not run TeX, upload,
          fetch or save anything. Reset returns the first draft.
        </p>
        <Show
          when={state() === "warning"}
          fallback={
            <div class="papers-result">
              <Show
                when={state() === "clean"}
                fallback={
                  <Notice status="pending">
                    Source changed. Refresh the proof to check the correction.
                  </Notice>
                }
              >
                <Notice status="success">
                  No warnings. Both references resolve.
                </Notice>
              </Show>
            </div>
          }
        >
          <ul class="papers-problems" aria-label="Warnings">
            <li>
              <Button tone="outline" onClick={follow}>
                <span class="papers-where">note.tex:13</span> Undefined
                reference tab:drying
                <Icon name="arrow" size={15} />
              </Button>
            </li>
          </ul>
        </Show>
      </section>
      <section class="sheet papers-source" aria-labelledby="papers-source">
        <div class="bar">
          <h2 id="papers-source">Source</h2>
          <span class="op-meta">{shown().lines.length} lines</span>
        </div>
        <ul class="papers-files" aria-label="Files">
          <For each={files()}>
            {(f) => (
              <li>
                <button
                  type="button"
                  aria-pressed={f.name === file()}
                  onClick={() => setFile(f.name)}
                >
                  <Icon name="copy" size={14} />
                  {f.name}
                </button>
              </li>
            )}
          </For>
        </ul>
        <ol class="papers-lines" aria-label={shown().name}>
          <For each={shown().lines}>
            {(text, i) => {
              const n = i() + 1;
              const flagged = () => shown().name === "note.tex" && n === target;
              return (
                <li
                  data-line={n}
                  data-flag={
                    flagged()
                      ? state() === "warning"
                        ? "warning"
                        : "changed"
                      : undefined
                  }
                  data-followed={flagged() && followed() ? "" : undefined}
                  tabIndex={flagged() ? -1 : undefined}
                >
                  <span class="op-sr-only">Line {n}: </span>
                  <code>{text}</code>
                  <Show when={flagged() && state() === "warning"}>
                    <div class="papers-fix" role="group" aria-label="Line 13">
                      <p>
                        <strong>Warning.</strong> <code>tab:drying</code> is not
                        defined. table-drying.tex labels its table{" "}
                        <code>tab:dry</code>.
                      </p>
                      <p class="papers-diff">
                        <span>Suggested</span>
                        <code>
                          <del>tab:drying</del> <ins>tab:dry</ins>
                        </code>
                      </p>
                      <Button tone="primary" onClick={once(apply)}>
                        Apply correction
                      </Button>
                    </div>
                  </Show>
                  <Show when={flagged() && state() !== "warning"}>
                    <p class="papers-note">
                      Corrected to <code>tab:dry</code>
                      {state() === "edited"
                        ? ". Proof not yet refreshed."
                        : "."}
                    </p>
                  </Show>
                </li>
              );
            }}
          </For>
        </ol>
      </section>
      <section class="sheet papers-proof" aria-labelledby="papers-proof">
        <div class="bar">
          <h2 id="papers-proof">Proof</h2>
          <span class="op-meta">Built {time(built())}</span>
          <Button class="papers-refresh" onClick={once(refresh)}>
            Refresh proof
          </Button>
        </div>
        <p
          class="papers-state"
          tabIndex={-1}
          data-status={
            state() === "clean"
              ? "success"
              : state() === "edited"
                ? "pending"
                : "error"
          }
        >
          {state() === "clean"
            ? "Up to date. Table 1 resolves. No warnings."
            : state() === "edited"
              ? "Out of date. The source changed after this proof was built."
              : "1 warning. Table ?? has no matching label."}
        </p>
        <div class="papers-sheet">
          <i class="papers-trim" data-corner="tl" aria-hidden="true" />
          <i class="papers-trim" data-corner="tr" aria-hidden="true" />
          <i class="papers-trim" data-corner="bl" aria-hidden="true" />
          <i class="papers-trim" data-corner="br" aria-hidden="true" />
          <article class="papers-page" aria-label="Proof of note.tex, page 1">
            <header>
              <h3>Drying time of iron-gall ink on three papers</h3>
              <p>Field note 7</p>
            </header>
            <h4>
              <span>1</span> Method
            </h4>
            <p>
              We ruled 40 strokes of iron-gall ink on each paper at 21&#x202F;°C
              and 48&#x202F;% relative humidity. A stroke counted as dry once a
              pressed blotter lifted no visible ink.
            </p>
            <h4>
              <span>2</span> Results
            </h4>
            <p>
              Table&nbsp;
              <Show
                when={proof() === "clean"}
                fallback={
                  <mark class="papers-ref" data-ref="unresolved">
                    ??<span class="op-sr-only"> (unresolved reference)</span>
                  </mark>
                }
              >
                <span class="papers-ref" data-ref="resolved">
                  1
                </span>
              </Show>{" "}
              lists the median drying time. Coated art paper took longest: its
              coating absorbs little ink, so the stroke dries in air
              (Section&nbsp;1).
            </p>
            <table>
              <caption>
                <span>Table 1:</span> Median drying time per paper
              </caption>
              <thead>
                <tr>
                  <th scope="col">Paper</th>
                  <th scope="col">Strokes</th>
                  <th scope="col">Median (s)</th>
                </tr>
              </thead>
              <tbody>
                <For each={rows}>
                  {(r) => (
                    <tr>
                      <th scope="row">{r[0]}</th>
                      <td>{r[1]}</td>
                      <td>{r[2]}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
            <footer>1</footer>
          </article>
        </div>
      </section>
      <section class="sheet papers-log">
        <Log label="Proof log" lines={lines()} />
      </section>
    </div>
  );
}
