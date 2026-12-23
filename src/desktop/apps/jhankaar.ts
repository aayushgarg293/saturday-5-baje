import { PLAYLIST, type Song } from "../../audio/songs";
import { addStyles } from "../css";
import type { VFile } from "../files";
import type { Kit } from "../kit";
import { onOpen } from "../onOpen";
import type { XpWindow } from "../windows";

/**
 * Jhankaar Player: the cafe PC's music player (made up for this game: it
 * looks like a little cassette deck, its two reels turning while a song
 * plays). Double-click a song in My Music and it opens here; the list under
 * the deck is everything in My Music, so a song you download joins it.
 *
 * The songs themselves are the radio's (audio/songs.ts), played by
 * audio/songPlayer.ts: nothing is really stored in the files, so each file
 * is given one of them by its name (the train song gets the train song).
 */

/** Its icon: a cassette, more or less. */
export const JHANKAAR_ICON = "radial-gradient(circle at 30% 55%, #fff 12%, transparent 13%), radial-gradient(circle at 70% 55%, #fff 12%, transparent 13%), linear-gradient(#7a2a2a, #4a1414)";

/** Which of the radio's songs a file plays, and how fast (a "remix" is quicker, a "sad" version slower). */
function songFor(file: VFile): Song {
  const name = file.name.toLowerCase();
  // (the one Priya wants is the train song; the bhajans are the slow one; the rest, by their letters)
  let k = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % PLAYLIST.length;
  if (name.includes("rail")) k = 2;
  if (name.includes("bhajan")) k = 1;
  const song = PLAYLIST[k];
  const speed = name.includes("remix") ? 1.2 : name.includes("sad") ? 0.82 : 1;
  return { ...song, bpm: song.bpm * speed };
}

/** The player's one window, and what it's playing. */
let win: XpWindow | null = null;
let current: VFile | null = null;
let stopTicking: (() => void) | null = null;
/** Play a file in the window that's open (null: it isn't). */
let playNow: ((file: VFile) => void) | null = null;

/** Open the player; with `file`, play it straight away. */
export function openPlayer(kit: Kit, file?: VFile) {
  addStyles("jhankaar", CSS);
  if (!kit.tasks.isDone("playerOpened")) kit.tasks.complete("playerOpened"); // (the sticky note that suggests it can go: stickyNote.ts)
  if (win && kit.wm.list().includes(win)) {
    kit.wm.restore(win);
    if (file) playNow?.(file);
    return;
  }

  const root = document.createElement("div");
  root.className = "jk";
  root.innerHTML = `
    <div class="jk-deck">
      <div class="jk-tape"><div class="reel a"></div><div class="jk-label"><span></span></div><div class="reel b"></div></div>
      <div class="jk-read"><span class="time">0:00</span><div class="bars">${"<i></i>".repeat(14)}</div></div>
      <div class="jk-keys"><span class="prev" title="Previous">◀◀</span><span class="play" title="Play">▶</span><span class="pause" title="Pause">❚❚</span><span class="stop" title="Stop">■</span><span class="next" title="Next">▶▶</span></div>
    </div>
    <div class="jk-list"></div>`;
  const label = root.querySelector<HTMLSpanElement>(".jk-label span")!;
  const time = root.querySelector<HTMLSpanElement>(".time")!;
  const bars = [...root.querySelectorAll<HTMLElement>(".bars i")];
  const list = root.querySelector<HTMLDivElement>(".jk-list")!;
  const music = kit.music;

  const songs = () => kit.files.list("music");
  const draw = () => {
    list.innerHTML = "";
    songs().forEach((f, k) => {
      const row = document.createElement("div");
      row.className = "row" + (f === current ? " on" : "");
      row.textContent = `${k + 1}. ${f.name.replace(/\.mp3$/, "")}`;
      onOpen(row, () => play(f));
      list.append(row);
    });
    label.textContent = current ? current.name.replace(/\.mp3$/, "") : "Jhankaar Player";
    root.classList.toggle("playing", music.playing);
  };
  const play = (f: VFile) => {
    current = f;
    music.play(songFor(f));
    draw();
  };
  /** The song `by` places along the list from the current one (round the ends). */
  const step = (by: number) => {
    const all = songs();
    if (!all.length) return;
    const k = current ? all.indexOf(current) : -1;
    play(all[(k + by + all.length) % all.length]);
  };
  music.onEnd = () => step(1); // (the list plays through)

  root.querySelector(".play")!.addEventListener("click", () => {
    if (!current) step(1);
    else if (!music.playing && music.position > 0) music.resume();
    else if (!music.playing) play(current);
    draw();
  });
  root.querySelector(".pause")!.addEventListener("click", () => {
    music.pause();
    draw();
  });
  root.querySelector(".stop")!.addEventListener("click", () => {
    music.stop();
    draw();
  });
  root.querySelector(".prev")!.addEventListener("click", () => step(-1));
  root.querySelector(".next")!.addEventListener("click", () => step(1));

  // every frame: the clock, and the level bars jumping about while it plays
  let since = 0;
  stopTicking?.();
  stopTicking = kit.tick((dt) => {
    since += dt;
    if (since < 0.12) return;
    since = 0;
    const s = Math.floor(music.position);
    time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    root.classList.toggle("playing", music.playing);
    bars.forEach((b, k) => {
      const tall = music.playing ? 15 + Math.random() * 70 * (1 - k / 22) : 4;
      b.style.height = `${tall}%`;
    });
  });

  kit.files.onChange.add(draw);
  win = kit.wm.open({
    id: "jhankaar", title: "Jhankaar Player", icon: JHANKAAR_ICON, x: 250, y: 262, w: 290, h: 292, content: root,
    onClose: () => {
      music.stop();
      kit.files.onChange.delete(draw);
      stopTicking?.();
      stopTicking = null;
      win = null;
      playNow = null;
    },
  });
  playNow = play;
  if (file) play(file);
  else draw();
}

const CSS = /* css */ `
.jk { height: 100%; display: flex; flex-direction: column; background: #2b1a14; color: #f3e2c0; font: 11px Tahoma, sans-serif; }
.jk-deck { flex: none; padding: 8px 10px 6px; background: linear-gradient(#6b2b22, #3d1712); border-bottom: 2px solid #c9a24a; }
.jk-tape { display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 6px; background: #1b1210;
  box-shadow: inset 0 0 0 2px #c9a24a, inset 0 0 0 3px #1b1210; }
.jk-tape .reel { width: 30px; height: 30px; flex: none; border-radius: 50%;
  background: conic-gradient(#f3e2c0 0 8%, #5a3a2c 0 33%, #f3e2c0 0 41%, #5a3a2c 0 66%, #f3e2c0 0 74%, #5a3a2c 0);
  box-shadow: inset 0 0 0 4px #1b1210, 0 0 0 2px #8a6a3a; }
.jk.playing .reel { animation: jk-turn 1.6s linear infinite; }
@keyframes jk-turn { to { transform: rotate(360deg); } }
.jk-label { flex: 1; height: 30px; overflow: hidden; display: flex; align-items: center; padding: 0 6px; border-radius: 2px;
  color: #3d1712; background: repeating-linear-gradient(#f6ead0 0 6px, #eadbb8 6px 7px); font: bold 11px Georgia, serif; white-space: nowrap; }
.jk.playing .jk-label span { display: inline-block; animation: jk-slide 7s linear infinite; }
@keyframes jk-slide { from { transform: translateX(150px); } to { transform: translateX(-100%); } }
.jk-read { display: flex; align-items: flex-end; gap: 10px; height: 30px; margin: 7px 2px 5px; }
.jk-read .time { width: 52px; color: #ffcf5a; font: bold 20px "Courier New", monospace; text-shadow: 0 0 6px rgba(255, 190, 60, 0.6); }
.jk-read .bars { flex: 1; height: 100%; display: flex; align-items: flex-end; gap: 3px; }
.jk-read .bars i { flex: 1; height: 4%; background: linear-gradient(#ffcf5a, #e0661f); }
.jk-keys { display: flex; gap: 5px; }
.jk-keys span { flex: 1; padding: 4px 0; text-align: center; color: #3d1712; border-radius: 3px; font-size: 10px;
  background: linear-gradient(#f0d48a, #c9a24a); box-shadow: 0 2px 0 #7a5a1c; }
.jk-keys span:hover { filter: brightness(1.12); }
.jk-keys span:active { transform: translateY(2px); box-shadow: none; }
.jk-list { flex: 1; overflow: auto; padding: 4px 0; background: #1b1210; }
.jk-list .row { padding: 3px 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.jk-list .row:hover { background: #3d2a20; }
.jk-list .row.on { color: #ffcf5a; font-weight: bold; }
`;
