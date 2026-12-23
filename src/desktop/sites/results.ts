import { LEFT_ROLL } from "../deskPapers";
import type { Nav, Page } from "../apps/xplorer";
import { addStyles } from "../css";
import { TypeField } from "../typing";

/**
 * The board's results site (made up), still in this PC's address bar from
 * whoever sat here before: type the roll number, Submit, and the server is
 * busy, as it was for everyone on result day. Keep trying and it lets you
 * in: somebody's marksheet, passed in Maths by the skin of his teeth.
 *
 * Pages:  (home)  result
 */

const SITE = "www.rajboardresults.com";
/** The roll number the last customer left in the box (and on a scrap under the keyboard: deskPapers.ts). */
const ROLL = LEFT_ROLL;
/** It answers on this try (the tries before it: "server busy"). */
const LETS_YOU_IN = 3;
let tries = 0;

export function results(path: string, nav: Nav): Page | null {
  addStyles("results", CSS);
  if (path === "") return home(nav);
  if (path === "result") return ++tries >= LETS_YOU_IN ? marksheet(nav) : busy(nav);
  return null;
}

function frame(main: HTMLElement): HTMLDivElement {
  const body = document.createElement("div");
  body.className = "br";
  body.innerHTML = `<div class="br-head"><div class="seal">बोर्ड</div><div><b>BOARD OF SECONDARY EDUCATION</b><br>Secondary Examination Result 2007</div></div>
    <marquee class="br-news" scrollamount="3">Result of Secondary Examination declared · Due to heavy traffic the site may be slow · Marksheets will be sent to schools · Supplementary forms from 15th</marquee>`;
  body.append(main);
  const foot = document.createElement("div");
  foot.className = "br-foot";
  foot.textContent = "Disclaimer: The result shown here is for immediate information only. Hits today: 4,82,113";
  body.append(foot);
  return body;
}

function home(nav: Nav): Page {
  const main = document.createElement("div");
  main.className = "br-main";
  main.innerHTML = `<table><tr><td>Roll Number :</td><td class="roll"></td></tr><tr><td></td><td><span class="xp-button go">Submit</span></td></tr></table>
    <p class="small">Enter your 7 digit roll number as printed on the admit card.</p>`;
  const roll = new TypeField(ROLL);
  main.querySelector(".roll")!.append(roll.el);
  const go = () => roll.complete && nav.go(`${SITE}/result`);
  roll.onEnter = go;
  main.querySelector(".go")!.addEventListener("click", go);
  return { title: "Secondary Examination Result 2007", body: frame(main), keys: (e) => roll.key(e) };
}

function busy(nav: Nav): Page {
  const main = document.createElement("div");
  main.className = "br-main";
  main.innerHTML = `<p class="busy">SERVER BUSY</p><p>Too many users are checking their result at this time.<br>Please try again after some time.</p>
    <p><u>« Try again</u></p><p class="small"></p>`;
  main.querySelector(".small")!.textContent = `Attempt ${tries}. Error 503: Service Unavailable`;
  main.querySelector("u")!.addEventListener("click", () => nav.go(`${SITE}/result`));
  return { title: "Server Busy", body: frame(main) };
}

/** Somebody's result: through, with grace marks in Maths. */
function marksheet(nav: Nav): Page {
  const main = document.createElement("div");
  main.className = "br-main";
  const marks: [string, number, string][] = [["Hindi", 61, ""], ["English", 47, ""], ["Sanskrit", 64, ""], ["Science", 52, ""], ["Social Science", 58, ""], ["Mathematics", 33, "G"]];
  const total = marks.reduce((n, [, m]) => n + m, 0);
  main.innerHTML = `<table class="who"><tr><td>Roll Number</td><td><b>${ROLL}</b></td></tr><tr><td>Name</td><td><b>MUKESH KUMAR SAINI</b></td></tr>
      <tr><td>Father's Name</td><td>RAMESH CHAND SAINI</td></tr><tr><td>School</td><td>GOVT. SEC. SCHOOL, KEKRI ROAD</td></tr></table>
    <table class="marks"><tr><th>Subject</th><th>Max.</th><th>Marks</th></tr>${marks.map(([s, m, g]) => `<tr><td>${s}</td><td>100</td><td>${m}${g ? ` <sup>${g}</sup>` : ""}</td></tr>`).join("")}
      <tr class="sum"><td>Total</td><td>600</td><td>${total}</td></tr></table>
    <p class="pass">Result: PASS · Second Division (${((total / 600) * 100).toFixed(2)}%)</p>
    <p class="small"><sup>G</sup> Passed with grace marks.</p><p><u>« Check another roll number</u></p>`;
  main.querySelector("u")!.addEventListener("click", () => nav.go(SITE));
  return { title: `Result: ${ROLL}`, body: frame(main) };
}

const CSS = /* css */ `
.br { min-height: 100%; font: 12px "Times New Roman", serif; color: #000; background: #f4f1e4; }
.br-head { display: flex; align-items: center; gap: 12px; padding: 10px 14px; color: #fff; background: #7a1010; font-size: 13px; line-height: 1.4; }
.br-head b { font-size: 17px; letter-spacing: 0.5px; }
.br-head .seal { width: 46px; height: 46px; flex: none; display: flex; align-items: center; justify-content: center; border-radius: 50%;
  color: #7a1010; background: #f1d98a; box-shadow: 0 0 0 2px #7a1010, 0 0 0 4px #f1d98a; font: bold 13px serif; }
.br-news { display: block; padding: 3px 0; color: #7a1010; background: #f1d98a; font-weight: bold; }
.br-main { padding: 18px 24px; font-size: 14px; }
.br-main td { padding: 5px 10px 5px 0; }
.br-main .roll .xp-field { min-width: 110px; font: 14px "Courier New", monospace; }
.br-main .busy { color: #c00000; font: bold 22px Arial, sans-serif; }
.br-main u { color: #00c; }
.br .small { color: #555; font-size: 11px; }
.br-main .marks { margin-top: 10px; border-collapse: collapse; }
.br-main .marks th, .br-main .marks td { padding: 4px 16px; border: 1px solid #555; text-align: left; }
.br-main .marks th { background: #e3dcc0; }
.br-main .marks .sum td { font-weight: bold; }
.br-main .pass { color: #0a6a0a; font-weight: bold; font-size: 15px; }
.br-foot { padding: 10px 14px; color: #555; font-size: 10px; border-top: 1px solid #c8c2a6; }
`;
