import * as THREE from "three";
import { CricketGame } from "./activities/cricket";
import { Haircut } from "./activities/haircut";
import { ChaiTapri } from "./activities/chai";
import { JalebiStall } from "./activities/jalebi";
import { KachoriStall } from "./activities/kachori";
import { PaniPuri } from "./activities/paniPuri";
import { Bed } from "./audio/bed";
import { CafeSounds } from "./audio/cafe";
import { AudioEngine } from "./audio/engine";
import { Radio } from "./audio/radio";
import { StreetSounds } from "./audio/street";
import { GameClock } from "./core/clock";
import { storySoFar } from "./core/storySoFar";
import { cue } from "./core/cues";
import { Input } from "./core/input";
import { Player } from "./core/player";
import { makeRng } from "./core/rng";
import { Seat } from "./core/seat";
import { timeOfDay } from "./core/timeOfDay";
import { charge } from "./desktop/cafeTimer";
import { Desktop } from "./desktop/desktop";
import { buildCafePeople } from "./people/cafePeople";
import { lookAt } from "./render/daylight";
import { addLights } from "./render/lights";
import { PAL } from "./render/palette";
import { Pipeline } from "./render/post";
import { createRenderer, fitToWindow } from "./render/renderer";
import { letGoOfShapes, reloadIfChipForgets } from "./render/memory";
import { playEnding } from "./ui/ending";
import { frontDrawn, frontIsUp, frontReady, frontResuming, openFront } from "./ui/front";
import { buildTownMap } from "./ui/townMap";
import { buildTouchControls } from "./ui/touchControls";
import { touchFirst } from "./core/device";
import { say } from "./ui/caption";
import { cafeBill, showParchi } from "./ui/parchi";
import { quality } from "./core/quality";
import { buildTownWalkers } from "./people/townWalkers";
import { buildTownTraffic } from "./world/townTraffic";
import { buildBusArrival } from "./world/busArrival";
import { buildRailway } from "./world/railway";
import { TrainSounds } from "./audio/train";
import { playRecordingSoon, prepareRecordings } from "./audio/recordings";
import { buildDinnerTime } from "./world/dinnerTime";
import { CHIT, type Errand, errands } from "./core/errands";
import { passersby } from "./core/passersby";
import { chitIsOut, hideChit, toggleChit } from "./ui/chit";
import { mummyCallsAfterYou, mummyHasCalled } from "./activities/leavingHome";
import { type Saved, clearSave, readSave, writeSave } from "./core/save";
import { townState } from "./core/townState";
import { buildErrands } from "./activities/errands";
import { CAFE_BY, buildComingHome } from "./activities/comingHome";
import { onPromptTap, showPrompt } from "./ui/prompt";
import { buildAreas } from "./world/areas";
import { buildBackdrop } from "./world/backdrop";
import { buildEvening } from "./world/evening";
import { buildFans } from "./world/fans";
import { buildLaundry } from "./world/laundry";
import { buildNameplates } from "./world/nameplates";
import { buildWallArt } from "./world/wallArt";
import { buildLabels } from "./world/props/labels";
import { HALL, PAY_SPOT, STAIR, STAIR_TOP, YOUR_BOOTH, yourSeat } from "./world/cafe/plan";
import { buildOwnerScreen } from "./world/cafe/ownerScreen";
import { pcoSigns } from "./world/cafe/pco";
import { buildRoom } from "./world/cafe/room";
import { buildYourScreen } from "./world/cafe/yourScreen";
import { buildLife } from "./world/life";
import { buildSigns } from "./world/signs";
import { buildSky } from "./world/sky";
import { pointAt } from "./world/layout";
import { buildStreet } from "./world/street";
import { buildWires } from "./world/wires";

/**
 * Entry point: builds the scene, then runs the frame loop.
 *
 * Every frame: read input → move the player → move the shadow area with
 * them → draw. Everything else lives in its own file; this one only connects
 * the pieces.
 */

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const startScreen = document.querySelector<HTMLDivElement>("#start")!;

// The last load on this phone died halfway (index.html): the shutter says so, with a button to try again.
// So nothing below runs: the game stops here, rather than die halfway again.
if (document.documentElement.classList.contains("load-failed")) await new Promise(() => {});
// (dev: count every canvas painted from here on, for `__memory()`: dev/memory.ts)
if (import.meta.env.DEV) (await import("./dev/memory")).trackCanvases();
// The front page, drawn before the town is built: building takes a few seconds and nothing can be drawn
// meanwhile, so a phone showed a blank screen all that time.
await frontDrawn();

// --- the 3D world ------------------------------------------------------------
const renderer = createRenderer(canvas);
reloadIfChipForgets(canvas); // (a phone keeps no copies of its own to send again: render/memory.ts)
const scene = new THREE.Scene();
// Distance haze: things fade into the warm dusty air from 45 m to 240 m away (a little nearer on a phone:
// core/quality.ts). Its colour matches the sky's horizon, so the far end of the street melts into it.
scene.fog = new THREE.Fog(PAL.haze, quality.haze.near, quality.haze.far);

// 65° field of view: wide enough to feel present, without fish-eye stretching.
// Draws up to 1200 m away, so the far hills (700 m) aren't cut off.
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 1200);
fitToWindow(renderer, camera);

const lights = addLights(scene);
const street = buildStreet();
const wires = buildWires();
const sky = buildSky();
const backdrop = buildBackdrop();
const life = buildLife(street.people, [...street.colliders, ...wires.colliders]);
const cafeRoom = buildRoom(street.cafeFrame);
const cafePeople = buildCafePeople(street.cafeFrame, makeRng(2007));
const yourScreen = buildYourScreen(street.cafeFrame);
scene.add(cafeRoom.group, cafePeople.group, yourScreen.mesh);
const ownerScreen = buildOwnerScreen(street.cafeFrame); // (the cafe software on the owner's CRT)
scene.add(ownerScreen.mesh);
const signs = buildSigns([...street.signs, ...life.signs, ...wires.signs, ...pcoSigns(street.cafeFrame), ...street.townSigns]);
scene.add(sky.group, street.group, life.group, signs, wires.group, backdrop.group);

// only drawing what's near (world/areas.ts): each part of the town shown only within reach of it. Sorted
// once, by where things are: the buildings, their signs, the people (the crowd's groups), the animals
const areas = buildAreas();
areas.assign([...street.group.children, ...signs.children]);
for (const child of life.group.children) {
  if (child.name === "crowd") areas.assign(child.children);
  // (the stalls and parked vehicles, their plates, the moving traffic and the walkers are each one thing
  // spread along the bazaar: they go with it)
  else if (child.position.lengthSq() === 0) areas.add("bazaar", child);
  else areas.assign([child]);
}
areas.add("bazaar", wires.group); // (the bazaar's poles and wires, one mesh)

// people walking along the town's other roads (people/townWalkers.ts), each road's with its part of the town
const townWalkers = buildTownWalkers([...street.colliders, ...wires.colliders, ...life.colliders]);
for (const { area, group } of townWalkers.groups) {
  scene.add(group);
  areas.add(area, group);
}
// and a few vehicles going round the town (world/townTraffic.ts): drawn wherever they are
const townTraffic = buildTownTraffic();
scene.add(townTraffic.group);
// the highway out to Jaipur, and the 6:30 bus that comes in along it (world/busArrival.ts)
const busArrival = buildBusArrival();
scene.add(busArrival.group);
areas.add("bus stand", busArrival.group);
// the trains at the station, and the level crossing's barriers (world/railway.ts)
const railway = buildRailway();
scene.add(railway.group);
areas.add("station", railway.group);

// What's along the buildings but drawn apart from them: built one batch per part of the town, so each is
// shown and hidden with its buildings (one batch for the whole town, the washing hung in the air while
// its building was hidden).
// (the washing, the fans and the lights make random choices as they go, and the nameplates and wall
// paintings are dealt out in turn: each batch is built from the whole list, keeping only its own, so
// every one comes out as it always did)
const allLamps = [...street.lamps, ...life.lamps, ...wires.lamps];
const evenings = areas.split(allLamps, (l) => l.position).map(([area, lamps]) => {
  const mine = new Set(lamps);
  const e = buildEvening(allLamps, (l) => mine.has(l)); // (the lights that come on at dusk)
  scene.add(e.group);
  areas.add(area, e.group);
  return e;
});
for (const [area, murals] of areas.split(street.murals, (m) => m.position)) {
  const mine = new Set(murals);
  const mesh = buildWallArt(street.murals, (m) => mine.has(m)); // (painted ads, warnings and chalk by the galis)
  if (mesh) { scene.add(mesh); areas.add(area, mesh); }
}
for (const [area, spots] of areas.split(street.labels, (l) => l.position)) {
  const mesh = buildLabels(spots); // (the shops' goods, printed)
  if (mesh) { scene.add(mesh); areas.add(area, mesh); }
}
for (const [area, plates] of areas.split(street.plates, (pl) => pl.position)) {
  const mine = new Set(plates);
  const mesh = buildNameplates(street.plates, (pl) => mine.has(pl)); // (the houses' nameplates and blessings)
  if (mesh) { scene.add(mesh); areas.add(area, mesh); }
}
const shopFans = areas.split(street.fans, (f) => f.position).map(([area, fans]) => {
  const mine = new Set(fans);
  const f = buildFans(street.fans, (fan) => mine.has(fan)); // (the shops' ceiling fans, turning)
  scene.add(f.mesh);
  areas.add(area, f.mesh);
  return f;
});
const laundry = areas.split(street.lines, (line) => line.a).map(([area, lines]) => {
  const mine = new Set(lines);
  const l = buildLaundry(street.lines, (line) => mine.has(line)); // (washing on the balconies and roofs, swaying, and the roof lines)
  scene.add(l.group);
  areas.add(area, l.group);
  return l;
});

// --- the player ----------------------------------------------------------------
const input = new Input(canvas);
const player = new Player(camera, input, [...street.colliders, ...wires.colliders, ...life.colliders, ...townWalkers.colliders, ...townTraffic.colliders, ...busArrival.colliders, ...railway.colliders], street.floors);
player.place(street.spawn.x, street.spawn.z, street.spawn.yaw);

// --- your seat, your computer, the time ------------------------------------------------
const gameClock = new GameClock();
const seat = new Seat(camera, player, input, yourSeat(street.cafeFrame));
// eating pani puri at the golgappa cart (activities/paniPuri.ts)
const paniPuri = new PaniPuri(camera, player, input, life.golgappa, scene);
// a kachori at the first stall, a chai at the tapri, jalebis weighed out hot (activities/kachori.ts, chai.ts, jalebi.ts)
const stalls = [
  new KachoriStall(camera, player, input, life.kachori, scene),
  new ChaiTapri(camera, player, input, life.chaiwala, scene),
  new JalebiStall(camera, player, input, life.jalebi, scene),
];
// a haircut at the saloon (activities/haircut.ts)
const haircut = new Haircut(camera, player, input, life.saloon.you);
// batting with the kids in the gali (activities/cricket.ts)
const cricket = new CricketGame(camera, player, input, life.cricket, scene);
// Mummy's errands: the dry cleaner, the chemist, the typist, the conductor (activities/errands.ts)
const errandRun = buildErrands(street, player.pos);
const townMap = buildTownMap(errandRun.places, street.homeDoor);
// After 6:40, now and then a pressure cooker whistles in a house near you (world/dinnerTime.ts)
const dinnerTime = buildDinnerTime(street.houseFronts);
scene.add(errandRun.group, errandRun.handed);
areas.add("bazaar", errandRun.group);
seat.onSit = () => {
  // the first time you sit down, the computer dials up (and every time, it's connected after; not after logging off)
  if (loggedOff) return;
  yourScreen.connect();
  if (!connected) {
    cue("modem", seat.spots.screen);
    sessionStart = gameClock.minutes; // (the cafe's timer starts)
  }
  connected = true;
};
let connected = false;
/** When your time at the computer began (game minutes), for the cafe's timer. */
let sessionStart = 0;
/** Logged off: the computer's done with (it won't connect again), and how long you used it. */
let loggedOff = false;
let visitMinutes = 0;
/** Up in the cafe (the only place above the street): where T can look at the clock. */
const inCafe = () => player.pos.y > 4;

// --- paying the owner ---------------------------------------------------------------------
// After Log Off, walk to the counter: [E] pays. Until you've paid, he won't let
// you go down the stairs (once you've used a computer, that is).
let paid = false;
const toCafe = street.cafeFrame.clone().invert();
/** Where the player is in the cafe's own frame (plan.ts's numbers). */
const cafeLocal = new THREE.Vector3();
const whereInCafe = () => cafeLocal.copy(player.pos).applyMatrix4(toCafe);
const atCounter = () => {
  const p = whereInCafe();
  return inCafe() && !seat.seated && Math.hypot(p.x - PAY_SPOT.x, p.z - PAY_SPOT.z) < 1.1;
};
const canPay = () => loggedOff && !paid && atCounter();
function pay() {
  paid = true;
  errands.markDone("cafe"); // (the chit's first line)
  errands.cafeLeftAt = gameClock.minutes; // (was it by 6, as she said? She'll ask at the door)
  cafePeople.pay(charge(visitMinutes));
  // his bill, torn off the book, a moment after he's said the amount (ui/parchi.ts)
  window.setTimeout(() => showParchi(cafeBill(YOUR_BOOTH, visitMinutes, charge(visitMinutes)), 7), 1500);
}
/**
 * Back on the street after the cafe with the chit untouched: a word, once, that the errands are still there
 * (a player who walks straight home meets "Ek bhi kaam nahi kiya?" and never finds the rest of the town).
 */
let remindedOfChit = false;
function remindOfTheChit() {
  if (remindedOfChit || !paid || inCafe() || player.pos.y > 0.5) return;
  remindedOfChit = true;
  const left = CHIT.filter((c) => c.errand !== "cafe" && !errands.isDone(c.errand)).length;
  if (left > 0) say("", `Mummy ki chit mein abhi ${left} kaam baaki hain… ${touchFirst ? "📝 dabao" : "[Tab] dabao"}`, 6);
}
/** Leaving without paying: back to the top of the stairs, and he calls out (not too often). */
let lastCallOut = -99;
function stopAtTheStairs() {
  if (!connected || paid) return;
  const p = whereInCafe();
  const onStair = p.x > STAIR.x0 - 0.1 && p.x < STAIR.x1 + 0.1 && p.z > STAIR.top + 0.25 && player.pos.y < HALL.floor - 0.1;
  if (!onStair) return;
  const top = new THREE.Vector3(STAIR_TOP.x, HALL.floor, STAIR_TOP.z).applyMatrix4(street.cafeFrame);
  const counter = new THREE.Vector3(PAY_SPOT.x, HALL.floor, PAY_SPOT.z).applyMatrix4(street.cafeFrame);
  player.place(top.x, top.z, Math.atan2(-(counter.x - top.x), -(counter.z - top.z)), 0, top.y);
  if (time - lastCallOut > 4) {
    lastCallOut = time;
    cafePeople.callOut(loggedOff ? "Oye! Paise?" : "Oye! Log off karke, paise de ke jao!");
  }
}

// --- home: the end ------------------------------------------------------------------------
// Once you've been to the cafe, or done any of Mummy's errands, home's door is open as you come up to
// it, and she's in it (activities/comingHome.ts). E: a few words with her, then you go in: the screen
// and the sound fade, and the title card comes up, with her chit as you brought it home.
let ended = false;
const comingHome = buildComingHome(street.homeDoorFrame, player.pos);
scene.add(comingHome.lamp);
scene.add(comingHome.group); // (not in an area: it shows and hides itself, and it's only a door and her)
const canGoHome = () => !ended && !player.frozen && comingHome.canGoIn();
function goHome() {
  player.frozen = true; // (standing at the door while you two talk)
  comingHome.goIn(() => {
    ended = true;
    hideChit();
    audio.fadeOut(4);
    clearSave(); // (the walk's done: next time, a new Saturday)
    playEnding(
      {
        cafeOnTime: errands.cafeLeftAt === null ? null : errands.cafeLeftAt <= CAFE_BY,
        bill: paid ? cafeBill(YOUR_BOOTH, visitMinutes, charge(visitMinutes)) : null,
      },
      desktop.kit.tasks.isDone("priyaAsked"),
    );
    input.unlock();
  });
}

// --- sound ----------------------------------------------------------------------
// Browsers only allow sound after a click, so it starts with the first click.
const audio = new AudioEngine();
let bed: Bed | null = null;
let radio: Radio | null = null;
let saloonRadio: Radio | null = null; // (the same station, on the saloon's mirror ledge)
let streetSounds: StreetSounds | null = null;
let trainSounds: TrainSounds | null = null;
let cafeSounds: CafeSounds | null = null;
audio.onStart((ctx) => {
  prepareRecordings(ctx); // (the few real recordings: audio/recordings.ts)
  bed = new Bed(audio, ctx);
  radio = new Radio(audio, ctx, life.radioAt);
  saloonRadio = new Radio(audio, ctx, life.saloon.you.radio);
  streetSounds = new StreetSounds(audio, ctx);
  trainSounds = new TrainSounds(audio, ctx);
  cafeSounds = new CafeSounds(audio, ctx, street.cafeFrame);
});
// --- the computer's desktop ---------------------------------------------------------
// Seated and connected, a click leans you in; once close, the desktop takes
// over the view and the mouse is set free to use it. Esc leans you back.
const desktop = new Desktop(audio);
desktop.yaaho.onTime = (minutes) => gameClock.advanceTo(minutes);
storySoFar.isDone = (task) => desktop.kit.tasks.isDone(task); // (Priya remembers, when you meet her: people/tuition.ts)
seat.onLeanIn = () => {
  hideChit();
  desktop.show();
  input.unlock();
};
desktop.onLeave = (byClick) => {
  desktop.hide();
  seat.leanBack();
  // The mouse goes back to turning your head. Browsers only allow capturing
  // it on a click, not a key: after Esc, your next click does it (below).
  if (byClick) input.lock();
};
// Log Off: your time here is over. The computer goes back to its welcome screen
// (for the next customer), you lean back, and the cafe's timer stops: that's
// your bill (paying at the counter: phase 9).
desktop.onLogOff = () => {
  loggedOff = true;
  visitMinutes = gameClock.minutes - sessionStart;
  desktop.reset();
  desktop.hide();
  seat.leanBack();
  yourScreen.logOff();
  input.lock(); // (may be refused, after the wait: then a click on the view does it)
};
/** A click in the game (a quick tap on a phone): eat, swing, or lean in to the computer. */
function clickInGame() {
  if (input.locked && paniPuri.active) paniPuri.click();
  for (const stall of stalls) if (input.locked && stall.active) stall.click();
  if (input.locked && cricket.active) cricket.click();
  if (input.locked && seat.seated && yourScreen.ready()) seat.leanIn();
}
if (!touchFirst) document.addEventListener("mousedown", clickInGame);
// On a phone: the thumbs' controls (ui/touchControls.ts), and the prompt's buttons stand for keys (ui/prompt.ts)
const touchControls = buildTouchControls(input, clickInGame);
const KEY_CODES: Record<string, string> = { E: "KeyE", F: "KeyF", Q: "KeyQ", T: "KeyT", Space: "Space", Tab: "Tab", M: "KeyM" };
onPromptTap((key) => {
  if (key === "Click") return input.locked ? clickInGame() : input.lock();
  input.press(KEY_CODES[key] ?? (/^\d$/.test(key) ? `Digit${key}` : key));
});
// Back in the booth with the mouse free (after Esc on the desktop): a click on the view captures it again
canvas.addEventListener("click", () => {
  if (!input.locked && !desktop.isOpen) input.lock();
});

window.addEventListener("keydown", (e) => {
  if (e.code === "KeyM" && !desktop.isOpen) audio.toggleMute();
  // Tab: Mummy's chit (the browser's own Tab, moving between page elements, isn't wanted in the game)
  if (e.code === "Tab" && !desktop.isOpen) {
    e.preventDefault();
    if (!e.repeat && !ended) toggleChit();
    return;
  }
  if (!input.locked || e.repeat) return;
  if (paniPuri.key(e.code)) return; // (at the golgappa cart, the keys are for eating)
  if (stalls.some((stall) => stall.key(e.code))) return; // (at a stall, the same)
  if (haircut.key(e.code)) return; // (in the barber's chair, the keys are for the barber)
  if (cricket.key(e.code)) return; // (at the crease, Space swings)
  // E: sit down at your computer, or get up; T: look up at the clock
  if (e.code === "KeyE") {
    if (paniPuri.canStart()) paniPuri.start();
    else if (stalls.some((stall) => stall.canStart())) stalls.find((stall) => stall.canStart())!.start();
    else if (haircut.canStart()) haircut.start();
    else if (cricket.canStart()) cricket.start();
    else if (errandRun.canStart()) errandRun.start();
    else if (canGoHome()) goHome();
    else if (canPay()) pay();
    else if (seat.seated) seat.standUp();
    else if (seat.canSit()) seat.sitDown();
    else {
      // someone else's booth (or an empty one that isn't yours): they, or the owner, tell you
      const other = cafePeople.boothNear(player.pos);
      if (other !== null) cafePeople.tryBooth(other);
    }
  }
  if (e.code === "KeyT" && (seat.seated || inCafe())) seat.lookAtClock();
});

// Click to capture the mouse (and start the sound). The first time, that's on the front page (ui/front.ts,
// wired up below once the town is built); after that, the small start screen shows whenever it's released.
function startWalking() {
  audio.start();
  input.lock();
}
startScreen.addEventListener("click", startWalking);
input.onLockChange = (locked) => {
  if (locked) {
    // the first time only: the shutter rolls up, and you hear it go
    if (frontIsUp() && audio.ctx) playRecordingSoon(audio.ctx, "shutter", audio.bus("street"), 0.45);
    openFront();
    mummyCallsAfterYou(); // (the first time only: as you step out of home)
  }
  // (on the desktop the mouse is free on purpose: no start screen then; nor at the end, nor under the front page)
  startScreen.hidden = locked || desktop.isOpen || ended || frontIsUp();
  // (paused, the game's frames stop: the touch controls and the prompt's buttons go now, not next frame)
  touchControls.setVisible(locked && !desktop.isOpen && !ended);
  if (!locked) {
    showPrompt(null);
    townMap.update(0, false, false, player.pos, player.yaw, "");
  }
};

// --- saving where you are (core/save.ts) -------------------------------------------------
// Every few seconds while you're walking about (not in the middle of something: sitting, eating, talking),
// and the moment the page goes into the background (a call on a phone), where you are goes into the browser.
// A reload picks up from there. A cafe visit is kept once it's over (logged off); one still going isn't:
// you'd come back where you were before you sat down, and sit again.
const canSave = () => input.locked && !ended && !player.frozen && !seat.seated && !desktop.isOpen && !townState.talking;
function snapshot(): Saved {
  return {
    minutes: gameClock.minutes,
    at: { x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw, pitch: player.pitch },
    errands: CHIT.map((c) => c.errand).filter((e) => errands.isDone(e)),
    cafe: loggedOff ? { visitMinutes, paid, leftAt: errands.cafeLeftAt, tasks: desktop.kit.tasks.list() } : null,
  };
}
let sinceSaved = 0;
function autoSave(dt: number) {
  sinceSaved += dt;
  if (sinceSaved < 5 || !canSave()) return;
  sinceSaved = 0;
  writeSave(snapshot());
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && canSave()) writeSave(snapshot());
});
/** Back to where a save left off (before the first frame, behind the front page). */
function restore(s: Saved) {
  gameClock.minutes = s.minutes;
  gameClock.advanceTo(s.minutes);
  player.place(s.at.x, s.at.z, s.at.yaw, s.at.pitch, s.at.y);
  for (const e of s.errands) errands.markDone(e as Errand);
  if (s.cafe) {
    connected = loggedOff = true;
    visitMinutes = s.cafe.visitMinutes;
    paid = s.cafe.paid;
    errands.cafeLeftAt = s.cafe.leftAt ?? null;
    yourScreen.logOff();
    for (const t of s.cafe.tasks) desktop.kit.tasks.complete(t);
  }
  mummyHasCalled(); // (she called after you the first time)
}
const saved = readSave();
if (saved) {
  restore(saved);
  const hour = Math.floor(saved.minutes / 60) % 12 || 12, minute = String(Math.floor(saved.minutes % 60)).padStart(2, "0");
  frontResuming(
    () => {
      clearSave();
      location.reload();
    },
    { time: `${hour}:${minute}`, done: saved.errands.length, of: CHIT.length },
  );
}

// the pause screen's "start over": the walk is lost, so a second press to be sure
const startOver = startScreen.querySelector<HTMLButtonElement>(".over")!;
for (const type of ["click", "touchstart", "pointerdown"]) startOver.addEventListener(type, (e) => e.stopPropagation());
startOver.addEventListener("click", () => {
  if (startOver.classList.contains("sure")) {
    clearSave();
    location.reload();
    return;
  }
  startOver.classList.add("sure");
  startOver.textContent = "pakka? ab tak ka sab chala jayega";
  window.setTimeout(() => {
    startOver.classList.remove("sure");
    startOver.textContent = "naye sire se shuru karo";
  }, 4000);
});

// --- game loop ---------------------------------------------------------------------
/** Advance the game by `dt` seconds. */
let time = 0;
function update(dt: number) {
  time += dt;
  gameClock.storyDriven = seat.seated; // (at the desk, the story moves the clock)
  gameClock.update(dt);
  player.update(dt);
  stopAtTheStairs();
  seat.update(dt); // (after the player: when seated, the seat has the camera)
  paniPuri.update(dt); // (at the cart, it has the camera)
  for (const stall of stalls) stall.update(dt); // (at a stall, it has the camera)
  haircut.update(dt); // (in the barber's chair, it has the camera)
  cricket.update(dt); // (at the crease, it has the camera)
  areas.update(player.pos); // (show the parts of the town you're near)
  life.update(time, dt, player.pos);
  townWalkers.update(time, dt, player.pos);
  townTraffic.update(dt, player.pos, [...townWalkers.positions(), ...passersby.all()]);
  busArrival.update(time, dt, player.pos);
  railway.update(time, dt, player.pos); // (after the player: it may move you off the line)
  errandRun.update(time, dt, player.pos);
  dinnerTime.update(dt, player.pos);
  autoSave(dt);
  comingHome.update(time, dt, player.pos);
  remindOfTheChit();
  cafeRoom.update(dt);
  for (const f of shopFans) f.update(dt);
  for (const l of laundry) l.update(time);
  cafeRoom.setClock(gameClock.hours, gameClock.minute);
  street.chowk.setClock(gameClock.hours, gameClock.minute); // (the clock tower keeps the same time)
  yourScreen.update(dt, gameClock.label());
  desktop.update(dt);
  desktop.setTime(gameClock.label());
  if (connected && !loggedOff) desktop.setUsed(gameClock.minutes - sessionStart);
  ownerScreen.update(gameClock.minutes, { connected, loggedOff, paid, used: loggedOff ? visitMinutes : connected ? gameClock.minutes - sessionStart : 0 });
  showPrompt(prompt());
  townMap.update(dt, input.locked && !player.frozen && !seat.seated && !desktop.isOpen && !ended, input.locked && !seat.seated && !desktop.isOpen && !ended && chitIsOut(), player.pos, player.yaw, gameClock.label());
  touchControls.setVisible(input.locked && !desktop.isOpen && !ended);
  cafePeople.update(time, dt, player.pos);
  lights.followPlayer(player.pos);
  bed?.update(dt, player.pos);
  radio?.update(dt, player.pos);
  saloonRadio?.update(dt, player.pos);
  streetSounds?.update(dt, player.pos);
  trainSounds?.update(player.pos, railway.sound());
  cafeSounds?.update(dt, player.pos);
  applyTimeOfDay();
}

/** The light, the sky, the haze and the grade follow the clock (render/daylight.ts). */
function applyTimeOfDay() {
  const look = lookAt(gameClock.minutes);
  timeOfDay.minutes = gameClock.minutes;
  timeOfDay.evening = look.evening;
  lights.setLook(look);
  sky.setLook(look);
  backdrop.setLook(look);
  (scene.fog as THREE.Fog).color.copy(look.haze);
  pipeline.setGrade(look);
  for (const e of evenings) e.update(gameClock.minutes, look.evening, time);
}

/** The hint at the bottom of the screen: what you can do right now. */
function prompt(): string | null {
  if (ended) return null;
  if (desktop.isOpen || seat.leaned) return null;
  if (seat.glancing) return seat.seated ? "[T] wapas computer pe" : "[T] wapas";
  if (paniPuri.active) return paniPuri.prompt();
  const busy = stalls.find((stall) => stall.active);
  if (busy) return busy.prompt();
  if (haircut.active || haircut.canStart()) return haircut.prompt();
  if (cricket.active || cricket.canStart()) return cricket.prompt();
  if (paniPuri.canStart()) return "[E] pani puri khao (₹10 mein 6)";
  const near = stalls.find((stall) => stall.canStart());
  if (near) return near.offer();
  if (errandRun.canStart()) return errandRun.prompt();
  if (!input.locked && seat.seated) return "[Click] to look around again";
  if (seat.seated && loggedOff) return paid ? "[E] get up" : `[E] get up    (₹${charge(visitMinutes)} to pay at the counter)`;
  if (canPay()) return `[E] pay ₹${charge(visitMinutes)}`;
  if (canGoHome()) return comingHome.prompt();
  if (seat.seated) return `${yourScreen.ready() ? "[Click] use the computer    " : ""}[E] get up    [T] look at the clock`;
  if (seat.canSit()) return "[E] sit down";
  const other = cafePeople.boothNear(player.pos);
  return other !== null ? `Booth ${other}    [E] sit down` : null;
}

// Frames are drawn through the post-processing pipeline (ink, colour grade, smoothing).
const pipeline = new Pipeline(renderer, scene, camera);
// A frame is now several renders; count draw calls for the whole frame, not the last one.
renderer.info.autoReset = false;

// The sun's shadows: redrawn every other frame as you play (still 30 times a second: the sun barely moves,
// and walking people's shadows stay smooth), and not at all once it's down (they can't be seen).
renderer.shadowMap.autoUpdate = false;
let shadowFrame = 0;
/** Draw a frame (`playing`: from the game's own loop, where the shadows can take turns; a one-off draw, like a dev __shot, always redraws them). */
function render(playing = false) {
  renderer.info.reset();
  sky.follow(camera); // the sky stays centred on the viewer
  renderer.shadowMap.needsUpdate = lights.shadowsVisible && (!playing || shadowFrame++ % 2 === 0);
  pipeline.render();
}

// Dev-only tools. `import.meta.env.DEV` is true under `npm run dev` and false in
// the production build, where this whole block (and the dev files) is left out.
let afterFrame: (dt: number) => void = () => {};
// (the built game: the speed overlay only, and only when asked for, with `?stats` on the address)
// (the built game: the speed overlay, and the speed notes kept for Claude, only when asked for, with `?stats`
// on the address: dev/speedLog.ts)
if (!import.meta.env.DEV && new URLSearchParams(location.search).has("stats")) {
  const { createStats } = await import("./dev/stats");
  const { createSpeedLog } = await import("./dev/speedLog");
  const stats = createStats(renderer, player);
  const notes = createSpeedLog(
    renderer,
    () => ({ place: player.pos.y > 4 ? "the cafe, upstairs" : areas.nameAt(player.pos.x, player.pos.z), x: player.pos.x, z: player.pos.z }),
    () => gameClock.minutes,
  );
  afterFrame = (dt) => {
    stats.update(dt);
    notes.update(dt);
  };
}
// The clip recorder in the built game, only when asked for, with `?record` on the address (dev/recorder.ts):
// recording from `npm run preview` gives clips at the real walking speed, with no overlay.
if (!import.meta.env.DEV && new URLSearchParams(location.search).has("record")) {
  const { installRecorder } = await import("./dev/recorder");
  installRecorder();
}
if (import.meta.env.DEV) {
  const { createStats } = await import("./dev/stats");
  const { installDevTools } = await import("./dev/shot");
  const stats = createStats(renderer, player);
  input.onKeyPress = (code) => {
    if (desktop.isOpen) return; // (keys on the desktop are for typing)
    if (code === "KeyC") stats.togglePosition();
    // compare the look with and without each pass
    if (code === "KeyO") pipeline.enabled.ink = !pipeline.enabled.ink;
    if (code === "KeyG") pipeline.enabled.grade = !pipeline.enabled.grade;
  };
  afterFrame = (dt) => stats.update(dt);
  // the clip recorder (` to start and stop): the overlay hides while it records, so clips stay clean
  const { installRecorder } = await import("./dev/recorder");
  installRecorder((recording) => stats.setVisible(!recording));
  Object.assign(window, { __desktop: desktop, __stalls: stalls }); // (to drive the desktop and the stalls from the console)
  (await import("./dev/memory")).installMemoryTool(scene, renderer); // (`__memory()`: what the game holds)
  if (new URLSearchParams(location.search).has("lineup")) {
    const { addLineup } = await import("./dev/lineup");
    addLineup(scene);
  }
  installDevTools({
    scene,
    camera,
    renderer,
    player,
    street,
    life,
    cafeRoom,
    seat,
    audio,
    render,
    clock: gameClock,
    at: pointAt,
    step(seconds) {
      // fixed 1/60 s steps, like real frames, so results match normal play
      for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60);
      lights.followPlayer(player.pos);
    },
  });
}

// Get the graphics card ready for the whole town now, behind the start screen: the first time a part of it
// comes into view, its materials have to be prepared for the card ("compiled") and its shapes sent to it,
// a tenth of a second's stutter (the owner's speed check found one at the chowk, one at court road). So:
// one full frame of everything, every pass (shadows, ink, grade) as the game draws them, nothing left out
// for being off to the side; then back to drawing only what's near and in view.
// (On a phone, each shape lets go of the page's copy as it's sent: render/memory.ts.)
letGoOfShapes(scene);
{
  areas.showAll();
  const culled: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o.frustumCulled) {
      o.frustumCulled = false;
      culled.push(o);
    }
  });
  render();
  for (const o of culled) o.frustumCulled = true;
  areas.update(player.pos);
}
// All built and ready to draw: the front page's shutter goes half up, and a click on it starts the walk.
frontReady(startWalking);

const clock = new THREE.Timer();
// While the front page or the start screen is up (before the first click, or after Esc) the game is paused: the world holds
// still and is drawn only twice a second (enough to keep the picture right if the window changes size),
// instead of sixty times. Nobody's playing; the laptop needn't work.
let pausedFor = 0;
renderer.setAnimationLoop((time) => {
  clock.update(time);
  // Cap the step: after a pause (switching tabs) the first frame can report a
  // huge gap, and one giant step could carry the player through a wall.
  const dt = Math.min(clock.getDelta(), 0.1);
  if (!startScreen.hidden || frontIsUp()) {
    pausedFor += dt;
    if (pausedFor < 0.5) return;
    pausedFor = 0;
    render();
    return;
  }
  pausedFor = 0.5; // (so the first paused frame is drawn straight away)
  update(dt);
  // (while the desktop covers the view, the 3D room isn't drawn: it can't be seen)
  if (!desktop.isOpen) render(true);
  audio.listen(camera); // after drawing: the camera's matrix is up to date
  // Climbing the cafe's stairs, the street's sounds fade away: from the
  // doorstep (0.45 m up) to the first floor (4.8 m), the only place above it.
  audio.setIndoors(THREE.MathUtils.clamp((player.pos.y - 0.45) / (4.8 - 0.45), 0, 1));
  afterFrame(dt);
});
