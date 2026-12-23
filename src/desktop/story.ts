import type { Thread } from "./thread";

/**
 * THE STORY ON THE COMPUTER, as data (BRIEF.md: "The story on the computer").
 * Edit freely: the words, the pauses, the times. The engine that plays it
 * is `thread.ts`; what each kind of step does is explained there.
 *
 * A quick guide to the steps:
 *   { they: "hiii" }          they type for a moment ("typing…"), then it arrives
 *   { you: [...] }            your turn: pick one reply, type it out, Enter sends.
 *                             A reply's `then` plays only if you picked it.
 *   { wait: 5 }               nothing for 5 seconds (real seconds)
 *   { hesitate: 4 }           they start typing… then stop, and say nothing
 *   { time: "5:05" }          the clock moves on to 5:05 pm
 *   { status: "offline" }     they go offline / idle / online
 *   { buzz: true }            BUZZ! (the window shakes)
 *   { mark: "rohanBrb" }      note a moment, so another conversation can wait
 *                             for it (a `waitFor`, or a thread's `start.when`)
 *   { if: "toldRohan", then: [...], else: [...] }
 *                             remembering: `then` plays only if that mark was
 *                             reached (or that task done). A reply leaves a
 *                             mark by putting one in its own `then`.
 *   { waitFor: "songSent", … } wait until you've done a task (Priya has the
 *                             song), with nudges meanwhile, then `done` plays;
 *                             or after `giveUpAfter` seconds, `notDone`
 *
 * The tasks: "songSent" (a Jab We Mate song sent to Priya with Yaaho!'s
 * Send File; the songs come from SongzPK in Internet Xplorer), and
 * "photoMailed" (the team photo from the pen drive, mailed to Rohan with
 * Rediffit Mail).
 *
 * The two conversations take turns around each other: Rohan comes online
 * once the song moment is over; Priya's later lines wait for Rohan's "brb"
 * and his return, so the two windows are busy at the same time.
 *
 * Chat style, as people typed then: lowercase, Hinglish in Roman letters,
 * "kk", "brb", "gtg", "lol", ":P", "hiii", too many "!!!".
 */

/** Your Yaaho! ID. */
export const YOU = { id: "cricket_king_07", status: "Available", picture: "team" };

/** The status messages you can pick (click your status at the top of the friends list). */
export const STATUSES = ["Available", "Busy", "cafe me hu, 1 ghanta bas", "India jeetega!!", "~ rail gaadi dil waali ~", "BRB"];

export type Presence = "online" | "idle" | "offline";
export type Buddy = {
  id: string;
  presence: Presence;
  message: string;
  /** Their display picture (a painter in photos.ts); none: Yaaho!'s grey nobody. */
  picture?: string;
  /** Not on your friends list: someone who messages you out of nowhere (shown under "Others" once they have). */
  stranger?: boolean;
};

/** The friends list, in order. */
export const BUDDIES: Buddy[] = [
  { id: "priya_cute_angel", presence: "online", message: "exams khatam!!! :D", picture: "flowers" },
  { id: "sunny_4_six", presence: "online", message: "India jeetega!!", picture: "stadium" },
  { id: "vicky_the_rocker", presence: "idle", message: "Rodies audition next month!!", picture: "blurry" },
  { id: "rohan_rockstar", presence: "offline", message: "PUNE :)", picture: "pune" },
  { id: "neha_sweetu", presence: "offline", message: "~*~ smile always ~*~", picture: "diwali" },
  { id: "ankit_bhaiya", presence: "offline", message: "Prison Brake S3 anyone??", picture: "farewell" },
  { id: "lonely_raj_143", presence: "online", message: "", stranger: true },
];

/** Priya from tuition: they've never really talked. She's online "till 6". */
const priya: Thread = {
  buddy: "priya_cute_angel",
  start: { after: 6 }, // seconds after Yaaho! has signed in (she's been waiting to see you come online)
  steps: [
    { time: "4:48" },
    { they: "hiii" },
    { you: [
      { say: "hi" },
      { say: "hiii :)" },
      { say: "hello!!", then: [{ they: "lol hello" }] },
    ] },
    { hesitate: 3 },
    { wait: 2 },
    { they: "tuition ka homework kiya?" },
    { you: [
      { say: "nahi yaar :(", then: [{ they: "same :P" }] },
      { say: "haan, bas sum 14 nahi hua", then: [{ they: "mera bhi nahi hua!!" }, { they: "sir pakka daantenge" }] },
      { say: "kaunsa homework?? :P", then: [{ they: "lol" }, { they: "chapter 5 ke 20 sums the" }] },
    ] },
    { time: "4:55" },
    { wait: 4 },
    { they: "tum yaaho pe kabhi dikhte nahi" },
    { you: [
      { say: "ghar pe net nahi hai, cafe aana padta hai", then: [{ they: "same, mere ghar pe bhi nahi :(" }] },
      { say: "saturday ko aata hu bas", then: [{ they: "acha" }] },
      { say: "ab dikhunga :)", then: [{ they: ":)" }] },
    ] },
    { wait: 5 },
    { they: "tumne Jab We Mate dekhi?" },
    { you: [
      { say: "haan!! 2 baar", then: [{ they: "me 3 baar :D" }] },
      { say: "nahi abhi tak", then: [{ they: "dekhna!! bahut acchi hai" }, { mark: "notSeenFilm" }] },
      { say: "haan, train wala scene best hai", then: [{ they: "haan!!! same" }] },
    ] },
    { time: "5:05" },
    { hesitate: 4 },
    { they: "uske gaane bhi mast hai" },
    { you: [
      { say: "haan" },
      { say: "mere paas mp3 hai, pen drive me de dunga", then: [{ they: "sachii?? thanks!!" }] },
      { say: "tumhe kaunsa pasand hai?", then: [{ they: "sab :P" }] },
    ] },
    { wait: 4 },
    // the song: he has to find it, download it, and send it (a task: see the top)
    { they: "wo train wala gaana hai tumhare paas?" },
    { they: "yaaho pe bhej do na plzzz" },
    { you: [
      { say: "haan abhi bhejta hu" },
      { say: "ruk, dhundhta hu" },
      { say: "rail gaadi wala? haan", then: [{ they: "haan wahi!!" }] },
    ] },
    { they: "songzpk pe sab milta hai" },
    { mark: "songAsked" }, // (the sticky note beside the screen: stickyNote.ts)
    { waitFor: "songSent", nudges: ["??", "mila?", "hello"], giveUpAfter: 300,
      done: [
        { they: "mil gaya!!! thanks :D" },
        { they: "repeat pe sun rahi hu" },
        // (she remembers you haven't seen it)
        { if: "notSeenFilm", then: [{ they: "ab film bhi dekh lena, gaana sunke mann karega :P" }] },
        // (her scrap is on Yorkut from now: sites/yorkut.ts)
        { they: "yorkut pe scrap bhi kiya hai tumhe, dekhna :P" },
      ],
      notDone: [{ they: "koi nahi, tuition me pen drive me de dena :)" }] },
    { mark: "songMoment" }, // (Rohan comes online soon after this)
    { wait: 6 },
    // what she nearly says here, she says at 6, just before she goes ("acha wo jo bolna tha", below)
    { they: "acha sunn" },
    { hesitate: 5 },
    { they: "kuch nahi :P" },
    { you: [
      { say: "bolo na", then: [{ hesitate: 3 }, { they: "baad me bataungi" }] },
      { say: "?", then: [{ they: "kuch nahi sach me :P" }] },
      { say: "ok :P" },
    ] },
    { time: "5:15" },
    { wait: 5 },
    { they: "6 baje tak hi online hu, fir tuition ka kaam" },
    // (quiet while you catch up with Rohan; back when he goes brb)
    { waitFor: "rohanBrb", giveUpAfter: 400 },
    { time: "5:40" },
    { they: "Dil Mil Gaye Yaar dekhte ho?" },
    { you: [
      { say: "haan kabhi kabhi", then: [{ they: "kal wala episode!!! omg" }] },
      { say: "didi dekhti hai, to thoda sa", then: [{ they: "lol" }] },
      { say: "nahi, cricket dekhta hu", then: [{ they: "boring :P" }] },
    ] },
    // (she's noticed too: Rohan asked the same about her a minute ago)
    { wait: 3 },
    { they: "waise kis se baat kar rahe ho? reply late aa raha hai :P" },
    { you: [
      { say: "rohan. pune chala gaya, mera best friend", then: [{ they: "ohh wo cricket wala rohan?" }, { they: "tuition me sab usko miss karte hai" }] },
      { say: "ek dost hai, pune se", then: [{ they: "acha :)" }] },
      { say: "kisi se nahi :P", then: [{ they: "haan haan :P" }] },
    ] },
    { waitFor: "rohanBack", giveUpAfter: 120 },
    { wait: 8 },
    { time: "6:00" },
    { they: "arre 6 baj gaye" },
    // what she nearly said earlier ("acha sunn… kuch nahi :P")
    { they: "acha wo jo bolna tha..." },
    { hesitate: 4 },
    { they: "next saturday bhi aana. 5 baje. me online rahungi :)" },
    { you: [
      { say: "pakka :)", then: [{ they: ":)" }] },
      { say: "5 baje. pakka", then: [{ they: "late mat hona :P" }] },
      { say: "dekhta hu :P", then: [{ they: "dekhta hu nahi, aana :P" }] },
    ] },
    { mark: "priyaAsked" },
    { they: "gtg... see u in tuition :)" },
    { you: [
      { say: "bye :)" },
      { say: "bye!! tuition me milte hai" },
      { say: "ok... bye" },
    ] },
    { they: "byee" },
    { status: "offline" },
    { mark: "priyaGone" },
  ],
};

/**
 * Rohan, the best friend who moved to Pune (the spine of the story). Their
 * promise: every Saturday, 5 pm, here. Today is the first Saturday, and
 * he's late too.
 */
const rohan: Thread = {
  buddy: "rohan_rockstar",
  start: { when: "songMoment", after: 12 },
  steps: [
    { time: "5:25" },
    { status: "online" },
    { wait: 3 },
    { they: "oyeeee" },
    { they: "sorry late ho gaya, yahan cafe me light chali gayi thi" },
    { you: [
      { say: "kab se wait kar raha tha!!", then: [{ they: "sorry bhai :(" }] },
      { say: "koi nahi yaar" },
      { say: "aa gaya finally :P", then: [{ they: "lol" }] },
    ] },
    { they: "kaisa hai?" },
    { you: [
      { say: "theek hu. tu bata, pune kaisa hai?" },
      { say: "bore ho raha hu tere bina", then: [{ they: "same yaar" }] },
      { say: "mast. tu bata" },
    ] },
    { hesitate: 3 },
    { they: "pune bada hai yaar. sab english me baat karte hai school me" },
    { they: "itne dost bhi nahi bane abhi tak" },
    { you: [
      { say: "ban jayenge, tension mat le" },
      { say: "wahan bhi cricket khel", then: [{ they: "yahan sab football khelte hai lol" }] },
      { say: "wapas aaja :P", then: [{ they: "kaash" }] },
    ] },
    { wait: 3 },
    { they: "prison brake ka season 3 dekha?" },
    { you: [
      { say: "haan!!! wo tattoo wala scene", then: [{ they: "bhai kya dimaag hai uska" }] },
      { say: "nahi, ghar pe cable nahi aata", then: [{ they: "cd le le, yahan sab ke paas hai" }] },
      { say: "spoiler mat dena!!", then: [{ they: "lol ok" }] },
    ] },
    { they: "yorkut pe pune ki photos daali hai, dekhi?" },
    { you: [
      { say: "haan dekhi", then: [{ they: "school wali mast hai na" }] },
      { say: "abhi dekhta hu", then: [{ they: "album me hai, meri profile pe" }] },
      { say: "wo sab kaun hai photo me?", then: [{ they: "school ke log" }] },
    ] },
    { time: "5:35" },
    { they: "aur team kaisi hai mere bina? :P" },
    { you: [
      { say: "bekaar, har match haar rahe hai", then: [{ they: "hahaha obviously" }] },
      { say: "tu hota to jeet jaate", then: [{ they: ":)" }] },
      { say: "sunny captain ban gaya lol", then: [{ they: "sunny??? lol team gayi" }] },
    ] },
    // the photo: from the pen drive, by Rediffit Mail (a task: see the top)
    { they: "acha sun, wo team wali photo mail kar na" },
    { they: "yahan sab ko dikhani hai apni team" },
    { they: "rediffit pe, rohan_rockstar@rediffitmail.com" },
    { mark: "photoAsked" },
    { you: [
      { say: "haan pen drive me hai, abhi bhejta hu" },
      { say: "ruk bhejta hu" },
      { say: "pehle ye bata school kaisa hai", then: [{ they: "bekaar. pehle photo :P" }] },
    ] },
    { waitFor: "photoMailed", nudges: ["bheja?", "oye", "photo???"], giveUpAfter: 300,
      done: [{ they: "aa gaya!!!" }, { they: "sab kitne mast lag rahe hai" }, { they: "sunny ka haircut dekh lol" }],
      notDone: [{ they: "chal koi nahi, baad me bhej dena" }] },
    { mark: "photoMoment" },
    { wait: 3 },
    { they: "kiske saath chat kar raha hai?? :P" },
    { they: "reply late de raha hai" },
    { you: [
      { say: "kisi ke saath nahi yaar", then: [{ they: "haan haan :P" }] },
      { say: "tuition wali ek ladki...", then: [{ they: "oyeeee!!! :P :P" }, { they: "naam bata" }, { mark: "toldRohan" }] },
      { say: "tu nahi jaanta usko", then: [{ they: "matlab koi hai!!! :P" }] },
    ] },
    { wait: 3 },
    { they: "brb, papa ko computer chahiye 5 min" },
    { status: "idle" },
    { mark: "rohanBrb" }, // (Priya's turn meanwhile: she has two things to say, so not long after them)
    { wait: 38 },
    { status: "online" },
    { buzz: true },
    { they: "aa gaya" },
    { mark: "rohanBack" },
    { they: "metoob pe T20 final ka last over dekh, abhi bhi goosebumps" },
    { you: [
      { say: "dekh raha hu... load ho raha hai", then: [{ they: "lol cafe ka net" }] },
      { say: "100 baar dekh chuka hu" },
      { say: "cafe me nahi chalta, bahut slow hai", then: [{ they: "yahan bhi same :(" }] },
    ] },
    { they: "rakhi pe ajmer aaunga shayad!!" },
    { you: [
      { say: "sachii??? pakka aana", then: [{ they: "papa se baat karunga" }] },
      { say: "phir match rakhte hai colony me", then: [{ they: "haan!!! purani team" }] },
      { say: "pune ki bhakarwadi le aana :P", then: [{ they: "lol pakka" }] },
    ] },
    { waitFor: "priyaGone", giveUpAfter: 90 },
    { wait: 6 },
    { time: "6:10" },
    { they: "ok mummy bula rahi, khana ready hai" },
    { they: "next saturday pakka?" },
    { you: [
      { say: "pakka!!" },
      { say: "pakka. 5 baje. late mat hona", then: [{ they: "tu bhi :P" }] },
      { say: "haan bhai pakka" },
    ] },
    // (he remembers what you let slip about who you were chatting with)
    { if: "toldRohan", then: [{ they: "aur next saturday us tuition wali ka naam bhi batana padega :P" }] },
    { they: "bye :)" },
    { status: "offline" },
  ],
};

/** Sunny, from the colony team: busy with the match. Only if you message him. */
const sunny: Thread = {
  buddy: "sunny_4_six",
  start: "whenYouOpenTheChat",
  steps: [
    { you: [{ say: "hi" }, { say: "kya kar raha hai" }, { say: "oye sunny" }] },
    { they: "match dekh raha hu" },
    { they: "baad me baat karte" },
    { status: "idle" },
  ],
};

/**
 * A stranger, out of nowhere, as one always did on Yaaho!: "asl?" (age, sex,
 * location). Tell the truth and he's gone; ask first and he's an 18-year-old
 * girl from Mumbai who wants your number.
 */
const stranger: Thread = {
  buddy: "lonely_raj_143",
  // while the song crawls down (download.ts marks "downloadStarted"): something to do meanwhile
  start: { when: "downloadStarted", after: 5 },
  steps: [
    { they: "hi" },
    { wait: 2 },
    { they: "asl?" },
    { you: [
      { say: "16 m ajmer", then: [{ they: "oh m" }, { they: "bye" }] },
      { say: "pehle tu bata", then: [
        { they: "18 f mumbai :)" },
        { you: [
          { say: "sach me??", then: [{ they: "haan :) apna number do na" }, { you: [
            { say: "nahi :P", then: [{ they: "ok bye" }] },
            { say: "pehle tera number", then: [{ they: "lol" }, { they: "bye" }] },
          ] }] },
          { say: "jhooth mat bol", then: [{ they: "lol" }, { they: "kaise pata chala" }] },
        ] },
      ] },
      { say: "kaun ho tum??", then: [{ they: "dost banoge?" }, { you: [
        { say: "nahi", then: [{ they: "ok" }] },
        { say: "pehle naam batao", then: [{ they: "raj" }, { they: "bye" }] },
      ] }] },
    ] },
    { wait: 2 },
    { status: "offline" },
  ],
};

export const THREADS: Thread[] = [priya, rohan, sunny, stranger];

/**
 * You BUZZ them (the button in a chat): what each says back, the first time and the second; after that
 * they let it go. "BUZZ" buzzes you back.
 */
export const BUZZED: Record<string, string[]> = {
  priya_cute_angel: ["aaah!! dara diya :P", "bas bas, sun rahi hu :P"],
  rohan_rockstar: ["BUZZ", "abe ruk ja!! :P"],
  sunny_4_six: ["match dekhne de yaar!!"],
  lonely_raj_143: ["?"],
};

/** The emoticons on offer in a chat. */
export const EMOTICONS = [":)", ":P", ":D", ":(", ";)", ":O", "<3", "\\m/"];

/**
 * You send an emoticon by itself: what they say back, once for each ("*": any other, once). Someone not
 * listed says nothing.
 */
export const EMOTED: Record<string, Record<string, string>> = {
  priya_cute_angel: { "<3": "ye kya tha?? :P", "*": ":)" },
  rohan_rockstar: { "<3": "abe mujhe kyu bhej raha hai, usko bhej :P", "\\m/": "\\m/ rock on", "*": "lol" },
  sunny_4_six: { "*": "hmm" },
};

/** Quick reactions to things you do (not part of a conversation): who says what. */
export const REACTIONS: Record<string, { buddy: string; says: string }> = {
  "wrongFile:priya_cute_angel": { buddy: "priya_cute_angel", says: "ye kaunsa gaana hai?? :P" },
  "wrongFile:sunny_4_six": { buddy: "sunny_4_six", says: "ye kya bheja?" },
  wrongPhoto: { buddy: "rohan_rockstar", says: "ye kaunsi photo hai lol. team wali bhej na" },
  testimonial: { buddy: "priya_cute_angel", says: "testimonial?!?! :) :) thanks!!!" },
  // scraps on Yorkut, and posts in its communities (sites/yorkut.ts): whoever's online notices
  "scrap:sunny": { buddy: "sunny_4_six", says: "lol scrap mila. yahan bhi baat kar sakta hai :P" },
  "scrap:rohan": { buddy: "rohan_rockstar", says: "scrap kyu bhej raha hai, yahin baat kar na :P" },
  "scrap:vicky": { buddy: "vicky_the_rocker", says: "thanks bro \\m/" },
  "post:dmgy": { buddy: "priya_cute_angel", says: "tum bhi DMGY community me ho?? :P maine dekha" },
  // an e-greeting from ShubhCards (sites/cards.ts)
  "card:priya": { buddy: "priya_cute_angel", says: "e-card?!! :D kitna cute hai... thanks!!" },
  "card:rohan": { buddy: "rohan_rockstar", says: "abe card?? lol. accha laga waise :)" },
  // the photo mailed with the cafe PC's worm still on the pen drive (virus.ts)
  virusMailed: { buddy: "rohan_rockstar", says: "abe tere mail ke saath virus bhi aaya lol. cafe ka pc?" },
  // your status message, changed while she's talking to you (the friends list: apps/yaaho.ts)
  statusChanged: { buddy: "priya_cute_angel", says: "status change kiya? :P dekh liya maine" },
  // Rohan's Pune album on Yorkut, looked at while he's online
  sawAlbum: { buddy: "rohan_rockstar", says: "album dekha?? school wali photo mast hai na :P" },
  // the match on Rediffit (cricket.ts): Sunny's watching it too
  cricketSix: { buddy: "sunny_4_six", says: "SIXERRR!!!! dekha?? rediffit pe score dekh" },
  cricketWicket: { buddy: "sunny_4_six", says: "OUT!!! ab to gaye :(" },
  cricketOver: { buddy: "sunny_4_six", says: "JEET GAYEEE!!!!! last over me!!! INDIA INDIA" },
};
