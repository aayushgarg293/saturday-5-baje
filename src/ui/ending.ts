import { CHIT, errands } from "../core/errands";
import { HAND } from "./chit";
import { type Brought, shareCardFile, shareWords } from "./shareCard";

/**
 * The end: reaching home's door, the screen slowly fades to black; then the
 * title card comes up, the closing line under it, then Mummy's chit as you
 * brought it home (each line you did, ticked; the rest left bare) with a
 * scrap in your own hand beside it (next Saturday), and small credits. A
 * click at the end starts the walk again from the beginning.
 *
 * "Send it to your batch" sends that chit as a picture (ui/shareCard.ts).
 */

const TITLE = "Saturday, 5 Baje";
const LINE = "next saturday. pakka.";
const CREDITS = [
  "a walk to the cyber cafe, somewhere in Rajasthan, sometime in the 2000s",
  "every name, site and song in it is a look-alike",
  "thank you for playing",
];

/** Seconds: the fade to black; then each part of the card coming up. */
const FADE = 3.5;

/**
 * If they liked it: a small yellow sign, the same as on the front page (its look, and which of the two is
 * the sign: index.html, `.chai`): UPI (Razorpay) in India, Buy Me a Coffee's own button from elsewhere.
 */
const CHAI = { upi: "https://rzp.io/rzp/aayushgarg2903", card: "https://www.buymeacoffee.com/aayushgarg" };

/**
 * Passing it on: the phone's own share sheet (WhatsApp, LinkedIn…), or on a computer that has none, the link
 * copied. Always its own address, saturday5baje.com (GitHub Pages): inside itch.io's frame, the page's own address isn't one to share.
 */
const SHARE = {
  title: "Saturday, 5 Baje",
  text: "Yaad hai, Saturday shaam, ek ghanta cyber cafe? Ek baar phir jee lo 🖥️",
  url: "https://saturday5baje.com/",
};
/**
 * `picture`: your chit as a picture (made beforehand: a browser only opens its share sheet straight from the
 * tap, not after a wait). Phones send the picture with the words; where a picture can't be sent (most
 * computers), the words and the link are copied, and a small "save the picture" link comes up beside it.
 */
async function share(button: HTMLButtonElement, words: string, picture: File | null, save: HTMLAnchorElement) {
  const text = `${words} ${SHARE.text}`;
  try {
    if (picture && navigator.canShare?.({ files: [picture] })) return await navigator.share({ files: [picture], title: SHARE.title, text: `${text} ${SHARE.url}` });
    if (navigator.share) return await navigator.share({ ...SHARE, text });
    await navigator.clipboard.writeText(`${text} ${SHARE.url}`);
    button.textContent = "link copy ho gaya ✓";
  } catch {
    // (closed the share sheet without sending, or no clipboard: nothing to do)
  } finally {
    if (picture && !navigator.canShare?.({ files: [picture] })) save.hidden = false;
  }
}

/** `brought`: what the picture shows besides the chit. `priyaAsked`: did she ask you back next Saturday (desktop/story.ts)? */
export function playEnding(brought: Brought, priyaAsked: boolean) {
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.append(style);

  const veil = document.createElement("div");
  veil.className = "ending";
  veil.innerHTML = `<h1></h1><p class="line"></p><div class="papers"><div class="chit"></div><div class="next"><u>agla Saturday</u><span>5 baje.</span><span class="who"></span></div></div><div class="send"><button class="share">&#128228; apni chit batch walon ko bhejo</button><a class="save" download="mummy-ki-chit.png" hidden>chit ki photo save karo</a></div><div class="credits"></div><p class="again"><span class="for-mouse">click</span><span class="for-touch">tap</span> to walk it again</p><div class="asks"><div class="chai"><a class="upi" href="${CHAI.upi}" target="_blank" rel="noopener"><span class="sign">&#9749; achha laga? ek cutting chai pila do</span><span class="small">India se ho? UPI se chai pilao</span></a><a class="card" href="${CHAI.card}" target="_blank" rel="noopener"><span>abroad? Buy Me a Coffee</span><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" loading="lazy" /></a></div></div>`;
  veil.querySelector("h1")!.textContent = TITLE;
  veil.querySelector(".line")!.textContent = LINE;
  // her chit, as it ended up: a tick by each line done (the ones left undone are fainter)
  const chit = veil.querySelector(".chit")!;
  for (const { errand, line } of CHIT) {
    const row = document.createElement("div");
    const done = errands.isDone(errand);
    row.className = done ? "done" : "";
    row.innerHTML = `<b>${done ? "✓" : ""}</b><span></span>`;
    row.querySelector("span")!.textContent = line;
    chit.append(row);
  }
  // (and yours, for next week: who'll be online, if she asked)
  veil.querySelector(".next .who")!.textContent = priyaAsked ? "Priya online :)" : "pakka.";
  const credits = veil.querySelector(".credits")!;
  for (const c of CREDITS) {
    const d = document.createElement("div");
    d.textContent = c;
    credits.append(d);
  }
  document.body.append(veil);
  // (reading its size makes the browser lay it out first, transparent, so the fade actually runs)
  void veil.offsetWidth;
  veil.classList.add("dark");
  const show = (selector: string, at: number) => setTimeout(() => veil.querySelector(selector)!.classList.add("shown"), at * 1000);
  show("h1", FADE + 1);
  show(".line", FADE + 3);
  show(".papers", FADE + 4.3);
  show(".credits", FADE + 5.5);
  show(".again", FADE + 8);
  show(".send", FADE + 6.5); // (right under the chit it sends: on a phone the foot of the card is below the screen's edge)
  show(".asks", FADE + 9);
  // (the chai link opens its own tab, and sharing is sharing: neither counts as the click that starts the walk again)
  veil.querySelector(".chai")!.addEventListener("click", (e) => e.stopPropagation());
  const shareButton = veil.querySelector<HTMLButtonElement>(".share")!, save = veil.querySelector<HTMLAnchorElement>(".save")!;
  // the chit as a picture, made while the card is still coming up
  let picture: File | null = null;
  setTimeout(() => void shareCardFile(brought).then((file) => {
    picture = file;
    if (file) save.href = URL.createObjectURL(file);
  }), (FADE + 5) * 1000);
  shareButton.addEventListener("click", (e) => {
    e.stopPropagation();
    void share(shareButton, shareWords(brought), picture, save);
  });
  save.addEventListener("click", (e) => e.stopPropagation());
  setTimeout(() => veil.addEventListener("click", () => location.reload()), (FADE + 8) * 1000);
}

const CSS = /* css */ `
/* (sizes follow the screen's height too, cqh: on a phone held sideways, about 340 px tall, the whole card
   has to fit. If a screen is shorter still, it scrolls: its top and bottom margins are "auto" rather than
   centring it, because a centred column taller than the screen is cut off at both ends, out of reach) */
.ending { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column; align-items: center;
  gap: clamp(6px, 2.4cqh, 18px); padding: 10px 16px; box-sizing: border-box; overflow-y: auto; touch-action: pan-y;
  background: #0b0a10; opacity: 0; transition: opacity ${FADE}s ease-in;
  color: #f1e6d2; font-family: Georgia, "Times New Roman", serif; text-align: center; cursor: default; }
.ending.dark { opacity: 1; }
.ending > * { opacity: 0; transition: opacity 2.5s; margin: 0; flex: none; }
.ending > .shown { opacity: 1; }
.ending h1 { margin-top: auto; font-size: clamp(30px, min(6cqw, 10cqh), 64px); font-weight: normal; font-style: italic; letter-spacing: 0.02em; }
.ending .line { font-size: clamp(16px, 2.2cqw, 22px); color: #d9c8a8; }
/* the chit: a scrap of her lined paper, a little crooked, two columns so it stays short on a phone */
.ending .papers { display: flex; align-items: center; justify-content: center; gap: 14px; }
/* your own scrap beside it: plain paper, black pen, the other way crooked */
.ending .next { display: flex; flex-direction: column; padding: 6px 12px 8px; transform: rotate(3deg); text-align: left; white-space: nowrap;
  color: #26221e; background: #efe9dc; font: clamp(12px, 1.5cqw, 15px)/1.4 ${HAND}; box-shadow: 2px 3px 10px rgba(0, 0, 0, 0.5); }
.ending .chit { display: grid; grid-template-columns: auto auto; gap: 1px 22px; padding: 8px 16px 9px 10px; transform: rotate(-1.2deg);
  text-align: left; color: #2b2a4a; background: repeating-linear-gradient(#f6ecd2 0 21px, #d9cfb4 21px 22px);
  font: clamp(12px, 1.5cqw, 15px)/22px ${HAND}; box-shadow: 2px 3px 10px rgba(0, 0, 0, 0.5); }
.ending .chit div { display: flex; gap: 5px; white-space: nowrap; opacity: 0.5; }
.ending .chit div.done { opacity: 1; }
.ending .chit b { width: 14px; flex: none; color: #2f7a32; font-size: 1.2em; }
.ending .credits { margin-top: clamp(4px, 3cqh, 30px); font: 13px/1.9 "Helvetica Neue", Arial, sans-serif; color: #8f8578; }
html.touch .ending .credits { font-size: 11px; line-height: 1.5; }
.ending .asks { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 14px;
  margin-top: clamp(4px, 1.6cqh, 14px); margin-bottom: auto; }
.ending .share { padding: 7px 16px; border-radius: 6px; border: 1.5px solid #d9c8a8; background: transparent; color: #f1e6d2;
  font: 600 15px "Helvetica Neue", Arial, sans-serif; cursor: pointer; }
.ending .share:hover { background: rgba(241, 230, 210, 0.12); }
.ending .send { display: flex; flex-direction: column; align-items: center; gap: 5px; }
.ending .save { color: #d9c8a8; font: 13px "Helvetica Neue", Arial, sans-serif; }
.ending .save[hidden] { display: none; }
.ending .again { margin-top: clamp(4px, 3.5cqh, 30px); font: 12px "Helvetica Neue", Arial, sans-serif; color: #6f675d; }
`;
