import { touchFirst } from "../core/device";
import type { Errand } from "../core/errands";
import { HAND } from "./chit";

/**
 * A parchi: the slip of paper you're handed with each thing on Mummy's chit.
 * The dry cleaner's tag, the chemist's bill, the cafe owner's page torn from
 * his bill book. It comes up at the left of the screen for a few seconds as
 * the thing is done, then it's in your pocket; the ones you've collected are
 * drawn round the chit on the picture you can send at the end (ui/shareCard.ts).
 *
 * All made up, like every name in the game.
 */

export type Parchi = {
  /** Printed across the top: whose slip it is. */
  shop: string;
  /** What's written on it, a line each. */
  lines: string[];
  /** The last line, underlined: what it came to. */
  total: string;
  /** A rubber stamp across the corner, if it has one. */
  stamp?: string;
};

/** The slip for each errand (the cafe's is made when you pay: `cafeBill`). */
export const PARCHIS: Record<Exclude<Errand, "cafe">, Parchi> = {
  kapde: { shop: "Modern Dry Cleaners", lines: ["Tag No. 417", "Mathur ji: 5 kapde, press", "starch zyada"], total: "khaate mein likha", stamp: "DELIVERED" },
  dawai: { shop: "Reliable Medical Store", lines: ["Dettal × 1", "Krocin × 1 patta"], total: "₹20", stamp: "PAID" },
  stampPaper: { shop: "Typing · Court ke bahar", lines: ["stamp paper: 1 panna", "typing, carbon copy ke saath"], total: "₹15" },
  parcel: { shop: "Bus Parcel Raseed", lines: ["Jaipur se · 6:30 wali bus", "Mathur: 1 nag", "lene wale ke dastkhat ✍"], total: "bhada: diya hua", stamp: "RECEIVED" },
  sabzi: { shop: "Sabzi ka hisaab", lines: ["tamatar ½ kilo: ₹10", "dhaniya-mirchi: free :)"], total: "₹10" },
};

/** The cafe owner's bill: your booth, how long you sat, what it came to (the rates: desktop/cafeTimer.ts). */
export function cafeBill(booth: number, minutes: number, rupees: number): Parchi {
  const halves = Math.max(1, Math.ceil(minutes / 30 - 1e-6));
  const lines = [`Booth ${booth} · ${Math.round(minutes)} minute`];
  if (halves === 1) lines.push("aadha ghanta: ₹15");
  else lines.push("1 ghanta: ₹20");
  if (halves > 2) lines.push(`+ ${halves - 2} × aadha ghanta: ₹${(halves - 2) * 10}`);
  return { shop: "Cyber Cafe · Pehli Manzil", lines, total: `₹${rupees}`, stamp: "PAID" };
}

let box: HTMLDivElement | null = null;
let hideTimer = 0;

/** Hold `parchi` up at the left of the screen for `seconds`. */
export function showParchi(parchi: Parchi, seconds = 6) {
  if (!box) {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);
    box = document.createElement("div");
    box.className = "parchi";
    document.body.append(box);
  }
  box.innerHTML = `<div class="shop"></div><div class="lines"></div><div class="total"></div>`;
  box.querySelector(".shop")!.textContent = parchi.shop;
  for (const line of parchi.lines) box.querySelector(".lines")!.append(Object.assign(document.createElement("div"), { textContent: line }));
  box.querySelector(".total")!.textContent = parchi.total;
  if (parchi.stamp) box.append(Object.assign(document.createElement("div"), { className: "stamp", textContent: parchi.stamp }));
  box.classList.toggle("touch", touchFirst);
  // (reading its size makes the browser lay it out first, so the fade runs even in a tab that isn't drawing)
  void box.offsetWidth;
  box.classList.add("shown");
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => box!.classList.remove("shown"), seconds * 1000);
}

const CSS = /* css */ `
/* a small page off a bill book: off-white, a printed heading, ballpoint under it, a rubber stamp */
.parchi { position: fixed; z-index: 6; left: 3%; top: 26%; width: min(210px, 30cqw); padding: 10px 14px 14px; box-sizing: border-box;
  background: #f4efe2; color: #1f3a8a; font: 16px/1.45 ${HAND}; transform: rotate(-3deg) translateY(12px); transform-origin: top left;
  box-shadow: 2px 4px 10px rgba(30, 20, 10, 0.4); opacity: 0; transition: opacity 0.4s, transform 0.4s; pointer-events: none;
  clip-path: polygon(0 3%, 6% 0, 14% 3%, 23% 0, 32% 3%, 41% 0, 50% 3%, 59% 0, 68% 3%, 77% 0, 86% 3%, 94% 0, 100% 3%, 100% 100%, 0 100%); }
.parchi.shown { opacity: 1; transform: rotate(-3deg); }
.parchi.touch { top: 16%; transform: rotate(-3deg) scale(0.78) translateY(12px); }
.parchi.touch.shown { transform: rotate(-3deg) scale(0.78); }
.parchi .shop { margin: 4px 0 6px; padding-bottom: 4px; border-bottom: 1.5px solid #8a2a2a; color: #8a2a2a;
  font: 700 12px/1.3 "Helvetica Neue", Arial, sans-serif; letter-spacing: 0.06em; text-transform: uppercase; text-align: center; }
.parchi .total { margin-top: 6px; padding-top: 3px; border-top: 1px solid rgba(31, 58, 138, 0.5); text-align: right; font-weight: 700; }
.parchi .stamp { position: absolute; left: 12px; bottom: 9px; padding: 1px 7px; border: 2px solid rgba(150, 40, 60, 0.7); border-radius: 4px;
  color: rgba(150, 40, 60, 0.75); font: 800 12px "Helvetica Neue", Arial, sans-serif; letter-spacing: 0.1em; transform: rotate(-9deg); }
`;
