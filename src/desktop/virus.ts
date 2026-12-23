import type { Kit } from "./kit";

/**
 * The cafe PC's gift to every pen drive plugged into it: "New Folder.exe",
 * the worm that looked like a folder. Open your pen drive (F:) and the
 * antivirus (Kavach, made up) pops up to say so, as it did on every cafe
 * machine: Clean takes it off; Ignore leaves it, and it goes out with the
 * photo you mail to Rohan (he notices: story.ts, REACTIONS "virusMailed").
 */

const ICON = "radial-gradient(circle at 50% 40%, #fff 0 18%, transparent 19%), linear-gradient(#e53935, #8e1f14)";

let infected = true;
/** Called when it's cleaned off (the pen drive's window redraws). */
const onClean = new Set<() => void>();

/** Is the worm still on your pen drive? */
export const penDriveInfected = () => infected;
export const whenCleaned = (fn: () => void) => onClean.add(fn);

/** The antivirus's warning, a moment after the pen drive is opened (while the worm's still on it). */
export function warnOfWorm(kit: Kit) {
  if (!infected) return;
  setTimeout(() => {
    if (!infected) return;
    const body = document.createElement("div");
    body.className = "xp-dialog";
    body.innerHTML = `<div class="facts"><div class="pic" style="background:${ICON}"></div><div>
        <div class="what" style="color:#b00000">Threat detected!</div>
        <div>File: <b>F:\\New Folder.exe</b></div><div>Name: Worm.AutoRun.NewFolder</div>
        <div style="margin-top:6px">This computer has copied a worm to your removable disk.</div></div></div>
      <div class="buttons"><span class="xp-button clean">Clean</span> <span class="xp-button ignore">Ignore</span></div>`;
    const win = kit.wm.open({ id: "kavach", title: "Kavach AntiVirus 2007", icon: ICON, x: 250, y: 200, w: 350, h: 190, content: body });
    kit.sounds.play("knock");
    body.querySelector(".ignore")!.addEventListener("click", () => kit.wm.close(win));
    body.querySelector(".clean")!.addEventListener("click", () => {
      kit.wm.close(win);
      infected = false;
      for (const fn of onClean) fn();
      kit.toast("Kavach AntiVirus\n1 threat removed from F:");
    });
  }, 1200);
}
