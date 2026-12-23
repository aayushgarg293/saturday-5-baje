/**
 * The front page: a shop's rolling shutter with the game's name painted on
 * it (its look is in index.html, #front, so it shows the moment the page
 * opens, before this code has even downloaded).
 *
 *   loading   the shutter is down: "Ruko, dukaan khul rahi hai…"
 *   ready     the town is built: the shutter goes half up, the bazaar at
 *             sunset under it (a picture: public/front/bazaar.jpg), "Click"
 *   open      the click caught the mouse: the shutter rolls all the way up,
 *             the picture fades, and the real town is behind it
 *
 * After that it's gone for good: Esc brings up the small pause screen
 * (#start), not this.
 */

const front = document.querySelector<HTMLDivElement>("#front");
let opened = front === null;
/** The mark index.html leaves while the game loads on a touch screen, to notice a load that died halfway. */
const LOADING = "saturday-5-baje:loading";

/** Is the front page still up? (The game stays paused while it is.) */
export const frontIsUp = () => !opened;

/**
 * Waits until the browser has drawn the front page at least once, shutter down. Building the town takes
 * a few seconds, and nothing on the page can be drawn while it goes on: without this, a phone could show
 * a blank screen all that time. (A tab in the background never draws, so it waits a moment at most.)
 */
export function frontDrawn(): Promise<void> {
  return new Promise((done) => {
    requestAnimationFrame(() => setTimeout(done)); // (the page is drawn just after this frame's callbacks)
    setTimeout(done, 300);
  });
}

/** The town is built: up goes the shutter, half way; a click on it (not on the chai link) calls `onClick`. */
export function frontReady(onClick: () => void) {
  // (loading went through: index.html stops watching for a load that dies halfway)
  try {
    localStorage.removeItem(LOADING);
  } catch {}
  if (!front) return;
  // (the load went wrong on the way, after all: the shutter stays down with its message: render/memory.ts)
  if (document.documentElement.classList.contains("load-failed")) return;
  front.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) return; // (the chai link opens its own tab)
    onClick();
  });
  // (reading its size first makes sure the browser has drawn it shut, so the lift actually animates)
  void front.offsetWidth;
  front.classList.add("ready");
}

/**
 * A walk saved from before (core/save.ts): a note stuck on the shutter says how far you'd got (`where`: the
 * time it was, and how much of the chit was done), the shutter says you'll pick up from there, with a small
 * "start over" under it (`startOver`).
 */
export function frontResuming(startOver: () => void, where: { time: string; done: number; of: number }) {
  if (!front) return;
  const click = front.querySelector(".go .click");
  if (click) click.innerHTML = `<span class="for-mouse">Click karo</span><span class="for-touch">Tap karo</span>, wahin se chalo`;
  const note = document.createElement("div");
  note.className = "resume";
  note.innerHTML = `<u>yahan tak aaye the:</u><span></span><span></span>`;
  note.children[1].textContent = `shaam ke ${where.time} baje`;
  note.children[2].textContent = where.done ? `chit ke ${where.of} mein se ${where.done} kaam ho gaye` : "chit abhi poori baaki hai";
  Object.assign(note.style, {
    display: "inline-flex", flexDirection: "column", margin: "0 auto 12px", padding: "6px 16px 8px", transform: "rotate(-2deg)",
    background: "#ffef8a", color: "#2b2a4a", font: '15px/1.4 "Noteworthy", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive',
    boxShadow: "2px 4px 8px rgba(0, 0, 0, 0.45)", textAlign: "left", textShadow: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  front.querySelector(".go")?.prepend(note);
  const over = document.createElement("a");
  over.className = "over";
  over.href = "#";
  over.textContent = "ya naye sire se shuru karo";
  over.addEventListener("click", (e) => {
    e.preventDefault();
    startOver();
  });
  front.querySelector(".go")?.append(over);
}

/** Roll it all the way up and away (once the mouse is caught and the game is running). */
export function openFront() {
  if (opened || !front) return;
  opened = true;
  front.classList.add("open");
  window.setTimeout(() => front.remove(), 2500);
}
