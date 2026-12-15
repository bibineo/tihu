import { setImmediate } from 'node:timers/promises';
import { newRun } from '../src/game.js';
import { applyInput, seededRandom, TICK_SECONDS } from '../src/replay.js';

export async function verifyReplay(seed, { ticks, inputs }) {
  const run = newRun(undefined, seededRandom(seed));
  let nextInput = 0;
  for (let tick = 0; tick < ticks; tick++) {
    while (inputs[nextInput]?.[0] === tick) {
      applyInput(run, inputs[nextInput++][1]);
    }
    run.step(TICK_SECONDS);
    if (run.player.reason) {
      if (tick + 1 !== ticks) return null;
      return { coins: run.player.coins, distance: Math.floor(run.player.distance) };
    }
    if (tick % 8000 === 7999) await setImmediate();
  }
  return null;
}
