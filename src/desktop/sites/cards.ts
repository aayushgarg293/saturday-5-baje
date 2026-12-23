import type { Nav, Page } from "../apps/xplorer";
import { addStyles } from "../css";
import { TypeField } from "../typing";

/**
 * ShubhCards (made up for this game: the free e-greeting sites everyone sent
 * cards from): pick a card, pick a friend, Send. The card "arrives" in their
 * mail, and whoever's online says so on Yaaho! (story.ts, REACTIONS).
 *
 * Pages:  (home)  card/<id>  sent/<id>/<who>
 */

const SITE = "www.shubhcards.com";

type Card = { id: string; title: string; words: string; note: string; look: string; sign: string };

/** The cards: what's printed on each, the line you type under it, and its colours (a CSS background). */
const CARDS: Card[] = [
  { id: "friends", title: "Friends Forever", words: "Dosti ka rishta sabse pyaara!", note: "hamesha dost rahenge :)", sign: "✿", look: "linear-gradient(135deg, #ffd3e0, #ff8fb1 60%, #c2185b)" },
  { id: "missu", title: "Miss U Yaar", words: "Tere bina sab soona soona…", note: "jaldi milte hai!!", sign: "☁", look: "linear-gradient(160deg, #cfe9ff, #6fa8dc 60%, #2a5caa)" },
  { id: "thanks", title: "Thank U So Much!", words: "Tum jaisa koi nahi!", note: "thanks yaar :)", sign: "★", look: "linear-gradient(135deg, #fff3b0, #ffc94a 55%, #e0661f)" },
  { id: "luck", title: "All The Best!", words: "Exam mein phod dena!", note: "best of luck!!", sign: "✎", look: "linear-gradient(150deg, #d6f5d0, #7ac36a 60%, #2e7d32)" },
  { id: "sorry", title: "I'm Sorry…", words: "Maaf kar do na, please?", note: "sorry yaar :(", sign: "☂", look: "linear-gradient(150deg, #e6dcf5, #a78bd6 60%, #5e35b1)" },
  { id: "diwali", title: "Happy Diwali", words: "Deepon ka tyohaar mubarak ho!", note: "happy diwali!!", sign: "✺", look: "radial-gradient(circle at 50% 70%, #ffb300, #e65100 45%, #3e1508 80%)" },
];

/** Who a card can go to (your two friends with mail addresses you know). */
const FRIENDS: Record<string, { name: string; mail: string }> = {
  priya: { name: "Priya", mail: "priya_cute_angel@rediffitmail.com" },
  rohan: { name: "Rohan", mail: "rohan_rockstar@rediffitmail.com" },
};

export function cards(path: string, nav: Nav): Page | null {
  addStyles("cards", CSS);
  if (path === "") return home(nav);
  const [kind, id, who] = path.split("/");
  const card = CARDS.find((c) => c.id === id);
  if (kind === "card" && card) return write(nav, card);
  if (kind === "sent" && card && FRIENDS[who]) return sent(nav, card, who);
  return null;
}

function frame(nav: Nav, main: HTMLElement): HTMLDivElement {
  const body = document.createElement("div");
  body.className = "sc";
  body.innerHTML = `<div class="sc-head"><span class="logo">✿ Shubh<b>Cards</b> ✿</span><span class="tag">100% FREE e-Greetings · No registration!</span></div>
    <div class="sc-bar">Friendship · Love · Miss You · Thank You · Sorry · Birthday · Festivals · <span class="blink">NEW! Musical cards</span></div>`;
  body.querySelector(".logo")!.addEventListener("click", () => nav.go(SITE));
  body.append(main);
  const foot = document.createElement("div");
  foot.className = "sc-foot";
  foot.textContent = "♫ Please turn on your speakers ♫  ·  2,41,877 cards sent today";
  body.append(foot);
  return body;
}

/** The card itself, as it looks (small on the front page, big when you're writing it). */
function picture(card: Card, big = false): HTMLDivElement {
  const d = document.createElement("div");
  d.className = "sc-card" + (big ? " big" : "");
  d.style.background = card.look;
  d.innerHTML = `<i></i><b></b><span></span><i></i>`;
  const signs = d.querySelectorAll("i");
  signs[0].textContent = `${card.sign} ${card.sign} ${card.sign}`;
  signs[1].textContent = `${card.sign} ${card.sign} ${card.sign}`;
  d.querySelector("b")!.textContent = card.title;
  d.querySelector("span")!.textContent = card.words;
  return d;
}

function home(nav: Nav): Page {
  const main = document.createElement("div");
  main.className = "sc-main";
  main.innerHTML = `<h2>Most popular cards this week</h2><div class="sc-grid"></div>`;
  const grid = main.querySelector(".sc-grid")!;
  for (const card of CARDS) {
    const cell = document.createElement("div");
    cell.className = "cell";
    const name = document.createElement("u");
    name.textContent = "Send this card »";
    cell.append(picture(card), name);
    cell.addEventListener("click", () => nav.go(`${SITE}/card/${card.id}`));
    grid.append(cell);
  }
  return { title: "ShubhCards.com - Free e-Greeting Cards", body: frame(nav, main) };
}

function write(nav: Nav, card: Card): Page {
  const main = document.createElement("div");
  main.className = "sc-main sc-write";
  main.innerHTML = `<h2>Send this card</h2><div class="cols"><div class="left"></div><div class="form">
      <div class="row"><b>To:</b></div><div class="who"></div>
      <div class="row"><b>Your message:</b></div><div class="msg"></div>
      <div class="row"><b>From:</b> cricket_king_07@rediffitmail.com</div>
      <div class="row"><span class="xp-button send">Send Card</span> <small></small></div></div></div>`;
  main.querySelector(".left")!.append(picture(card, true));
  // who it's for: one of the two (click to choose)
  let who = "";
  const whoEl = main.querySelector(".who")!;
  const hint = main.querySelector("small")!;
  for (const [id, f] of Object.entries(FRIENDS)) {
    const o = document.createElement("div");
    o.className = "option";
    o.textContent = `○ ${f.name} <${f.mail}>`;
    o.addEventListener("click", () => {
      who = id;
      for (const x of whoEl.children) x.textContent = x.textContent!.replace("●", "○");
      o.textContent = o.textContent!.replace("○", "●");
      hint.textContent = "";
    });
    whoEl.append(o);
  }
  const note = new TypeField(card.note);
  main.querySelector(".msg")!.append(note.el);
  const send = () => {
    if (!who) hint.textContent = "Choose who it's for.";
    else if (!note.complete) hint.textContent = "Type your message first.";
    else nav.go(`${SITE}/sent/${card.id}/${who}`);
  };
  note.onEnter = send;
  main.querySelector(".send")!.addEventListener("click", send);
  return { title: `${card.title} - ShubhCards.com`, body: frame(nav, main), keys: (e) => note.key(e) };
}

function sent(nav: Nav, card: Card, who: string): Page {
  // (the story hears of the first card to each: they say so on Yaaho!, if they're online)
  const task = `card:${who}`;
  if (!nav.kit.tasks.isDone(task)) nav.kit.tasks.complete(task);
  const main = document.createElement("div");
  main.className = "sc-main sc-sent";
  main.innerHTML = `<h2>Your card is on its way!</h2><p></p><p class="again"><u>Send another card »</u></p>`;
  main.querySelector("p")!.textContent = `"${card.title}" has been sent to ${FRIENDS[who].mail}. They will get a mail with a link to see it.`;
  main.querySelector("h2")!.after(picture(card));
  main.querySelector("u")!.addEventListener("click", () => nav.go(SITE));
  return { title: "Card sent! - ShubhCards.com", body: frame(nav, main) };
}

const CSS = /* css */ `
.sc { min-height: 100%; font: 12px Verdana, sans-serif; color: #5a1638; background: #fff0f6; }
.sc-head { display: flex; align-items: baseline; gap: 14px; padding: 8px 12px; background: linear-gradient(#ff6fa5, #d81b60); }
.sc-head .logo { color: #fff; font: italic bold 24px Georgia, serif; text-shadow: 1px 1px 0 #880e4f; }
.sc-head .logo b { color: #ffe082; }
.sc-head .tag { color: #fff; font-weight: bold; font-size: 11px; }
.sc-bar { padding: 4px 12px; color: #880e4f; background: #ffd1e3; border-bottom: 1px solid #f48fb1; font-size: 11px; }
.sc .blink { color: #d50000; font-weight: bold; animation: sc-blink 0.9s steps(1) infinite; }
@keyframes sc-blink { 50% { opacity: 0; } }
.sc-main { padding: 10px 14px; }
.sc h2 { margin: 0 0 10px; font: bold 15px Georgia, serif; color: #ad1457; border-bottom: 1px dotted #f06292; }
.sc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.sc-grid .cell { text-align: center; }
.sc-grid u { display: block; margin-top: 4px; color: #1a4fb0; }
.sc-card { height: 96px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 4px;
  color: #fff; text-align: center; border: 3px double #fff; box-shadow: 1px 2px 4px rgba(0, 0, 0, 0.35); text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.55); }
.sc-card b { font: italic bold 15px Georgia, serif; }
.sc-card span { font-size: 10px; }
.sc-card i { font-style: normal; font-size: 12px; letter-spacing: 6px; animation: sc-twinkle 1.4s ease-in-out infinite alternate; }
@keyframes sc-twinkle { from { opacity: 0.45; } to { opacity: 1; } }
.sc-card.big { width: 250px; height: 190px; gap: 8px; }
.sc-card.big b { font-size: 24px; }
.sc-card.big span { font-size: 13px; }
.sc-card.big i { font-size: 18px; }
.sc-write .cols { display: flex; gap: 16px; }
.sc-write .row { margin: 8px 0 4px; }
.sc-write .option { padding: 2px 0; }
.sc-write .option:hover { text-decoration: underline; }
.sc-write .msg .xp-field { min-width: 220px; color: #000; }
.sc-write small { color: #d50000; }
.sc-sent .sc-card { width: 200px; margin: 0 0 10px; }
.sc-sent .again u { color: #1a4fb0; }
.sc-foot { padding: 8px; text-align: center; color: #ad1457; font-size: 10px; }
`;
