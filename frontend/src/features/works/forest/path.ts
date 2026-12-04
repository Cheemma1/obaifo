/**
 * The walk through the forest is one laterite path running into -z. The camera
 * travels down it as the page scrolls; each tale waits on a stump beside it,
 * alternating sides. Everything that has to agree on where things are (the 3D
 * scene, the scroll mapping, the "jump to tale" buttons) reads from here.
 */

/** Distance along the path between one tale and the next. */
export const SPACING = 7;
/** Where the walk begins: just outside the compound gate. */
export const START_Z = 8;
/** How far before a tale the camera pauses to look at it. */
export const VIEW_GAP = 4.4;
/** Eye height of the walker. */
export const EYE = 1.75;
/** Height of the stump a book stands on. */
export const STUMP_H = 0.9;

/** The path wanders: two slow sines so it never reads as a straight corridor. */
export const pathX = (z: number) => Math.sin(z * 0.06) * 1.4 + Math.sin(z * 0.019 + 1.3) * 2.2;

export const bookZ = (i: number) => -4 - i * SPACING;
export const bookSide = (i: number) => (i % 2 === 0 ? -1 : 1);
export const bookX = (i: number) => pathX(bookZ(i)) + bookSide(i) * 2.15;

/** The walk ends a little past the last tale, looking at the storyteller's fire. */
export const endZ = (count: number) => bookZ(Math.max(count - 1, 0)) - 3;
export const fireZ = (count: number) => bookZ(Math.max(count - 1, 0)) - 13;

export const cameraZ = (progress: number, count: number) => START_Z + (endZ(count) - START_Z) * progress;

/** Scroll progress (0..1) at which the walker stands in front of tale i. */
export const progressFor = (i: number, count: number) =>
  Math.min(1, Math.max(0, (START_Z - (bookZ(i) + VIEW_GAP)) / (START_Z - endZ(count))));

/** Which tale the walker is facing, or -1 while still at the gate. */
export function activeFor(progress: number, count: number) {
  if (count === 0) return -1;
  const raw = (-4 + VIEW_GAP - cameraZ(progress, count)) / SPACING;
  if (raw < -0.55) return -1;
  return Math.min(count - 1, Math.max(0, Math.round(raw)));
}

/** Small seeded PRNG so the forest grows the same way on every visit. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
