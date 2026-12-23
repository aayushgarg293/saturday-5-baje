import { makeRng } from "../core/rng";
import type { Parts } from "./kit";
import { ROAD_WIDTH, STREET_LENGTH, pointAt } from "./layout";
import { fan } from "./roadPatches";

/**
 * What a day leaves on the road, so it isn't one clean grey strip:
 *
 *   dust     blown in from the unpaved edges, lying along both sides of the
 *            tar in long uneven drifts
 *   wet      a dark patch here and there by the edge, where someone has
 *            thrown out a bucket
 *
 * (Not more mended patches: world/roadPatches.ts keeps those few, as the
 * owner asked. And no litter: the owner had the scraps of paper taken off,
 * 23 Dec 2026: they read as blank pages lying about.) All flat, added to the ground's own mesh (world/street.ts,
 * `buildGround`): no extra draw calls. Its own random numbers, so nothing
 * else on the street moves.
 */

/** Dust lying on tar (between the two colours), and a wet patch. */
const DUST = 0xb09d82, WET = 0x5f5953;
/** Heights above the road (which is 1 cm up; the patches are at 1.6 cm), so nothing flickers against anything. */
const LIFT = { dust: 0.019, wet: 0.021 };

export function addRoadWear(parts: Parts) {
  const rng = makeRng(7373);
  const half = ROAD_WIDTH / 2;

  for (const side of [-1, 1]) {
    // --- dust: drift after drift down this side, each a few metres long, widest in its middle ---
    let s = rng.range(2, 8);
    while (s < STREET_LENGTH - 4) {
      const length = rng.range(4, 12), widest = rng.range(0.4, 1.0);
      const steps = Math.ceil(length);
      const width = (k: number) => Math.sin((k / steps) * Math.PI) * widest * (0.75 + 0.25 * Math.sin(k * 2.1));
      for (let k = 0; k < steps; k++) {
        const a = s + (k / steps) * length, b = s + ((k + 1) / steps) * length;
        parts.add(fan([pointAt(a, side * half), pointAt(b, side * half), pointAt(b, side * (half - width(k + 1))), pointAt(a, side * (half - width(k)))], LIFT.dust), 0, 0, 0, DUST);
      }
      s += length + rng.range(1.5, 7);
    }
  }

  // --- wet patches: a few, by one edge or the other, a splash's uneven shape ---
  let s = rng.range(20, 40);
  while (s < STREET_LENGTH - 10) {
    const side = rng.next() < 0.5 ? -1 : 1, offset = side * (half - rng.range(0.7, 1.3));
    const corners = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      corners.push(pointAt(s + Math.cos(a) * rng.range(0.55, 1.0), offset + Math.sin(a) * rng.range(0.35, 0.6)));
    }
    parts.add(fan(corners, LIFT.wet), 0, 0, 0, WET);
    s += rng.range(28, 48);
  }
}
