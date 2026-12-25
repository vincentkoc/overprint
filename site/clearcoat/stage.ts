import { glass, HEIGHT, outline, paths, tail, WIDTH } from "./car";
import { COLUMNS, ROWS, type Pad, type Paint } from "./paint";

export type View = { x: number; y: number; w: number; h: number };
export type Frame = {
  view: View;
  light: { x: number; y: number };
  pad?: { x: number; y: number; angle: number; kind: Pad; heat: number };
  /** Horizontal position of the before and after split, in car units. */
  split?: number;
  specks?: Speck[];
};
/** Compound thrown off a spinning pad. Life runs from 1 to 0. */
export type Speck = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  kind: Pad;
};
const SCALE = 2.5;
const TAU = Math.PI * 2;
const REACH = 300;
const all = new Path2D(paths.join(""));
const body = new Path2D(outline);
const windows = new Path2D(glass.join(""));
const bumper = new Path2D(tail);

// Studio lamps, as polished paint reflects them.
const lamps = new Path2D(
  "M48 168C200 134 320 124 440 122L640 122C760 126 870 136 950 158L950 178C870 158 760 150 640 146L440 146C320 148 200 158 48 194Z" +
    "M46 206C200 176 320 164 440 160L640 160C760 162 870 172 952 190L952 194C870 178 760 168 640 166L440 166C320 170 200 182 46 214Z" +
    "M120 346C260 322 380 318 500 318C640 318 780 322 916 344L916 350C780 332 640 328 500 328C380 328 260 332 120 356Z" +
    "M110 72C240 50 400 58 500 58C620 58 780 46 910 72L910 77C780 54 620 65 500 65C400 65 240 58 110 80Z",
);
// A tinted ceiling between the lamps gives clean paint its depth.
const ceiling = new Path2D(
  "M44 190C200 158 320 146 440 142L640 142C760 146 870 156 956 176L956 236C870 214 760 202 640 198L440 198C320 202 200 214 44 250Z" +
    "M100 84C240 64 400 68 500 68C620 68 780 60 920 84L920 98C780 80 620 78 500 78C400 78 240 80 100 100Z",
);
// The same lamps with the detail gone: brightness across the car at one height.
const glow = (x: number, y: number) => {
  const sag = Math.pow((x - 540) / 460, 2);
  const lamp = (at: number, width: number, peak: number) =>
    peak * Math.exp(-Math.pow((y - at) / width, 2));
  return (
    lamp(134 + sag * 34, 30, 1) +
    lamp(168 + sag * 32, 22, 0.55) +
    lamp(323 + sag * 24, 22, 0.6) +
    lamp(61 + sag * 14, 12, 0.7)
  );
};

function layer(width = WIDTH * SCALE, height = HEIGHT * SCALE) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}
const wipe = (c: CanvasRenderingContext2D) => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
};

export function createStage(canvas: HTMLCanvasElement, paint: Paint) {
  const screen = canvas.getContext("2d")!;
  const dull = layer(),
    crisp = layer(),
    under = layer(),
    over = layer(),
    now = layer(),
    before = layer(),
    scrap = layer();
  const shineMask = layer(COLUMNS, ROWS),
    burnMask = layer(COLUMNS, ROWS);
  const shine = shineMask.createImageData(COLUMNS, ROWS),
    burn = burnMask.createImageData(COLUMNS, ROWS);
  let ink: Record<string, string> = {};
  let first: ImageData | undefined;

  function masks() {
    for (let i = 0; i < COLUMNS * ROWS; i++) {
      // Bleed one cell past each edge so scaling never fades a panel's rim.
      const at =
        paint.owner(i) >= 0
          ? i
          : [i + COLUMNS, i - COLUMNS, i + 1, i - 1].find(
              (n) => paint.owner(n) >= 0,
            );
      const gloss = at === undefined ? 0 : (paint.gloss(at) - 70) / 24;
      shine.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, gloss));
      burn.data[i * 4 + 3] = at !== undefined && paint.burned(at) ? 255 : 0;
    }
    shineMask.putImageData(shine, 0, 0);
    burnMask.putImageData(burn, 0, 0);
  }
  function compose(target: CanvasRenderingContext2D) {
    if (target === now) masks();
    else {
      shineMask.putImageData(first!, 0, 0);
      burnMask.clearRect(0, 0, COLUMNS, ROWS);
    }
    wipe(target);
    target.drawImage(dull.canvas, 0, 0, WIDTH, HEIGHT);
    const press = (mask: CanvasRenderingContext2D, fill: () => void) => {
      wipe(scrap);
      fill();
      scrap.globalCompositeOperation = "destination-in";
      scrap.drawImage(mask.canvas, 0, 0, WIDTH, HEIGHT);
      target.drawImage(scrap.canvas, 0, 0, WIDTH, HEIGHT);
    };
    press(shineMask, () => scrap.drawImage(crisp.canvas, 0, 0, WIDTH, HEIGHT));
    press(burnMask, () => {
      scrap.fillStyle = ink.primer;
      scrap.fill(all);
      scrap.strokeStyle = ink.line;
      scrap.lineWidth = 1;
      scrap.beginPath();
      for (let x = -HEIGHT; x < WIDTH; x += 5) {
        scrap.moveTo(x, HEIGHT);
        scrap.lineTo(x + HEIGHT, 0);
      }
      scrap.stroke();
    });
  }

  function drawUnder() {
    wipe(under);
    under.fillStyle = ink.shadow;
    under.save();
    under.translate(9, 13);
    under.fill(body);
    under.restore();
    for (const x of [166, 746])
      for (const y of [28, 392]) {
        under.fillStyle = ink.tyre;
        under.beginPath();
        under.roundRect(x, y, 104, 20, 6);
        under.fill();
        under.strokeStyle = ink.tread;
        under.lineWidth = 1.5;
        under.beginPath();
        for (let i = 1; i < 13; i++) {
          under.moveTo(x + i * 8, y);
          under.lineTo(x + i * 8 + (y < 200 ? 4 : -4), y + 20);
        }
        under.stroke();
      }
    // Mirrors sit outside the body, so they belong below it.
    for (const flip of [false, true]) {
      under.save();
      if (flip) {
        under.translate(0, HEIGHT);
        under.scale(1, -1);
      }
      under.lineJoin = "round";
      under.lineWidth = 2.5;
      under.strokeStyle = ink.line;
      under.fillStyle = ink.body;
      const shell = new Path2D(
        "M382 52L388 32C391 21 402 17 416 20C424 22 426 30 422 38L412 52Z",
      );
      under.fill(shell);
      under.stroke(shell);
      under.fillStyle = ink.mirror;
      const glassy = new Path2D("M414 23C421 24 422 31 419 37L411 48L407 46Z");
      under.fill(glassy);
      under.stroke(glassy);
      under.restore();
    }
    under.fillStyle = ink.line;
    under.fill(body);
  }
  // The cabin shows through the glass: dash, wheel, seats and rear shelf.
  function cabin(c: CanvasRenderingContext2D) {
    c.strokeStyle = ink.line;
    c.lineWidth = 2;
    const block = (
      fill: string,
      x: number,
      y: number,
      w: number,
      h: number,
      r = 8,
    ) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fillStyle = fill;
      c.fill();
      c.stroke();
    };
    block(ink.dash, 352, 100, 34, 240, 14);
    block(ink.seat, 700, 100, 34, 240, 14);
    for (const y of [130, 236]) {
      block(ink.seat, 394, y, 70, 74, 14);
      block(ink.cushion, 402, y + 12, 50, 50, 8);
      block(ink.seat, 662, y - 4, 36, 82, 12);
      c.beginPath();
      for (let i = 1; i < 5; i++) {
        c.moveTo(402 + i * 10, y + 13);
        c.lineTo(402 + i * 10, y + 61);
      }
      c.stroke();
    }
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(392, 273, 9, 29, 0.08, 0, TAU);
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = ink.mirror;
    c.stroke();
    block(ink.mirror, 431, 196, 9, 48, 4);
    // Smoked glass darkens the upholstery toward the edge of each window.
    const tint = c.createLinearGradient(0, 78, 0, 360);
    tint.addColorStop(0, "rgba(0,0,0,.8)");
    tint.addColorStop(0.34, "rgba(0,0,0,.38)");
    tint.addColorStop(0.7, "rgba(0,0,0,.56)");
    tint.addColorStop(1, "rgba(0,0,0,.9)");
    c.fillStyle = tint;
    c.fillRect(320, 70, 440, 300);
    c.strokeStyle = ink.sheen;
    c.lineWidth = 1;
    c.beginPath();
    for (let y = 120; y <= 320; y += 14) {
      c.moveTo(630, y);
      c.quadraticCurveTo(685, y + (y - 220) * 0.07, 760, y);
    }
    c.stroke();
    // One hard reflection across each window, printed as a tint.
    c.fillStyle = ink.sheen;
    c.beginPath();
    for (const [x, w] of [
      [322, 34],
      [368, 9],
      [664, 30],
      [704, 9],
    ]) {
      c.moveTo(x, HEIGHT);
      c.lineTo(x + 110, 0);
      c.lineTo(x + 110 + w, 0);
      c.lineTo(x + w, HEIGHT);
      c.closePath();
    }
    c.fill();
    c.beginPath();
    for (let x = 340; x < 760; x += 7)
      for (let y = 78; y < 118; y += 7) {
        const size = 2.3 * (1 - (y - 78) / 44);
        c.moveTo(x + size, y);
        c.arc(x, y, size, 0, TAU);
      }
    c.fill();
  }
  function drawOver() {
    wipe(over);
    const c = over;
    c.lineJoin = c.lineCap = "round";
    c.fillStyle = ink.glass;
    c.fill(windows);
    c.save();
    c.clip(windows);
    cabin(c);
    c.lineWidth = 13;
    c.strokeStyle = ink.line;
    c.stroke(windows);
    c.lineWidth = 9;
    c.strokeStyle = ink.sheen;
    c.stroke(windows);
    c.restore();
    c.fillStyle = ink.trim;
    c.fill(bumper);
    const shape = (fill: string, d: string) => {
      const path = new Path2D(d);
      c.fillStyle = fill;
      c.fill(path);
      c.stroke(path);
    };
    c.strokeStyle = ink.line;
    c.lineWidth = 2;
    for (const flip of [false, true]) {
      c.save();
      if (flip) {
        c.translate(0, HEIGHT);
        c.scale(1, -1);
      }
      shape(
        ink.lamp,
        "M54 132C58 108 72 88 92 77L108 89C90 100 78 116 73 138Z",
      );
      c.beginPath();
      for (const [x, y] of [
        [70, 116],
        [86, 95],
      ]) {
        c.moveTo(x + 7, y);
        c.arc(x, y, 7, 0, TAU);
      }
      c.fillStyle = ink.paper;
      c.fill();
      c.stroke();
      shape(
        ink.brake,
        "M912 98L930 86C945 108 952 134 954 172L935 174C932 142 926 118 912 98Z",
      );
      c.beginPath();
      for (const [x, y] of [
        [928, 122],
        [934, 143],
        [937, 160],
      ]) {
        c.moveTo(x - 6, y);
        c.lineTo(x + 20, y - 6);
      }
      c.stroke();
      // Wraparound daytime running light and the return on the rear lens.
      c.strokeStyle = ink.paper;
      c.lineWidth = 2.8;
      c.stroke(new Path2D("M58 129Q66 98 93 82M921 99Q942 130 944 166"));
      c.strokeStyle = ink.line;
      // Door handle, side repeater and the shut line of a pop-up fuel flap.
      c.fillStyle = ink.line;
      c.beginPath();
      c.roundRect(584, 58, 30, 6, 3);
      c.fill();
      c.fillStyle = ink.lamp;
      c.beginPath();
      c.roundRect(140, 58, 16, 6, 2);
      c.fill();
      c.lineWidth = 1.3;
      c.stroke();
      // Hood creases and vents, then the trunk's.
      c.beginPath();
      c.moveTo(160, 156);
      c.bezierCurveTo(216, 142, 276, 137, 332, 136);
      c.moveTo(780, 128);
      c.bezierCurveTo(824, 130, 866, 136, 902, 146);
      c.stroke();
      c.fillStyle = ink.line;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.roundRect(270 + i * 11, 158 + i * 0.5, 5, 30, 2.5);
        c.fill();
      }
      c.beginPath();
      for (let i = 0; i < 6; i++)
        c.roundRect(344 - i * 0.6, 142 + i * 12, 6, 6, 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = ink.line;
    c.beginPath();
    c.arc(818, 60, 9, 0, TAU);
    c.lineWidth = 1.6;
    c.stroke();
    // Intake, badge, plate and wipers sit on the centre line.
    c.beginPath();
    c.roundRect(43, 168, 11, 104, 5);
    c.fill();
    c.beginPath();
    c.arc(136, 220, 7, 0, TAU);
    c.fillStyle = ink.lamp;
    c.fill();
    c.stroke();
    c.beginPath();
    c.roundRect(938, 188, 15, 64, 2);
    c.fillStyle = ink.paper;
    c.fill();
    c.stroke();
    c.save();
    c.translate(945, 220);
    c.rotate(Math.PI / 2);
    c.fillStyle = ink.line;
    c.textAlign = "center";
    c.font = "bold 10px monospace";
    c.fillText("OP • 04", 0, 4);
    c.restore();
    c.lineCap = "round";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(340, 238);
    c.lineTo(368, 334);
    c.moveTo(338, 142);
    c.lineTo(356, 232);
    c.stroke();
    c.lineWidth = 2.2;
    c.stroke(all);
    c.stroke(windows);
    c.lineWidth = 3.5;
    c.stroke(body);
  }
  function drawPaint() {
    for (const c of [dull, crisp]) {
      wipe(c);
      c.fillStyle = ink.body;
      c.fill(all);
      c.save();
      c.clip(all);
      // Broad highlights on the shoulders and a deep sill under the doors.
      // Bake these into both paint layers so polishing only changes reflection.
      const curve = c.createLinearGradient(0, 38, 0, 404);
      for (const [stop, alpha] of [
        [0, -0.64],
        [0.06, 0.32],
        [0.11, -0.42],
        [0.16, 0.24],
        [0.29, 0.04],
        [0.52, -0.09],
        [0.75, -0.28],
        [0.84, -0.49],
        [0.89, 0.14],
        [0.93, -0.33],
        [1, -0.8],
      ])
        curve.addColorStop(
          stop,
          alpha < 0 ? `rgba(0,0,0,${-alpha})` : `rgba(255,255,255,${alpha})`,
        );
      c.fillStyle = curve;
      c.fillRect(0, 0, WIDTH, HEIGHT);
      c.strokeStyle = ink.sheen;
      c.lineWidth = 5;
      c.stroke(all);
      c.fillStyle = ink.paper;
      if (c === crisp) {
        c.fillStyle = ink.ceiling;
        c.fill(ceiling);
        c.fillStyle = ink.paper;
        c.fill(lamps);
      } else {
        // Worn paint scatters the lamps, so print them as a coarse halftone.
        c.beginPath();
        for (let row = 0; row * 5 < HEIGHT; row++)
          for (let column = 0; column * 10 < WIDTH; column++) {
            const x = column * 10 + (row % 2) * 5,
              y = row * 5;
            const r = 2.3 * Math.sqrt(Math.min(1, glow(x, y) * 0.62));
            if (r < 0.5) continue;
            c.moveTo(x + r, y);
            c.arc(x, y, r, 0, TAU);
          }
        c.globalAlpha = 0.8;
        c.fill();
        c.globalAlpha = 1;
      }
      // Ink in the falling side of the body, whatever the finish.
      c.fillStyle = ink.line;
      c.beginPath();
      for (let row = 0; row * 3.5 < HEIGHT; row++)
        for (let column = 0; column * 7 < WIDTH; column++) {
          const x = column * 7 + (row % 2) * 3.5,
            y = row * 3.5;
          const low = Math.max(0, (y - 316) / 88) + Math.max(0, (46 - y) / 40);
          const ends = Math.max(0, (92 - x) / 90, (x - 880) / 110);
          const size = 1.85 * Math.sqrt(Math.min(1, low * 0.72 + ends * 0.3));
          if (size < 0.6) continue;
          c.moveTo(x + size, y);
          c.arc(x, y, size, 0, TAU);
        }
      c.fill();
      c.restore();
    }
  }
  function theme(read: (token: string) => string, spot: string) {
    const dark = read("scheme") === "dark";
    ink = {
      body: read(spot),
      paper: read(dark ? "ink" : "paper"),
      line: read(dark ? "paper" : "ink"),
      shadow: read(dark ? "paper" : "rule"),
      tyre: read(dark ? "edge" : "ink"),
      primer: read("edge"),
      glass: read(dark ? "well" : "edge"),
      tread: read(dark ? "paper" : "edge"),
      dash: read(dark ? "rule" : "muted"),
      seat: read(spot === "orange" ? "blue" : "orange"),
      cushion: read(spot === "orange" ? "lilac" : "yellow"),
      mirror: read(dark ? "ink" : "well"),
      ceiling: read(spot === "blue" ? "lilac" : "yellow"),
      sheen: "rgb(255 255 255 / 0.3)",
      trim: read(dark ? "well" : "ink"),
      lamp: read("yellow"),
      brake: read("danger"),
      cut: read("yellow"),
      polish: read(spot === "orange" ? "lilac" : "orange"),
      finish: read("panel"),
      hot: read("danger"),
    };
    drawUnder();
    drawPaint();
    drawOver();
    if (!first) {
      masks();
      first = new ImageData(shine.data.slice(), COLUMNS, ROWS);
    }
    compose(before);
    compose(now);
  }

  function scratch(light: Frame["light"], worked: boolean) {
    // Fine scratches only flash when they run across the light, which is why
    // swirls look like rings. Batch them by brightness to keep strokes cheap.
    const levels = Array.from({ length: 9 }, () => [] as number[]);
    paint.scratches.forEach((s, i) => {
      const taken = worked ? paint.removedAt(s.cell) : 0;
      if (taken >= s.depth || (worked && paint.burned(s.cell))) return;
      const lx = light.x - s.x,
        ly = light.y - s.y;
      const far = Math.hypot(lx, ly) || 1;
      if (far > REACH && s.depth < 7) return;
      const along = (s.dx * lx + s.dy * ly) / far;
      const flash =
        Math.pow(1 - along * along, 4) *
        Math.pow(Math.max(0, 1 - far / REACH), 0.8);
      const left = Math.min(1, (s.depth - taken) / 2.4);
      const bright = left * Math.max(flash, s.depth >= 7 ? 0.45 : 0.05);
      const level = Math.min(8, Math.round(bright * 10));
      if (level) levels[level].push(i);
    });
    screen.strokeStyle = ink.paper;
    screen.lineCap = "round";
    levels.forEach((list, level) => {
      if (!list.length) return;
      screen.globalAlpha = level / 8;
      screen.lineWidth = 0.7 + level / 11;
      screen.beginPath();
      for (const i of list) {
        const { x, y, dx, dy, length, bend } = paint.scratches[i];
        const hx = (dx * length) / 2,
          hy = (dy * length) / 2;
        screen.moveTo(x - hx, y - hy);
        screen.quadraticCurveTo(x - dy * bend, y + dx * bend, x + hx, y + hy);
      }
      screen.stroke();
    });
    screen.globalAlpha = 1;
  }
  function lampSpot({ x, y }: Frame["light"]) {
    const halo = screen.createRadialGradient(x, y, 0, x, y, 170);
    halo.addColorStop(0, "rgb(255 255 255 / 0.42)");
    halo.addColorStop(0.35, "rgb(255 255 255 / 0.13)");
    halo.addColorStop(1, "rgb(255 255 255 / 0)");
    screen.fillStyle = halo;
    screen.fillRect(x - 170, y - 170, 340, 340);
    screen.fillStyle = "#fff";
    screen.beginPath();
    for (let i = 0; i < 19; i++) {
      const ring = i === 0 ? 0 : i < 7 ? 6.5 : 13;
      const a = i < 7 ? (i * TAU) / 6 : ((i - 7) * TAU) / 12;
      const px = x + Math.cos(a) * ring,
        py = y + Math.sin(a) * ring;
      screen.moveTo(px + 2.1, py);
      screen.arc(px, py, 2.1, 0, TAU);
    }
    screen.fill();
  }
  function polisher({ x, y, angle, kind, heat }: NonNullable<Frame["pad"]>) {
    const c = screen;
    c.save();
    c.translate(x, y);
    c.lineCap = c.lineJoin = "round";
    // Lead, then handle, then the spinning pad on top.
    c.strokeStyle = ink.line;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(86, 66);
    c.bezierCurveTo(130, 100, 90, 160, 170, 520);
    c.stroke();
    c.lineWidth = 27;
    c.beginPath();
    c.moveTo(12, 9);
    c.lineTo(84, 64);
    c.stroke();
    c.strokeStyle = ink[kind];
    c.lineWidth = 21;
    c.stroke();
    c.strokeStyle = ink.line;
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(46, 35);
    c.lineTo(74, 56);
    c.stroke();
    if (heat > 0.25) {
      c.strokeStyle = ink.hot;
      c.lineWidth = 2;
      c.globalAlpha = heat;
      for (const ring of [40, 46]) {
        c.setLineDash([5, 6]);
        c.beginPath();
        c.arc(0, 0, ring, angle, angle + TAU);
        c.stroke();
      }
      c.setLineDash([]);
      c.globalAlpha = 1;
    }
    c.rotate(angle);
    c.fillStyle = ink[kind];
    c.strokeStyle = ink.line;
    c.lineWidth = 2.5;
    c.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * TAU;
      const r = kind === "cut" ? 32 + 2.4 * Math.cos(i * 2.1) : 33;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
      c.lineTo(Math.cos(a + 0.25) * 28, Math.sin(a + 0.25) * 28);
    }
    c.stroke();
    c.fillStyle = ink.line;
    c.beginPath();
    c.arc(0, 0, 15, 0, TAU);
    c.fill();
    c.fillStyle = ink[kind];
    c.beginPath();
    c.arc(5, 0, 3.4, 0, TAU);
    c.fill();
    c.restore();
  }

  return {
    theme,
    /** Prints the current paint. Call after any cell changes. */
    refresh: () => compose(now),
    draw({ view, light, pad, split, specks }: Frame) {
      const { width, height } = canvas;
      screen.setTransform(1, 0, 0, 1, 0, 0);
      screen.clearRect(0, 0, width, height);
      const k = width / view.w;
      screen.setTransform(k, 0, 0, k, -view.x * k, -view.y * k);
      screen.drawImage(under.canvas, 0, 0, WIDTH, HEIGHT);
      const side = (from: number, to: number, worked: boolean) => {
        screen.save();
        screen.beginPath();
        screen.rect(from, 0, to - from, HEIGHT);
        screen.clip();
        screen.drawImage((worked ? now : before).canvas, 0, 0, WIDTH, HEIGHT);
        screen.clip(all);
        scratch(light, worked);
        lampSpot(light);
        screen.restore();
      };
      if (split === undefined) side(0, WIDTH, true);
      else {
        side(0, split, false);
        side(split, WIDTH, true);
      }
      screen.drawImage(over.canvas, 0, 0, WIDTH, HEIGHT);
      if (split !== undefined) {
        screen.strokeStyle = ink.line;
        screen.lineWidth = 5;
        screen.beginPath();
        screen.moveTo(split, 0);
        screen.lineTo(split, HEIGHT);
        screen.stroke();
        screen.strokeStyle = ink.paper;
        screen.lineWidth = 2;
        screen.stroke();
        // Keep the grip legible when the phone zooms out to the whole car.
        screen.save();
        screen.translate(split, HEIGHT / 2);
        const scale = 1 / (canvas.clientWidth / view.w);
        screen.scale(scale, scale);
        screen.beginPath();
        screen.arc(0, 0, 17, 0, TAU);
        screen.fillStyle = ink.line;
        screen.fill();
        screen.stroke();
        screen.stroke(new Path2D("M-4 -5L-9 0L-4 5M4 -5L9 0L4 5"));
        screen.restore();
      }
      for (const { x, y, size, life, kind } of specks ?? []) {
        screen.globalAlpha = Math.min(1, life * 2);
        screen.fillStyle = ink[kind];
        screen.strokeStyle = ink.line;
        screen.lineWidth = 1;
        screen.beginPath();
        screen.arc(x, y, size, 0, TAU);
        screen.fill();
        screen.stroke();
      }
      screen.globalAlpha = 1;
      if (pad) polisher(pad);
    },
  };
}
export type Stage = ReturnType<typeof createStage>;
