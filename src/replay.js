import { newRun } from './game.js';

export const RULESET = 1;
export const TICK_SECONDS = 0.008;
export const MAX_TICKS = 4 * 60 * 60 / TICK_SECONDS;
export const MAX_INPUTS = 16000;

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

export function applyInput(run, direction) {
  if (direction === 0) run.jump();
  else run.shift(direction);
}

export function validReplay({ ticks, inputs } = {}) {
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > MAX_TICKS ||
      !Array.isArray(inputs) || inputs.length > MAX_INPUTS) return false;
  let previous = -1;
  for (const event of inputs) {
    if (!Array.isArray(event) || event.length !== 2) return false;
    const [tick, direction] = event;
    if (!Number.isInteger(tick) || tick < 0 || tick < previous ||
        tick >= ticks || ![-1, 0, 1].includes(direction)) return false;
    previous = tick;
  }
  return true;
}
