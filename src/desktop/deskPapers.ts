import { addStyles } from "./css";
import { YOU } from "./story";

/**
 * The bits of paper round the monitor, on the left (the yellow sticky note
 * that comes and goes is on the right: stickyNote.ts). They're there the
 * whole visit, as they'd be in any booth:
 *
 *   the owner's rules   typed, photocopied a hundred times, taped to the
 *                       side of the monitor
 *   your own scrap      the IDs you'd never remember, copied from the back
 *                       of a school notebook: yours, Priya's, Rohan's mail
 *   someone's scrap     left under the keyboard by whoever sat here before:
 *                       a roll number, for the results site that's still in
 *                       the address bar's list (sites/results.ts)
 *
 * Only to look at: clicks go through them to the booth behind (which leans
 * you back out, as a click there always does). They're as wide as the strip
 * beside the screen, and hidden when there's no strip to speak of (a narrow
 * window): `--side`, set by desktop.ts as it fits the screen to the window.
 */

/** The roll number the last customer left (the results site asks for the same one). */
export const LEFT_ROLL = "1284057";

export function deskPapers(): HTMLDivElement {
  addStyles("deskPapers", CSS);
  const el = document.createElement("div");
  el.className = "xp-papers";
  el.innerHTML = `
    <div class="rules"><b>NIYAM</b><ol><li>Pen drive pehle scan karwayein.</li><li>Printout ₹5 per page.</li><li>Chair pe pair na rakhein.</li><li>Samay poora hone par counter pe batayein.</li></ol><i>— Malik</i></div>
    <div class="mine"><u>IDs</u><span class="me"></span><span>P: priya_cute_angel</span><span>R: rohan_rockstar<br>&nbsp;&nbsp;&nbsp;@rediffitmail.com</span></div>
    <div class="left"><span>Roll No.</span><b></b><span>result 3 baje ke baad</span><s>2 baje</s></div>`;
  el.querySelector(".me")!.textContent = `meri: ${YOU.id}`;
  el.querySelector(".left b")!.textContent = LEFT_ROLL;
  return el;
}

const CSS = /* css */ `
.xp-papers { position: absolute; left: 6px; top: 7cqh; bottom: 5cqh; z-index: 2; width: calc(var(--side, 0px) - 12px); max-width: 200px;
  display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; pointer-events: none; }
.xp-papers.none { display: none; }
html.touch .xp-papers { top: 62px; } /* (below the "← wapas" button) */
.xp-papers > div { box-sizing: border-box; max-width: 100%; box-shadow: 2px 4px 8px rgba(0, 0, 0, 0.45); }
/* the rules: a photocopy, grey and a little skewed, two strips of yellowed tape */
.xp-papers .rules { position: relative; padding: 12px 9px 8px; background: #e9e6dc; color: #2a2a2a; transform: rotate(-1.5deg);
  font: 11px/1.35 "Courier New", Courier, monospace; }
.xp-papers .rules::before, .xp-papers .rules::after { content: ""; position: absolute; top: -6px; width: 34px; height: 14px;
  background: rgba(226, 205, 140, 0.75); }
.xp-papers .rules::before { left: 8px; transform: rotate(-8deg); }
.xp-papers .rules::after { right: 8px; transform: rotate(6deg); }
.xp-papers .rules b { display: block; text-align: center; letter-spacing: 0.2em; text-decoration: underline; }
.xp-papers .rules ol { margin: 5px 0 3px; padding-left: 17px; }
.xp-papers .rules li { margin-bottom: 3px; }
.xp-papers .rules i { display: block; text-align: right; }
/* yours: a corner torn off a ruled notebook, blue ballpoint */
.xp-papers .mine { display: flex; flex-direction: column; padding: 4px 9px 10px; transform: rotate(2deg); color: #1f3a8a;
  background: repeating-linear-gradient(#fbf7ea 0 19px, rgba(90, 130, 190, 0.35) 19px 20px) 0 4px; overflow-wrap: anywhere;
  font: 13px/20px "Noteworthy", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive;
  clip-path: polygon(0 0, 100% 0, 100% 100%, 88% 96%, 74% 100%, 60% 95%, 45% 100%, 30% 96%, 14% 100%, 0 95%); }
/* someone else's: plain paper, black pen, pressed hard, half under the keyboard */
.xp-papers .left { display: flex; flex-direction: column; padding: 7px 10px 9px; transform: rotate(-4deg); color: #26221e; background: #f3efe6;
  font: 13px/1.35 "Bradley Hand", "Noteworthy", "Segoe Print", "Comic Sans MS", cursive; }
.xp-papers .left b { font-size: 19px; letter-spacing: 0.08em; }
.xp-papers .left s { opacity: 0.6; }
html.touch .xp-papers .rules { display: none; } /* (a phone's screen is too short for all three) */
html.touch .xp-papers .mine, html.touch .xp-papers .left { font-size: 11px; }
`;
