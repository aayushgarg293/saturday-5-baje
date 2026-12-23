/**
 * The T20 final's last over on MeToob (sites/metoob.ts): a little moving
 * picture, drawn fresh for every moment of the video. Seen from behind the
 * bowler, as cricket is on TV: he runs in, bowls, the batsman swings, and the
 * ball sails up over the stands while the crowd's cameras flash. Then again.
 *
 * It's drawn small (160 × 112) and shown stretched, so it's blocky like a
 * video squeezed down a dial-up line.
 */

const W = 160, H = 112;
/** Seconds for one ball, from the start of the run-up to the crowd settling. */
const BALL = 7;
/** Shirt and trouser blue, and the other side's yellow. */
const BLUE = "#3f7fd8", YELLOW = "#e8c63a";

/** A player, `tall` pixels high, standing on (x, y). */
function player(c: CanvasRenderingContext2D, x: number, y: number, tall: number, colour: string, stride = 0) {
  c.fillStyle = colour;
  c.fillRect(x - tall * 0.16, y - tall * 0.78, tall * 0.32, tall * 0.42); // the shirt
  c.fillRect(x - tall * 0.16 - stride, y - tall * 0.38, tall * 0.13, tall * 0.38); // the legs
  c.fillRect(x + tall * 0.03 + stride, y - tall * 0.38, tall * 0.13, tall * 0.38);
  c.fillStyle = "#c98f62";
  c.fillRect(x - tall * 0.1, y - tall, tall * 0.2, tall * 0.2); // the head
}

export function cricketVideo(): { canvas: HTMLCanvasElement; draw(seconds: number): void } {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  // the crowd: one dot each, the same every frame (they only flash)
  const crowd: [number, number, string][] = [];
  // (scattered by a little number-scrambler, the same each time: evenly stepped dots make stripes)
  let n = 7;
  const next = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let k = 0; k < 420; k++) crowd.push([Math.floor(next() * W), 2 + Math.floor(next() * 24), ["#d8b898", "#3b6fb6", "#f0f0f0", "#e0b43a", "#b04040"][k % 5]]);

  function draw(seconds: number) {
    const t = seconds % BALL;
    // the stands, and the crowd in them
    c.fillStyle = "#1f2a40";
    c.fillRect(0, 0, W, 30);
    for (const [x, y, colour] of crowd) {
      c.fillStyle = colour;
      c.fillRect(x, y, 2, 2);
    }
    // (cameras flashing: a few all the time, a storm of them once the ball's in the air)
    const flashes = t > 3.6 && t < 6 ? 14 : 2;
    c.fillStyle = "#fff";
    for (let k = 0; k < flashes; k++) {
      const n = Math.floor(seconds * 12) * 31 + k * 97;
      c.fillRect((n * 17) % W, 2 + ((n * 7) % 24), 3, 3);
    }
    // the boundary boards, then the outfield in mown stripes
    c.fillStyle = "#e8e8f0";
    c.fillRect(0, 28, W, 3);
    for (let k = 0; k < 9; k++) {
      c.fillStyle = k % 2 ? "#3f9440" : "#368638";
      c.fillRect(0, 31 + k * 9, W, 9);
    }
    // the pitch, narrowing away from you, and the stumps at each end
    c.fillStyle = "#c9b27a";
    c.beginPath();
    c.moveTo(72, 42);
    c.lineTo(88, 42);
    c.lineTo(104, H);
    c.lineTo(56, H);
    c.fill();
    c.fillStyle = "#f4f4f4";
    c.fillRect(78, 37, 1, 6);
    c.fillRect(80, 37, 1, 6);
    c.fillRect(82, 37, 1, 6);
    c.fillRect(74, 86, 2, 12);
    c.fillRect(79, 86, 2, 12);
    c.fillRect(84, 86, 2, 12);

    // the batsman at the far end (in blue): his bat swings as the ball reaches him
    const swing = t > 3.1 && t < 3.7 ? (t - 3.1) / 0.6 : t >= 3.7 ? 1 : 0;
    player(c, 75, 47, 12, BLUE);
    c.save();
    c.translate(73, 40);
    c.rotate(0.5 - swing * 2.6);
    c.fillStyle = "#e9d7a8";
    c.fillRect(-1, 0, 2, 9);
    c.restore();
    // the keeper behind the stumps, a fielder or two
    player(c, 82, 35, 8, YELLOW);
    player(c, 30, 52, 9, YELLOW);
    player(c, 132, 60, 10, YELLOW);

    // the bowler (in yellow): runs in from the bottom of the picture, lets go at the crease, follows through
    const run = Math.min(1, t / 2.6);
    const by = 126 - run * 36, tall = 30 - run * 8;
    if (t < 4.2) player(c, 92 - run * 6, by, tall, YELLOW, Math.sin(t * 14) * 2 * (t < 2.6 ? 1 : 0));

    // the ball: down the pitch, then off the bat, up and away over the stands
    c.fillStyle = "#fff";
    if (t >= 2.6 && t < 3.3) {
      const k = (t - 2.6) / 0.7;
      c.fillRect(86 - k * 8, 84 - k * 40, 3 - k, 3 - k);
    } else if (t >= 3.3 && t < 5.2) {
      const k = (t - 3.3) / 1.9;
      c.fillRect(78 - k * 46, 44 - Math.sin(k * 2.2) * 44, 2, 2);
    }

    // the broadcaster's score strip along the bottom
    c.fillStyle = "rgba(10, 16, 40, 0.85)";
    c.fillRect(0, H - 12, W, 12);
    c.fillStyle = "#fff";
    c.font = "bold 7px Arial, sans-serif";
    c.textAlign = "left";
    c.fillText(t > 3.9 && t < 6.4 ? "SIX!!!" : "IND 152/5  (19.3)", 4, H - 3);
    c.textAlign = "right";
    c.fillStyle = "#ffd23f";
    c.fillText("T20 FINAL", W - 4, H - 3);
  }
  draw(0);
  return { canvas, draw };
}
