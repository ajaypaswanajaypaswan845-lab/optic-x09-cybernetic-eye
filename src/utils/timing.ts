export const FPS = 30;
export const BPM = 120;
export const FRAMES_PER_BEAT = (FPS * 60) / BPM; // 15 frames per beat
export const TOTAL_FRAMES = 990; // 33.0s @ 30fps
export const WIDTH = 1080;
export const HEIGHT = 1080;

export const secToFrame = (sec: number): number => Math.round(sec * FPS);

/**
 * Returns a 0..1 kick pulse peaking sharply at each 120 BPM beat (every 15 frames)
 * and decaying smoothly, guaranteed to be phase-identical at frame 0 and frame 990.
 */
export const beatPulse = (globalFrame: number, decayPower = 3.2): number => {
  const phase = ((globalFrame % FRAMES_PER_BEAT) + FRAMES_PER_BEAT) % FRAMES_PER_BEAT;
  const t = phase / FRAMES_PER_BEAT; // 0..1
  return Math.pow(1 - t, decayPower);
};

/**
 * Smooth cosine breathing wave locked to 120 BPM (exact loop at 990 frames = 66 beats).
 */
export const beatWave = (globalFrame: number): number => {
  const phase = (globalFrame / FRAMES_PER_BEAT) * Math.PI * 2;
  return (Math.cos(phase) + 1) * 0.5; // 1 at beat, 0 at half-beat
};

/**
 * Formats global frame as HH:MM:SS:FF timecode (e.g. 00:00:02:14).
 */
export const formatTimecode = (globalFrame: number, fps = FPS): string => {
  const totalSec = Math.floor(globalFrame / fps);
  const ff = Math.floor(globalFrame % fps);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
};

/**
 * Deterministic pseudo-random [0, 1) for safe parallel Remotion rendering.
 */
export const seededRandom = (seed: number): number => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
};

export const FONT_MONO =
  '"JetBrains Mono", "DIN Alternate", "SFMono-Regular", Menlo, Monaco, Consolas, monospace';
export const FONT_SERIF =
  '"Didot", "Bodoni MT", "Noto Serif SC", "Songti SC", Georgia, serif';
export const FONT_DISPLAY =
  '"Impact", "Arial Black", "Helvetica Neue", "Noto Sans SC", sans-serif';
export const FONT_SANS =
  '"Inter", "Helvetica Neue", "PingFang SC", "Noto Sans SC", sans-serif';
