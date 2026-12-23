import { addStyles } from "../css";
import { sizeLabel, type VFile } from "../files";
import type { Kit } from "../kit";
import { openBox } from "../openBox";
import { Transfer, progressBar } from "../progress";
import { photoUrl } from "../photos";
import { BUDDIES, BUZZED, EMOTED, EMOTICONS, type Presence, REACTIONS, STATUSES, THREADS, YOU } from "../story";
import { type Chat, ThreadRunner } from "../thread";
import { ReplyBox } from "../typing";
import type { XpWindow } from "../windows";
import { ICONS, messageBox } from "./basic";
import { onOpen } from "../onOpen";

/**
 * Yaaho! Messenger (a look-alike): the friends list, and a chat window per
 * friend. It signs in by itself a moment after the desktop comes up, as it
 * did at every cafe. "Send File" in a chat sends them a file from this PC,
 * slowly (the song Priya asks for).
 *
 * The conversations themselves are in `story.ts`; each is played by a
 * `ThreadRunner`, which tells this what to show through the `Chat` methods
 * below (someone typing, a message arriving, your turn to reply…).
 */

type Line = { from: "you" | "they" | "system" | "buzz"; text: string };

type Person = {
  id: string;
  /** Not on your friends list (story.ts). */
  stranger?: boolean;
  presence: Presence;
  message: string;
  picture?: string;
  log: Line[];
  typing: boolean;
  /** Your turn: the replies on offer, and who to tell which you sent. */
  ask: { replies: string[]; answer: (k: number) => void } | null;
  /** A file on its way to them (one at a time). */
  sending: boolean;
  /** Times you've buzzed them, when the last was (this.clock), and the emoticons they've answered. */
  buzzed: number;
  lastBuzz: number;
  emoted: Set<string>;
  win: { xp: XpWindow; log: HTMLDivElement; status: HTMLDivElement; box: ReplyBox } | null;
};

/** Sending a file: your line's upload speed, KB per second (see progress.ts for how fast that really runs). */
const UP_SPEED = 7;
/** Where chat windows open, in turn. */
const CHAT_SPOTS = [[150, 60], [40, 150], [180, 110], [70, 40]];
/** Seconds after the desktop comes up before Yaaho! starts signing in, and how long signing in takes. */
const AUTOSTART = 1.5;
const SIGNING_IN = 2.5;

export class Yaaho implements Chat {
  /** The story moves the clock (minutes after midnight). */
  onTime: (minutes: number) => void = () => {};

  private people = new Map<string, Person>();
  private runners: ThreadRunner[];
  private list: XpWindow | null = null;
  private listBody = document.createElement("div");
  private clock = 0;
  private signIn = -1; // seconds since signing in began (−1: not yet)
  private chats = 0; // chat windows opened so far (each opens a little further along)

  private wm: Kit["wm"];
  private sounds: Kit["sounds"];

  constructor(private kit: Kit) {
    this.wm = kit.wm;
    this.sounds = kit.sounds;
    addStyles("yaaho", CSS);
    for (const b of BUDDIES) this.people.set(b.id, { ...b, log: [], typing: false, ask: null, sending: false, buzzed: 0, lastBuzz: -99, emoted: new Set(), win: null });
    this.runners = THREADS.map((t) => new ThreadRunner(t, this));
    // a few things you do get a quick reaction (sending the wrong file…: story.ts)
    kit.tasks.onPost.add((task) => {
      const r = REACTIONS[task];
      // (only from someone still online: after 6, Priya won't see your testimonial till later)
      if (r && this.person(r.buddy).presence !== "offline") setTimeout(() => this.receive(r.buddy, r.says), 2500);
    });
    this.listBody.className = "ym-list";
  }

  get signedIn(): boolean {
    return this.signIn >= SIGNING_IN;
  }

  /** Every frame while you're on the desktop. */
  update(dt: number) {
    this.clock += dt;
    if (this.signIn < 0 && this.clock >= AUTOSTART) this.openList();
    if (this.signIn >= 0 && !this.signedIn) {
      this.signIn += dt;
      if (this.signedIn) this.drawList();
    }
    if (this.signedIn) for (const r of this.runners) r.update(dt);
  }

  /** The friends list window (opening it the first time signs in). */
  openList() {
    if (this.signIn < 0) this.signIn = 0;
    if (!this.list || !this.wm.list().includes(this.list)) {
      this.list = this.wm.open({ id: "yaaho", title: "Yaaho! Messenger", icon: ICONS.yaaho, x: 566, y: 16, w: 218, h: 430, content: this.listBody });
    } else this.wm.restore(this.list);
    this.drawList();
  }

  // --- what a conversation can do (the Chat interface) ---------------------------------

  typing(id: string, on: boolean) {
    const p = this.person(id);
    p.typing = on;
    this.drawStatus(p);
  }

  receive(id: string, text: string) {
    const p = this.person(id);
    this.add(p, { from: "they", text });
    if (p.stranger) this.drawList(); // (the first time, they appear under "Others")
    this.popUp(p);
    this.sounds.play("ding");
  }

  ask(id: string, replies: string[], answer: (k: number) => void) {
    const p = this.person(id);
    p.ask = { replies, answer };
    if (p.win) {
      p.win.box.offer(replies);
      toNewest(p.win.log);
      this.wm.flash(p.win.xp);
    }
  }

  presence(id: string, presence: Presence) {
    const p = this.person(id);
    if (presence === "online" && p.presence === "offline") {
      this.sounds.play("knock"); // (the door: a friend has come online)
      this.kit.toast(`${id} is now online`);
    }
    p.presence = presence;
    if (presence === "offline") this.add(p, { from: "system", text: `${id} has signed out.` });
    this.drawList();
  }

  buzz(id: string) {
    const p = this.person(id);
    this.add(p, { from: "buzz", text: "BUZZ!!!" });
    this.popUp(p);
    this.sounds.play("buzz");
    this.win(p)?.xp.shake();
  }

  time(minutes: number) {
    this.onTime(minutes);
  }

  isOpen(id: string): boolean {
    return !!this.win(this.person(id));
  }

  isDone(task: string): boolean {
    return this.kit.tasks.isDone(task);
  }

  mark(name: string) {
    this.kit.tasks.complete(name);
  }

  // --- the windows -----------------------------------------------------------------

  /**
   * Something new from them: their chat pops up if it isn't open. If you're
   * busy in another window it opens behind, and its taskbar button flashes.
   */
  private popUp(p: Person) {
    const front = this.wm.focused();
    const busy = !!front && front !== this.list; // (just the friends list in front: not busy)
    if (!this.win(p)) this.openChat(p.id, !busy);
    const w = this.win(p)!;
    if (w.xp.minimised) this.wm.restore(w.xp);
    this.wm.flash(w.xp);
  }

  /** Open (or bring forward) the chat with `id` (`inFront` false: open it behind the window you're in). */
  openChat(id: string, inFront = true) {
    const p = this.person(id);
    const open = this.win(p);
    if (open) {
      if (inFront) this.wm.restore(open.xp);
      return;
    }
    const root = document.createElement("div");
    root.className = "ym-chat";
    root.innerHTML = `<div class="ym-tools"><span class="emo">☺ Emoticons</span><span class="buzz">⚡ BUZZ!</span><span class="file">⇪ Send File</span></div>
      <div class="ym-emos" hidden></div><div class="ym-mid"><div class="ym-pics"><img class="them"><img class="me"></div></div>`;
    root.querySelector(".file")!.addEventListener("click", () => this.chooseFile(p));
    root.querySelector(".buzz")!.addEventListener("click", () => this.buzzThem(p));
    // the emoticons: a little tray that opens under the toolbar; pick one and it's sent
    const emos = root.querySelector<HTMLDivElement>(".ym-emos")!;
    root.querySelector(".emo")!.addEventListener("click", () => (emos.hidden = !emos.hidden));
    for (const e of EMOTICONS) {
      const b = document.createElement("span");
      b.textContent = e;
      b.addEventListener("click", () => {
        emos.hidden = true;
        this.sendEmoticon(p, e);
      });
      emos.append(b);
    }
    // the two display pictures down the side: theirs, and yours
    root.querySelector<HTMLImageElement>(".them")!.src = p.picture ? photoUrl(p.picture) : NOBODY;
    root.querySelector<HTMLImageElement>(".me")!.src = photoUrl(YOU.picture);
    const log = document.createElement("div");
    log.className = "ym-log";
    root.querySelector(".ym-mid")!.prepend(log);
    const status = document.createElement("div");
    status.className = "ym-status";
    const box = new ReplyBox();
    box.onSend = (k, text) => {
      this.add(p, { from: "you", text });
      const ask = p.ask;
      p.ask = null;
      ask?.answer(k);
    };
    root.append(status, box.el);
    // the first two chats open apart, so both can be seen at once
    const [x, y] = CHAT_SPOTS[this.chats++ % CHAT_SPOTS.length];
    const xp = this.wm.open({ id: `chat-${id}`, title: `${id} - Instant Message`, icon: ICONS.yaaho, x, y, w: 390, h: 380, content: root, behind: !inFront });
    xp.onKey = (e) => box.key(e); // (typing goes to this chat while it's in front)
    p.win = { xp, log, status, box };
    for (const line of p.log) log.append(lineEl(line, id));
    if (p.presence === "offline" && !p.log.length) log.append(lineEl({ from: "system", text: `${id} is offline. Your messages will be delivered when they sign in.` }, id));
    if (p.ask) box.offer(p.ask.replies);
    toNewest(log);
    this.drawStatus(p);
  }

  /** You BUZZ them: your window shakes too, and they say something back the first couple of times (story.ts, BUZZED). */
  private buzzThem(p: Person) {
    if (p.presence === "offline") return messageBox(this.wm, "ym-nofile", "Yaaho! Messenger", `${p.id} is offline: a BUZZ can't reach them.`);
    if (this.clock - p.lastBuzz < 6) return; // (Yaaho! made you wait between buzzes, too)
    p.lastBuzz = this.clock;
    this.add(p, { from: "buzz", text: "BUZZ!!!" });
    this.sounds.play("buzz");
    this.win(p)?.xp.shake();
    const back = BUZZED[p.id]?.[p.buzzed++];
    if (back) this.later(2, () => (back === "BUZZ" ? this.buzz(p.id) : this.receive(p.id, back)));
  }

  /** An emoticon, sent by itself (it doesn't take your turn in the conversation). */
  private sendEmoticon(p: Person, emoticon: string) {
    this.add(p, { from: "you", text: emoticon });
    this.sounds.play("click");
    if (p.presence === "offline") return;
    const said = EMOTED[p.id] ?? {};
    const key = emoticon in said ? emoticon : "*";
    if (!said[key] || p.emoted.has(key)) return;
    p.emoted.add(key);
    this.later(2.5, () => this.receive(p.id, said[key]));
  }

  /** Do `fn` after `seconds` on the desktop (not while you're leaned back: the chats wait for you). */
  private later(seconds: number, fn: () => void) {
    const stop = this.kit.tick((dt) => {
      seconds -= dt;
      if (seconds > 0) return;
      stop();
      fn();
    });
  }

  /** Your status message: a little menu of them, under your name (the first change, Priya notices: story.ts). */
  private pickStatus(anchor: HTMLElement) {
    const old = this.listBody.querySelector(".ym-statuses");
    if (old) return old.remove();
    const menu = document.createElement("div");
    menu.className = "ym-statuses";
    for (const s of STATUSES) {
      const row = document.createElement("div");
      row.textContent = s;
      row.addEventListener("click", (e) => {
        e.stopPropagation();
        if (s !== YOU.status) {
          YOU.status = s;
          const priya = this.people.get("priya_cute_angel");
          if (priya?.log.length && !this.kit.tasks.isDone("statusChanged")) this.kit.tasks.complete("statusChanged");
        }
        this.drawList();
      });
      menu.append(row);
    }
    anchor.after(menu);
  }

  /** "Send File": pick a file, then send it (slowly). */
  private chooseFile(p: Person) {
    if (p.presence === "offline") return messageBox(this.wm, "ym-nofile", "Yaaho! Messenger", `You can only send files to friends who are online.`);
    if (p.sending) return messageBox(this.wm, "ym-nofile", "Yaaho! Messenger", `Please wait: a file is already being sent to ${p.id}.`);
    openBox(this.kit, { title: `Send a File to ${p.id}`, folder: "music", onPick: (file) => this.sendFile(p, file) });
  }

  private sendFile(p: Person, file: VFile) {
    p.sending = true;
    this.add(p, { from: "system", text: `Sending "${file.name}" (${sizeLabel(file.size)})...` });
    const bar = progressBar();
    const label = document.createElement("span");
    const row = document.createElement("div");
    row.className = "ym-transfer";
    row.append(bar.el, label);
    this.win(p)?.log.append(row);
    const transfer = new Transfer(file.size, UP_SPEED, () => {
      stop();
      row.remove();
      p.sending = false;
      this.add(p, { from: "system", text: `${p.id} has received the file "${file.name}".` });
      this.sounds.play("ding");
      // the song Priya asked for; anything else, she wonders what it is (REACTIONS, story.ts)
      this.kit.tasks.complete(file.tag === "jabWeMate" ? "songSent" : `wrongFile:${p.id}`);
    });
    const stop = this.kit.tick((dt) => {
      transfer.update(dt);
      bar.set(transfer.fraction);
      label.textContent = ` ${Math.floor(transfer.fraction * 100)}%  (${transfer.leftLabel} left)`;
    });
  }

  private add(p: Person, line: Line) {
    p.log.push(line);
    const w = this.win(p);
    if (!w) return;
    w.log.append(lineEl(line, p.id));
    toNewest(w.log);
  }

  /** Their chat window, if it's still open. */
  private win(p: Person) {
    if (p.win && !this.wm.list().includes(p.win.xp)) p.win = null; // (closed since)
    return p.win;
  }

  private person(id: string): Person {
    const p = this.people.get(id);
    if (!p) throw new Error(`Yaaho!: no buddy "${id}" (story.ts)`);
    return p;
  }

  private drawStatus(p: Person) {
    const w = this.win(p);
    if (w) w.status.textContent = p.typing ? `✎ ${p.id} is typing a message...` : "";
  }

  private drawList() {
    const body = this.listBody;
    if (!this.signedIn) {
      body.innerHTML = `<div class="ym-brand">Yaaho!</div><div class="ym-signin"><div class="ym-spin"></div>Signing in as<br><b>${YOU.id}</b>…</div>`;
      return;
    }
    // your friends; and, below them, anyone else who's messaged you (a stranger: story.ts)
    const all = [...this.people.values()].filter((p) => !p.stranger);
    const others = [...this.people.values()].filter((p) => p.stranger && p.log.length);
    const on = all.filter((p) => p.presence !== "offline").length;
    body.innerHTML = `<div class="ym-brand">Yaaho! <span>Messenger</span></div>
      <div class="ym-me"><img class="pic"><div><b>${YOU.id}</b><span class="status" title="Change your status message">● <i></i> ▾</span></div></div>
      <div class="ym-group">▾ Friends (${on}/${all.length})</div>`;
    body.querySelector<HTMLImageElement>(".ym-me .pic")!.src = photoUrl(YOU.picture);
    const me = body.querySelector<HTMLDivElement>(".ym-me")!;
    me.querySelector("i")!.textContent = YOU.status;
    me.querySelector(".status")!.addEventListener("click", () => this.pickStatus(me));
    for (const p of [...all, ...others]) {
      if (p === others[0]) {
        const g = document.createElement("div");
        g.className = "ym-group";
        g.textContent = "▾ Others";
        body.append(g);
      }
      const row = document.createElement("div");
      row.className = `ym-buddy ${p.presence}`;
      row.innerHTML = `<div class="ym-dp"><img><div class="ym-face ${p.presence}"></div></div><div><div class="name"></div><div class="msg"></div></div>`;
      row.querySelector("img")!.src = p.picture ? photoUrl(p.picture) : NOBODY;
      row.querySelector(".name")!.textContent = p.id;
      row.querySelector(".msg")!.textContent = p.message;
      onOpen(row, () => {
        this.sounds.play("click");
        this.openChat(p.id);
      });
      body.append(row);
    }
    const ad = document.createElement("div");
    ad.className = "ym-ad";
    ad.innerHTML = "<b>Yaaho! Mail</b>: now 1 GB free storage!";
    body.append(ad);
  }
}

/** The display picture of someone who hasn't set one: Yaaho!'s grey nobody (a head and shoulders). */
const NOBODY = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#c9d3e0"/><circle cx="20" cy="15" r="8" fill="#8e9db3"/><path d="M4 40c0-11 7-16 16-16s16 5 16 16z" fill="#8e9db3"/></svg>')}`;

/** Scroll a chat to its newest line. (Also once the replies are on offer: they make the chat shorter, and would hide it.) */
function toNewest(log: HTMLElement) {
  log.scrollTop = log.scrollHeight;
}

/** One line of a chat: "name: text", or a grey note, or BUZZ!!! (`them`: their ID). */
function lineEl(line: Line, them: string): HTMLDivElement {
  const d = document.createElement("div");
  d.className = line.from;
  if (line.from === "you" || line.from === "they") {
    const b = document.createElement("b");
    b.textContent = `${line.from === "you" ? YOU.id : them}: `;
    d.append(b, line.text);
  } else d.textContent = line.text;
  return d;
}

const CSS = /* css */ `
.ym-list { height: 100%; display: flex; flex-direction: column; background: #fff; }
.ym-brand { height: 34px; flex: none; display: flex; align-items: center; gap: 5px; padding: 0 10px; color: #fff;
  font: bold italic 18px Georgia, serif; background: linear-gradient(#8a4cc4, #4d1f7c); }
.ym-brand span { font: 12px Tahoma, sans-serif; opacity: 0.85; }
.ym-signin { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  text-align: center; color: #4d1f7c; line-height: 1.5; }
.ym-spin { width: 26px; height: 26px; border-radius: 50%; border: 4px solid #e2d4f0; border-top-color: #6a2c91;
  animation: ym-spin 0.9s linear infinite; }
@keyframes ym-spin { to { transform: rotate(360deg); } }
.ym-me { display: flex; gap: 8px; padding: 8px; border-bottom: 1px solid #cfd9e8; background: linear-gradient(#f6f9fd, #e1eaf6); }
.ym-me .pic { width: 34px; height: 34px; flex: none; border: 1px solid #99a; object-fit: cover; }
.ym-me b { display: block; margin-bottom: 2px; }
.ym-me .status { color: #2e8b2e; }
.ym-me .status i { font-style: normal; }
.ym-me .status:hover { text-decoration: underline; }
.ym-statuses { margin: 0 8px 4px; background: #fff; border: 1px solid #7f9db9; box-shadow: 2px 2px 4px rgba(0, 0, 0, 0.25); }
.ym-statuses div { padding: 3px 8px; }
.ym-statuses div:hover { color: #fff; background: #316ac5; }
.ym-group { padding: 4px 8px; font-weight: bold; color: #334; background: #eef3fa; border-bottom: 1px solid #dde4ee; }
.ym-buddy { display: flex; gap: 6px; padding: 4px 8px; }
.ym-buddy:hover { background: #dbe8fb; }
.ym-dp { position: relative; width: 24px; height: 24px; flex: none; }
.ym-dp img { width: 24px; height: 24px; object-fit: cover; border: 1px solid #99a; box-sizing: border-box; }
.ym-buddy.offline .ym-dp img { filter: grayscale(1); opacity: 0.6; }
/* the little smiley that says who's online, on the corner of their picture */
.ym-face { position: absolute; right: -4px; bottom: -3px; width: 11px; height: 11px; border-radius: 50%; background: #f2d024; box-shadow: inset 0 0 0 1px #9a7a00, 0 0 0 1px #fff; }
.ym-face.offline { background: #cfcfcf; box-shadow: inset 0 0 0 1px #8a8a8a, 0 0 0 1px #fff; }
.ym-face.idle { background: radial-gradient(circle at 70% 30%, #fff 20%, transparent 22%), #f2d024; }
.ym-buddy .name { font-weight: bold; }
.ym-buddy.offline .name { color: #888; font-weight: normal; }
.ym-buddy.idle .name::after { content: " (idle)"; color: #888; font-weight: normal; }
.ym-buddy .msg { color: #777; font-size: 10px; }
.ym-ad { margin-top: auto; padding: 7px; text-align: center; color: #6a4a00; background: #fff6cc; border-top: 1px solid #e0d090; }

.ym-chat { height: 100%; display: flex; flex-direction: column; background: #e6edf7; }
.ym-tools { height: 22px; flex: none; display: flex; gap: 12px; align-items: center; padding: 0 8px; color: #445;
  border-bottom: 1px solid #c5d2e4; background: linear-gradient(#fbfdff, #e1e9f5); }
.ym-mid { flex: 1; min-height: 0; display: flex; }
.ym-pics { width: 58px; flex: none; display: flex; flex-direction: column; justify-content: space-between; padding: 4px 4px 4px 0; }
.ym-pics img { width: 54px; height: 54px; object-fit: cover; border: 1px solid #9fb1cc; background: #fff; padding: 1px; box-sizing: border-box; }
.ym-emos { flex: none; display: flex; gap: 4px; padding: 3px 8px; background: #fffbe0; border-bottom: 1px solid #e0d090; }
.ym-emos[hidden] { display: none; }
.ym-emos span { min-width: 26px; padding: 1px 4px; text-align: center; background: #fff; border: 1px solid #d9c98a; border-radius: 3px; font: bold 12px Arial, sans-serif; }
.ym-emos span:hover { background: #ffeeb0; }
.ym-log { flex: 1; min-width: 0; overflow: auto; margin: 4px; padding: 6px; background: #fff; border: 1px solid #9fb1cc;
  font: 12px Arial, sans-serif; line-height: 1.5; user-select: text; }
.ym-log .you b { color: #1a3fbf; }
.ym-log .they b { color: #c01818; }
.ym-log .system { color: #888; font-style: italic; }
.ym-log .buzz { color: #c01818; font-weight: bold; }
.ym-tools span:hover { text-decoration: underline; }
.ym-tools .buzz { color: #c01818; font-weight: bold; }
.ym-transfer { display: flex; align-items: center; gap: 6px; margin: 3px 0; color: #555; font-size: 11px; }
.ym-transfer .xp-progress { width: 140px; }
.ym-status { height: 15px; flex: none; padding: 0 8px; color: #556; font-size: 10px; }
.ym-reply { flex: none; padding: 0 4px 4px; }
.ym-choices { display: flex; flex-direction: column; gap: 2px; margin-bottom: 4px; }
.ym-choices[hidden] { display: none; }
.ym-choice { padding: 3px 7px; background: #fff; border: 1px solid #b9c7dc; border-radius: 3px; font: 12px Arial, sans-serif; white-space: pre; }
.ym-choice:hover { background: #fff7d6; border-color: #e0b64a; }
.ym-choice.chosen { background: #ffeeb0; border-color: #d9a441; }
.ym-row { display: flex; gap: 4px; height: 44px; }
.ym-text { flex: 1; padding: 4px 6px; background: #fff; border: 1px solid #7f9db9; font: 12px Arial, sans-serif; overflow: hidden; }
.ym-text.hint { color: #999; font-style: italic; }
.ym-caret { display: inline-block; width: 1px; height: 13px; margin-left: 1px; vertical-align: -2px; background: #000;
  animation: ym-blink 1s steps(1) infinite; }
@keyframes ym-blink { 50% { opacity: 0; } }
.ym-send { width: 58px; display: flex; align-items: center; justify-content: center; color: #999; border: 1px solid #7f9db9;
  border-radius: 3px; background: linear-gradient(#fff, #e6e6e6); }
.ym-send.ready { color: #000; box-shadow: inset 0 0 0 2px #f8b636; }
`;
