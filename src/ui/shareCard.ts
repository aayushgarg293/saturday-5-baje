import { CHIT, errands } from "../core/errands";
import { HAND } from "./chit";
import { PARCHIS, type Parchi } from "./parchi";

/**
 * The picture you can send at the end: Mummy's chit as you brought it home
 * (a tick by each line you did), how many of the six that was, whether you
 * left the cafe when she said, and the slips you collected on the way. It's
 * what makes "send this to your batch" worth pressing: everyone's comes out
 * different.
 *
 * Drawn on a canvas only when the ending card comes up (one picture, 1080 ×
 * 1350: the tall shape WhatsApp and Instagram show whole), and handed over
 * as a PNG file.
 */

const W = 1080, H = 1350;
const INK = "#1f3a8a", PAPER = "#fbf7ea", CREAM = "#f1e6d2";

export type Brought = {
  /** Did you leave the cafe by the time on her chit? (null: you never paid there.) */
  cafeOnTime: boolean | null;
  /** The cafe owner's bill, if you paid (ui/parchi.ts, `cafeBill`). */
  bill: Parchi | null;
};

/** The words that go with the picture (and alone, where a picture can't be sent). */
export function shareWords(brought: Brought): string {
  const n = CHIT.filter((c) => errands.isDone(c.errand)).length;
  const cafe = brought.cafeOnTime === null ? "" : brought.cafeOnTime ? " Cafe se time pe nikla!" : " Cafe se late nikla, Mummy ne pakad liya.";
  return `Mummy ki chit: ${CHIT.length} mein se ${n} kaam.${cafe} Tum kitne kar paoge?`;
}

export function drawShareCard(brought: Brought): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d")!;
  /** Write `words` at the biggest size up to `size` that fits in `width`. */
  const write = (words: string, x: number, y: number, size: number, width: number, font: (px: number) => string) => {
    let px = size;
    g.font = font(px);
    while (g.measureText(words).width > width && px > 10) g.font = font(--px);
    g.fillText(words, x, y);
    return g.measureText(words).width;
  };
  const hand = (px: number) => `${px}px ${HAND}`;
  const serif = (px: number) => `italic ${px}px Georgia, "Times New Roman", serif`;
  const plain = (px: number) => `700 ${px}px "Helvetica Neue", Arial, sans-serif`;

  // the evening behind it: dark, warmer in the middle
  const glow = g.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H * 0.42, H * 0.75);
  glow.addColorStop(0, "#3a2a20");
  glow.addColorStop(1, "#0b0a10");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  // the game's name
  g.textAlign = "center";
  g.fillStyle = CREAM;
  write("Saturday, 5 Baje", W / 2, 118, 84, W - 160, serif);
  g.fillStyle = "#d9c8a8";
  write("Mummy ki chit, jaisi ghar pahunchi", W / 2, 176, 34, W - 200, hand);

  // --- her chit: ruled paper, a red margin, her lines in blue ballpoint, a green tick by each one done ---
  const rows = CHIT.length, rowH = 76, cw = 800, ch = rows * rowH + 96;
  g.save();
  g.translate(W / 2, 230 + ch / 2);
  g.rotate(-0.035);
  g.translate(-cw / 2, -ch / 2);
  g.shadowColor = "rgba(0, 0, 0, 0.55)";
  g.shadowBlur = 30;
  g.shadowOffsetY = 10;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, cw, ch);
  g.shadowColor = "transparent";
  g.strokeStyle = "rgba(90, 130, 190, 0.4)";
  g.lineWidth = 2;
  for (let k = 0; k <= rows; k++) {
    const y = 70 + k * rowH;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(cw, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(200, 60, 60, 0.55)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(96, 0);
  g.lineTo(96, ch);
  g.stroke();
  g.textAlign = "left";
  CHIT.forEach(({ errand, line }, k) => {
    const y = 70 + (k + 1) * rowH - 20, done = errands.isDone(errand);
    g.fillStyle = INK;
    g.globalAlpha = done ? 1 : 0.55;
    const wide = write(`${k + 1}. ${line}`, 116, y, 40, cw - 140, hand);
    if (done) {
      g.strokeStyle = "rgba(31, 58, 138, 0.6)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(112, y - 13);
      g.lineTo(120 + wide, y - 15);
      g.stroke();
      g.fillStyle = "#2f7a32";
      g.font = `700 58px ${HAND}`;
      g.fillText("✓", 30, y + 4);
    }
    g.globalAlpha = 1;
  });
  g.restore();

  // --- what it came to ---
  const n = CHIT.filter((c) => errands.isDone(c.errand)).length;
  g.textAlign = "center";
  g.fillStyle = CREAM;
  write(`${CHIT.length} mein se ${n} kaam`, W / 2, 905, 76, W - 200, hand);
  if (brought.cafeOnTime !== null) {
    g.fillStyle = brought.cafeOnTime ? "#b9d7a0" : "#f0b48c";
    write(brought.cafeOnTime ? "aur cafe se time pe nikla. Aaj suraj kahan se nikla hai?" : "aur cafe se late nikla. \"Rohan late aaya tha, Mummy…\"", W / 2, 962, 36, W - 160, hand);
  }

  // --- the slips collected on the way, in a fan along the bottom ---
  const slips: Parchi[] = [];
  if (brought.bill) slips.push(brought.bill);
  for (const { errand } of CHIT) if (errand !== "cafe" && errands.isDone(errand)) slips.push(PARCHIS[errand]);
  const sw = 190, sh = 170, step = Math.min(sw + 14, (W - 140 - sw) / Math.max(1, slips.length - 1));
  const x0 = W / 2 - ((slips.length - 1) * step) / 2;
  slips.forEach((slip, k) => {
    g.save();
    g.translate(x0 + k * step, 1105);
    g.rotate(((k % 2 ? 1 : -1) * (3 + (k % 3))) * 0.017);
    g.shadowColor = "rgba(0, 0, 0, 0.5)";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    g.fillStyle = "#f4efe2";
    g.fillRect(-sw / 2, -sh / 2, sw, sh);
    g.shadowColor = "transparent";
    g.fillStyle = "#8a2a2a";
    write(slip.shop.toUpperCase(), 0, -sh / 2 + 34, 17, sw - 20, plain);
    g.fillRect(-sw / 2 + 12, -sh / 2 + 44, sw - 24, 2);
    g.fillStyle = INK;
    write(slip.lines[0], 0, -6, 24, sw - 20, hand);
    write(slip.total, 0, 34, 28, sw - 20, hand);
    if (slip.stamp) {
      g.rotate(-0.22);
      g.strokeStyle = g.fillStyle = "rgba(150, 40, 60, 0.75)";
      g.lineWidth = 3;
      write(slip.stamp, 0, 74, 17, sw - 40, plain);
      const half = g.measureText(slip.stamp).width / 2 + 9;
      g.strokeRect(-half, 54, half * 2, 28);
    }
    g.restore();
  });

  // --- where to play it ---
  g.fillStyle = "#d9c8a8";
  write("Tum kitne kar paoge?", W / 2, 1262, 40, W - 200, hand);
  g.fillStyle = CREAM;
  write("saturday5baje.com", W / 2, 1312, 34, W - 200, plain);
  return canvas;
}

/** The picture as a file, ready to hand to the phone's share sheet (or to save). */
export function shareCardFile(brought: Brought): Promise<File | null> {
  return new Promise((done) => {
    try {
      drawShareCard(brought).toBlob((blob) => done(blob ? new File([blob], "mummy-ki-chit.png", { type: "image/png" }) : null), "image/png");
    } catch {
      done(null); // (no room for one more canvas on an old phone: the words still go)
    }
  });
}
