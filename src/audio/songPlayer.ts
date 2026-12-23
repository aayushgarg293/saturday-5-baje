import type { AudioEngine } from "./engine";
import { type Instruments, instruments } from "./instruments";
import { type Event, compose } from "./radio";
import type { Song } from "./songs";
import { filter, gain } from "./synth";

/**
 * One song, played through the cafe PC's little speakers (the music player
 * on the desktop: desktop/apps/jhankaar.ts). The same songs and the same
 * band as the radio on the street (audio/songs.ts, instruments.ts), but
 * nearer and clearer: you're sitting right in front of it.
 *
 * It's moved on by `update` (the desktop ticks it), so it pauses when you
 * lean back from the screen, and carries on when you lean in again.
 */

/** How far ahead of now notes are handed to the sound card, seconds (a stop is heard within this). */
const AHEAD = 0.4;

export class SongPlayer {
  /** Called when the song reaches its end. */
  onEnd: () => void = () => {};

  private events: Event[] = [];
  private total = 0;
  /** Seconds of the song played so far, and up to where its notes have been handed over. */
  private at = 0;
  private handed = 0;
  private on = false;
  /** This song's own output: turned down and dropped when it stops, so held notes don't ring on. */
  private out: GainNode | null = null;
  private band: Instruments | null = null;

  constructor(private engine: AudioEngine) {}

  get playing(): boolean {
    return this.on;
  }

  /** Seconds into the song, and its length. */
  get position(): number {
    return this.at;
  }
  get length(): number {
    return this.total;
  }

  /** Start `song` from the top (whatever was playing stops). */
  play(song: Song) {
    this.stop();
    const { events, length } = compose(song);
    this.events = events;
    this.total = length;
    this.at = this.handed = 0;
    this.on = true;
  }

  pause() {
    this.on = false;
    this.silence();
  }

  resume() {
    if (this.total > 0) this.on = true;
  }

  stop() {
    this.on = false;
    this.at = this.handed = 0;
    this.silence();
  }

  /** Every frame the desktop is up. */
  update(dt: number) {
    const ctx = this.engine.ctx;
    if (!this.on || !ctx) return;
    if (!this.out) {
      // the PC's speakers: small, but better than the radio's (some bass, some sparkle)
      this.out = gain(ctx, 0.4); // (measured: about −24 dBFS, under the street outside, and a new message still cuts through)
      this.out.connect(filter(ctx, "highpass", 160)).connect(filter(ctx, "lowpass", 6500)).connect(this.engine.bus("inside"));
      this.band = instruments(ctx, this.out);
      this.handed = this.at; // (after a pause: nothing is owed from before it)
    }
    this.at += dt;
    // hand over every note due before `at + AHEAD`
    const until = this.at + AHEAD;
    for (const e of this.events) {
      if (e.at >= this.handed && e.at < until) e.play(this.band!, ctx.currentTime + Math.max(0.01, e.at - this.at));
    }
    this.handed = until;
    if (this.at >= this.total) {
      this.stop();
      this.onEnd();
    }
  }

  /** Fade this song's output away quickly, and let go of it. */
  private silence() {
    const out = this.out, ctx = this.engine.ctx;
    this.out = this.band = null;
    if (!out || !ctx) return;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    setTimeout(() => out.disconnect(), 400);
  }
}
