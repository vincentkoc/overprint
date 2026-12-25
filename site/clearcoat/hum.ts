/** Nicholas A. Judy's orbital car polisher, CC BY 4.0. See NOTICE.md.
 * The clip has a one-second start, five seconds of crossfaded running
 * audio, then the original switch-off and coast. */
const LOOP_END = 6;

export function createHum(blocked: (value: boolean) => void) {
  let context: AudioContext | undefined;
  let sample: AudioBuffer | undefined;
  let output: GainNode;
  let active: { source: AudioBufferSourceNode; level: GainNode } | undefined;
  let spinning = false;
  let previewStop: (() => void) | undefined;

  function resume() {
    const audio = context;
    if (!audio || audio.state === "running") return;
    void audio.resume().catch(() => {
      if (context === audio) blocked(true);
    });
  }

  function play(offset: number, at: number, loop: boolean) {
    const audio = context!;
    const source = audio.createBufferSource();
    source.buffer = sample!;
    source.loop = loop;
    source.loopStart = 1;
    source.loopEnd = LOOP_END;
    const level = audio.createGain();
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(1, at + 0.035);
    source.connect(level).connect(output);
    source.start(at, offset);
    return { source, level };
  }

  function release(at: number) {
    if (!active) return;
    active.level.gain.setTargetAtTime(0, at, 0.017);
    active.source.stop(at + 0.1);
    active = undefined;
    return play(LOOP_END, at, false);
  }

  function preview() {
    if (!context || !sample || spinning) return;
    const at = context.currentTime;
    previewStop?.();
    const start = play(0, at, false);
    active = start;
    const coast = release(at + 0.85)!;
    // A stroke can interrupt the test rev before its scheduled switch-off.
    previewStop = () => {
      for (const { source, level } of [start, coast]) {
        const now = source.context.currentTime;
        level.gain.cancelScheduledValues(now);
        level.gain.setTargetAtTime(0, now, 0.01);
        source.stop(now + 0.05);
      }
      previewStop = undefined;
    };
  }

  function close() {
    if (!context) return;
    context.onstatechange = null;
    void context.close();
    context = sample = active = undefined;
    previewStop = undefined;
    spinning = false;
  }

  async function load(audio: AudioContext) {
    try {
      const response = await fetch("./polisher.mp3");
      if (!response.ok) throw new Error("Missing polisher audio");
      const clip = await audio.decodeAudioData(await response.arrayBuffer());
      if (context !== audio) return;
      sample = clip;
      if (spinning) active = play(0, audio.currentTime, true);
      else preview();
    } catch {
      if (context === audio) blocked(true);
    }
  }

  return {
    enable() {
      try {
        const audio = (context = new AudioContext());
        audio.onstatechange = () => blocked(audio.state !== "running");
        blocked(audio.state !== "running");
        resume();
        output = audio.createGain();
        output.gain.value = 0.72;
        output.connect(audio.destination);
        void load(audio);
        return true;
      } catch {
        close();
        blocked(true);
        return false;
      }
    },
    resume,
    preview,
    set(on: boolean, heat = 0) {
      if (!context || (!on && !spinning)) return;
      spinning = on;
      if (!sample) return;
      const at = context.currentTime;
      if (!on) {
        release(at);
        return;
      }
      previewStop?.();
      active ??= play(0, at, true);
      active.source.playbackRate.setTargetAtTime(1 - heat * 0.08, at, 0.12);
    },
    close,
  };
}
