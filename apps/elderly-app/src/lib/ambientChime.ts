/**
 * Very soft Web Audio cues for Way Home: a pentatonic "step" chime whose
 * pitch and volume rise as the elder gets closer to the house, and a short
 * three-note arrival. No audio files; the context is created lazily inside a
 * user tap so nothing ever autoplays.
 */

type AudioContextCtor = typeof AudioContext;

let context: AudioContext | null = null;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function chimeSupported(): boolean {
  return audioContextCtor() !== null;
}

function ensureContext(): AudioContext | null {
  if (context) {
    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }
    return context;
  }
  const Ctor = audioContextCtor();
  if (!Ctor) {
    return null;
  }
  try {
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

/** G-major pentatonic, low to high — never harsh, always resolves pleasantly. */
const STEP_NOTES_HZ = [392, 440, 494, 587, 659, 784, 880];

/** Gain rises from a whisper to soft as progress goes 0 → 1. */
export function chimeGainFor(progress01: number): number {
  const p = Math.max(0, Math.min(1, progress01));
  return 0.025 + p * 0.075;
}

export function chimeNoteFor(progress01: number): number {
  const p = Math.max(0, Math.min(1, progress01));
  const index = Math.min(STEP_NOTES_HZ.length - 1, Math.floor(p * (STEP_NOTES_HZ.length - 1) + 1e-9));
  return STEP_NOTES_HZ[index] ?? STEP_NOTES_HZ[0]!;
}

function tone(ctx: AudioContext, hz: number, at: number, durationSec: number, peakGain: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(hz, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peakGain, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + durationSec);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + durationSec + 0.02);
}

/** One soft step chime; call from a user gesture (a tap) so the context can start. */
export function playStepChime(progress01: number): void {
  const ctx = ensureContext();
  if (!ctx) {
    return;
  }
  tone(ctx, chimeNoteFor(progress01), ctx.currentTime, 0.28, chimeGainFor(progress01));
}

/** Gentle three-note "you are home". */
export function playArrivalChime(): void {
  const ctx = ensureContext();
  if (!ctx) {
    return;
  }
  const now = ctx.currentTime;
  tone(ctx, 587, now, 0.3, 0.08);
  tone(ctx, 740, now + 0.16, 0.3, 0.08);
  tone(ctx, 880, now + 0.32, 0.55, 0.09);
}
