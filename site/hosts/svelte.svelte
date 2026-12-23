<script lang="ts">
  import "@vincentkoc/overprint/css";
  import {
    Surface,
    Button,
    NetworkGraph,
    TraceWaterfall,
    ContextMeter,
    EvalMatrix,
  } from "@vincentkoc/overprint/svelte";

  const spans = [
    { id: "a", label: "Read", start: 0, duration: 12 },
    { id: "b", label: "Write", start: 12, duration: 31 },
  ];
  const edges = [{ from: "a", to: "b" }];
  let value = $state("a");
  const onChange = (next: string) => (value = next);
</script>

<Surface theme="overprint-mono">
  <Button onclick={() => onChange("a")}>Restart</Button>
  <NetworkGraph label="Flow" nodes={spans} {edges} {value} {onChange} />
  <TraceWaterfall label="Time" {spans} {value} {onChange} />
  <ContextMeter
    limit={100}
    label="Budget"
    sections={[{ label: "Output", tokens: value === "a" ? 20 : 40 }]}
  />
  <EvalMatrix
    label="Scores"
    columns={["Pass"]}
    rows={[{ id: "a", label: "Case", scores: [1] }]}
  />
</Surface>
