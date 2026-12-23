import { ICONS } from "./apps/basic";
import type { Kit } from "./kit";

/**
 * "5 minutes left": the cafe's timer software (CyberTime, the strip in the
 * corner: cafeTimer.ts) warns you as your hour runs out, and offers another
 * half hour. Say yes and the bill goes up as the board on the wall says
 * (₹10 a half hour after the first hour); say no and it asks once more when
 * the hour is up. It never throws you off: the owner does that, at the
 * counter, with the bill.
 */

/** Minutes used when it first warns, and when the hour's up. */
const WARN_AT = 55, HOUR = 60;

export class TimeUp {
  private warned = false;
  private asked = false;

  /** `logOff`: the Start menu's Log Off (its "are you sure?" box). */
  constructor(private kit: Kit, private logOff: () => void) {}

  /** Every frame on the computer: `used` game minutes so far. */
  update(used: number) {
    if (this.kit.tasks.isDone("timeExtended")) return;
    if (!this.warned && used >= WARN_AT && used < HOUR) {
      this.warned = true;
      this.ask("Your 1 hour is about to finish. <b>5 minutes left.</b>", "No, I'll log off");
    } else if (!this.asked && used >= HOUR) {
      this.asked = this.warned = true;
      this.ask("<b>Your 1 hour is over.</b> Please extend your time, or log off and pay at the counter.", "Log Off");
    }
  }

  private ask(message: string, no: string) {
    const body = document.createElement("div");
    body.className = "xp-dialog";
    body.innerHTML = `<div class="facts"><div class="pic" style="background:${ICONS.logoff}"></div><div>
        <div></div><div style="margin-top:6px">Extend by 30 minutes for ₹10 more?</div></div></div>
      <div class="buttons"><span class="xp-button extend">Extend ½ hour</span> <span class="xp-button later"></span></div>`;
    body.querySelector(".facts div div")!.innerHTML = message;
    body.querySelector(".later")!.textContent = no;
    const win = this.kit.wm.open({ id: "timeup", title: "CyberTime", icon: ICONS.logoff, x: 240, y: 190, w: 340, h: 160, content: body });
    this.kit.sounds.play("ding");
    body.querySelector(".extend")!.addEventListener("click", () => {
      this.kit.wm.close(win);
      this.kit.tasks.complete("timeExtended"); // (the sticky note about the hour goes too: stickyNote.ts)
      this.kit.toast("CyberTime\nExtended by 30 minutes. ₹10 extra");
    });
    body.querySelector(".later")!.addEventListener("click", () => {
      this.kit.wm.close(win);
      if (no === "Log Off") this.logOff();
    });
  }
}
