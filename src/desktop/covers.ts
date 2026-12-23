/**
 * The album covers on SongzPK (sites/songz.ts), painted in code like the
 * photos (photos.ts): each made-up film gets its own small poster, a simple
 * picture and its name, a bit soft and over-coloured as those thumbnails were.
 *
 * `coverUrl(name)` gives a cover to use as an image's address (painted once,
 * then kept). A name without its own painter gets a plain one with its name.
 */

const W = 140, H = 190;
const cache = new Map<string, string>();

type Painter = (c: CanvasRenderingContext2D) => void;

/** A sky (or any backdrop) fading from one colour at the top to another at the bottom. */
function fade(c: CanvasRenderingContext2D, top: string, bottom: string, y0 = 0, y1 = H) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(0, y0, W, y1 - y0);
}

/** The film's name across the cover, a line for each part, with a dark edge so it reads over anything. */
function title(c: CanvasRenderingContext2D, lines: string[], y: number, font: string, colour: string, size = 19) {
  c.font = `${font} ${size}px Georgia, serif`;
  c.textAlign = "center";
  c.lineJoin = "round";
  lines.forEach((line, k) => {
    c.strokeStyle = "rgba(0, 0, 0, 0.65)";
    c.lineWidth = 4;
    c.strokeText(line, W / 2, y + k * (size + 3));
    c.fillStyle = colour;
    c.fillText(line, W / 2, y + k * (size + 3));
  });
}

/** A standing figure in silhouette: a head, shoulders, a body down to the ground. */
function figure(c: CanvasRenderingContext2D, x: number, ground: number, tall: number, colour: string, skirt = false) {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, ground - tall, tall * 0.13, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - tall * 0.17, ground - tall * 0.82);
  c.lineTo(x + tall * 0.17, ground - tall * 0.82);
  c.lineTo(x + tall * (skirt ? 0.26 : 0.12), ground);
  c.lineTo(x - tall * (skirt ? 0.26 : 0.12), ground);
  c.fill();
}

const PAINTERS: Record<string, Painter> = {
  /** Two people on a platform at sunset, a train standing behind them. */
  "Jab We Mate"(c) {
    fade(c, "#ff9a6a", "#ffd9a0", 0, 120);
    c.fillStyle = "#fff3c4"; // the sun, low
    c.beginPath();
    c.arc(98, 92, 22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#6b2c4a"; // the train: a long coach with lit windows
    c.fillRect(0, 96, W, 40);
    c.fillStyle = "#ffd76a";
    for (let x = 8; x < W; x += 22) c.fillRect(x, 104, 13, 11);
    c.fillStyle = "#3a1a2a"; // the platform
    c.fillRect(0, 136, W, H);
    figure(c, 52, 166, 44, "#1c0d16");
    figure(c, 76, 166, 40, "#1c0d16", true);
    title(c, ["Jab We", "Mate"], 28, "italic bold", "#fff", 21);
  },
  /** A motorbike in a streak of red light. */
  "Dhoom Dhaam 2"(c) {
    fade(c, "#0c0c12", "#2a0a0a");
    c.fillStyle = "#d10000";
    for (let k = 0; k < 5; k++) c.fillRect(-10, 96 + k * 13, W + 20, 3 + (k % 2) * 3);
    c.fillStyle = "#111"; // the bike: two wheels, a low body, the rider bent over it
    for (const x of [42, 100]) {
      c.beginPath();
      c.arc(x, 148, 15, 0, Math.PI * 2);
      c.fill();
    }
    c.beginPath();
    c.moveTo(36, 140);
    c.lineTo(70, 116);
    c.lineTo(104, 122);
    c.lineTo(108, 142);
    c.fill();
    c.beginPath();
    c.arc(80, 108, 8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#ffb000";
    c.lineWidth = 2;
    for (const x of [42, 100]) {
      c.beginPath();
      c.arc(x, 148, 15, 0, Math.PI * 2);
      c.stroke();
    }
    title(c, ["DHOOM", "DHAAM 2"], 34, "italic bold", "#ffcc00", 22);
  },
  /** A guitar under stage lights. */
  "Rock Onn!!"(c) {
    fade(c, "#1a1030", "#3a1a5a");
    for (const [x, colour] of [[20, "rgba(255, 90, 200, 0.35)"], [70, "rgba(120, 160, 255, 0.35)"], [120, "rgba(255, 220, 90, 0.3)"]] as const) {
      c.fillStyle = colour; // a beam from the top, widening
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x - 34, H);
      c.lineTo(x + 34, H);
      c.fill();
    }
    c.save();
    c.translate(70, 128);
    c.rotate(-0.5);
    c.fillStyle = "#0c0814"; // the guitar: its neck, then the two rounds of its body
    c.fillRect(-4, -84, 8, 70);
    c.beginPath();
    c.ellipse(0, 4, 20, 24, 0, 0, Math.PI * 2);
    c.ellipse(0, -22, 14, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#f0c040";
    c.beginPath();
    c.arc(0, 2, 6, 0, Math.PI * 2);
    c.fill();
    c.restore();
    title(c, ["ROCK", "ONN!!"], 30, "bold", "#fff", 24);
  },
  /** Four round faces going round and round. */
  "Gollmaal"(c) {
    c.fillStyle = "#ffd23f";
    c.fillRect(0, 0, W, H);
    c.strokeStyle = "#f08a1c";
    c.lineWidth = 6;
    for (let r = 14; r < 130; r += 18) {
      c.beginPath();
      c.arc(70, 122, r, 0, Math.PI * 2);
      c.stroke();
    }
    ["#e53935", "#1e88e5", "#43a047", "#8e24aa"].forEach((colour, k) => {
      const a = (k / 4) * Math.PI * 2 + 0.6, x = 70 + Math.cos(a) * 36, y = 122 + Math.sin(a) * 36;
      c.fillStyle = colour;
      c.beginPath();
      c.arc(x, y, 15, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fff"; // wide eyes
      c.fillRect(x - 7, y - 5, 5, 5);
      c.fillRect(x + 2, y - 5, 5, 5);
      c.fillRect(x - 5, y + 4, 10, 3);
    });
    title(c, ["GOLLMAAL"], 38, "bold", "#c62828", 22);
  },
  /** Kites over a mustard field. */
  "Rang De Basant"(c) {
    fade(c, "#ffb347", "#ffe9a8", 0, 130);
    c.fillStyle = "#e0a800";
    c.fillRect(0, 130, W, H);
    c.fillStyle = "#4a7a1c";
    for (let x = 0; x < W; x += 6) c.fillRect(x, 130 + ((x * 7) % 9), 2, 60);
    for (const [x, y, colour] of [[36, 86, "#e53935"], [92, 70, "#2e7d32"], [116, 104, "#fff"]] as const) {
      c.fillStyle = colour; // a kite: a diamond, and its string going down
      c.beginPath();
      c.moveTo(x, y - 14);
      c.lineTo(x + 11, y);
      c.lineTo(x, y + 14);
      c.lineTo(x - 11, y);
      c.fill();
      c.strokeStyle = "rgba(60, 40, 20, 0.6)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y + 14);
      c.lineTo(x - 18, 150);
      c.stroke();
    }
    title(c, ["Rang De", "Basant"], 28, "italic bold", "#fff", 20);
  },
  /** Two balloons getting away into a blue sky. */
  "Jaane Tu Ya Jaane Main"(c) {
    fade(c, "#6ec3f4", "#d8f1ff");
    c.fillStyle = "rgba(255, 255, 255, 0.8)";
    for (const [x, y, r] of [[30, 150, 22], [56, 158, 18], [108, 140, 20]]) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    for (const [x, y, colour] of [[58, 104, "#e53935"], [86, 92, "#fdd835"]] as const) {
      c.strokeStyle = "rgba(60, 60, 80, 0.7)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y + 18);
      c.lineTo(72, 170);
      c.stroke();
      c.fillStyle = colour;
      c.beginPath();
      c.ellipse(x, y, 14, 18, 0, 0, Math.PI * 2);
      c.fill();
    }
    title(c, ["Jaane Tu", "Ya Jaane Main"], 26, "italic bold", "#fff", 16);
  },
};

/** The painted cover as an image address. */
export function coverUrl(name: string): string {
  const hit = cache.get(name);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const paint = PAINTERS[name];
  if (paint) paint(c);
  else {
    fade(c, "#2b2b4a", "#7a5cff");
    title(c, name.split(" "), 60, "bold", "#fff", 18);
  }
  // the site's own stamp across the bottom corner, as on every picture it hosted
  c.font = "bold 9px Verdana, sans-serif";
  c.textAlign = "right";
  c.fillStyle = "rgba(255, 255, 255, 0.75)";
  c.fillText("SongzPK.com", W - 4, H - 5);
  const url = canvas.toDataURL("image/jpeg", 0.7); // (a rough JPEG: soft and a little blocky, as they were)
  cache.set(name, url);
  return url;
}
