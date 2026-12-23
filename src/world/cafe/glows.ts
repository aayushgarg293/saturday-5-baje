import * as THREE from "three";
import { PLINTH_H } from "../buildings/shop";
import { flat, glow } from "../../render/toon";
import { BOOTH, BOOTHS, HALL, STAIR, YOUR_BOOTH } from "./plan";

/**
 * Light that's drawn, not real, in the cafe (as the street's lamps are:
 * world/evening.ts): real lights are costly, and these are many and small.
 *
 *   the screens      each CRT that's on throws a little blue-white light on
 *                    its own desk and the partitions either side
 *   the stair bulb   a bare bulb hanging halfway up the stairwell, its warm
 *                    light on both walls and the steps (it was a dark grey
 *                    tunnel without it)
 *
 * Each patch of light is a round shape that ADDS to what's behind it,
 * brightest in the middle and fading to nothing at its edge. All of them
 * together are one mesh: one draw call.
 *
 * In the cafe BUILDING's frame, like everything in world/cafe/.
 */

/** A screen's light on its desk and on its partitions (red, green, blue: how much is added). */
const SCREEN = { desk: [0.2, 0.28, 0.42], side: [0.17, 0.25, 0.4] };
/**
 * The booths whose screens are on: the five with a customer (people/cafePeople.ts) and yours, waiting at
 * its welcome screen (YOUR_BOOTH). The rest are switched off, and throw no light.
 */
const SCREENS_ON = [1, 3, 5, 7, 12, YOUR_BOOTH];
/** The bulb in the stairwell: how far along the stair (z), how far above the steps, its light on the walls and steps, and its own halo. */
const BULB = { z: -4.2, above: 2.3, wall: [0.36, 0.26, 0.12], steps: [0.3, 0.22, 0.1], halo: [0.6, 0.45, 0.22] };

/** How high the stair is at `z` (as world/buildings/cafe.ts builds it: from the plinth at the door to the hall's floor). */
const FRONT = -1.1;
const stairAt = (z: number) => PLINTH_H + ((FRONT - z) / (FRONT - STAIR.top)) * (HALL.floor - PLINTH_H);

export function buildGlows(): THREE.Group {
  const group = new THREE.Group();
  group.name = "cafeGlows";
  const positions: number[] = [], colours: number[] = [];
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /**
   * A round patch of light at `centre`, reaching `a` one way and `b` the other (two arms at right angles,
   * lying in the surface it falls on). Three rings: the middle at full `colour`, halfway out at a third, the
   * edge at nothing, so it fades softly.
   */
  const patch = (centre: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, colour: number[]) => {
    const N = 14;
    const at = (k: number, r: number) => centre.clone().addScaledVector(a, Math.cos((k / N) * Math.PI * 2) * r).addScaledVector(b, Math.sin((k / N) * Math.PI * 2) * r);
    const put = (p: THREE.Vector3, level: number) => {
      positions.push(p.x, p.y, p.z);
      colours.push(colour[0] * level, colour[1] * level, colour[2] * level);
    };
    for (let k = 0; k < N; k++) {
      // the middle to the half-way ring…
      put(centre, 1);
      put(at(k, 0.5), 0.33);
      put(at(k + 1, 0.5), 0.33);
      // …and the half-way ring to the edge
      put(at(k, 0.5), 0.33);
      put(at(k, 1), 0);
      put(at(k + 1, 1), 0);
      put(at(k, 0.5), 0.33);
      put(at(k + 1, 1), 0);
      put(at(k + 1, 0.5), 0.33);
    }
  };

  // --- the screens: on each desk, and on the partition either side ---------------------------------
  const up = v(0, 1, 0);
  for (const b of BOOTHS.filter((x) => SCREENS_ON.includes(x.n))) {
    const forward = v(Math.sin(b.turn), 0, Math.cos(b.turn)), sideways = v(Math.cos(b.turn), 0, -Math.sin(b.turn));
    const chair = v(b.x, HALL.floor, b.z);
    const at = (u: number, y: number, along: number) => chair.clone().addScaledVector(sideways, u).addScaledVector(forward, along).setY(HALL.floor + y);
    patch(at(0, BOOTH.deskTop + 0.035, BOOTH.chairBack + 0.3), sideways.clone().multiplyScalar(0.58), forward.clone().multiplyScalar(0.34), SCREEN.desk);
    for (const side of [-1, 1]) {
      patch(at(side * (BOOTH.width / 2 - 0.035), 1.02, BOOTH.chairBack + 0.34), forward.clone().multiplyScalar(0.5), up.clone().multiplyScalar(0.42), SCREEN.side);
    }
  }

  // --- the stairwell's bulb: its halo, and its light on the two walls and the steps -------------------
  const mid = (STAIR.x0 + STAIR.x1) / 2, bulbY = stairAt(BULB.z) + BULB.above;
  patch(v(mid, bulbY, BULB.z), v(0.42, 0, 0), v(0, 0.42, 0), BULB.halo);
  // (the left wall stops at the hall's floor: above it the stairwell is open to the room, so its patch sits lower)
  patch(v(STAIR.x0 + 0.02, Math.min(bulbY - 0.9, HALL.floor - 1.5), BULB.z), v(0, 0, 2.4), v(0, 1.35, 0), BULB.wall);
  patch(v(STAIR.x1 - 0.03, bulbY - 0.5, BULB.z), v(0, 0, 2.8), v(0, 1.9, 0), BULB.wall);
  // (on the steps: a patch tipped to the stair's slope, just above their edges)
  const slope = v(0, stairAt(BULB.z - 1) - stairAt(BULB.z), -1).normalize();
  patch(v(mid, stairAt(BULB.z) + 0.2, BULB.z), v(0.56, 0, 0), slope.multiplyScalar(2.6), BULB.steps);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  const material = glow(null);
  material.vertexColors = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "cafeGlow";
  group.add(mesh);

  // the bulb itself, on its wire (drawn bright, whatever the light: it IS the light)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), flat(0xffe6ad));
  bulb.position.set(mid, bulbY, BULB.z);
  const wire = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.9, 0.008), flat(0x2a2623));
  wire.position.set(mid, bulbY + 0.5, BULB.z);
  group.add(bulb, wire);
  return group;
}
