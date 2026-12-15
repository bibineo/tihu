import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

export const BOARD_INTERVAL = 300_000;
export const BOARD_LIMIT = 500;

export function leaderboard(db, now = Date.now) {
  let snapshot;
  let pending;
  let retryAt = 0;

  const update = async () => {
    const { rows } = await db.query(`
      SELECT p.username, p.display_name AS name, p.avatar_url AS avatar, b.coins, b.distance
      FROM (
        SELECT player_id, coins, distance, achieved_at
        FROM personal_bests
        ORDER BY coins DESC, distance DESC, achieved_at, player_id
        LIMIT ${BOARD_LIMIT}
      ) b JOIN players p ON p.x_id = b.player_id
      ORDER BY b.coins DESC, b.distance DESC, b.achieved_at, b.player_id
    `);
    const updatedAt = now();
    const nextRefreshAt = updatedAt + BOARD_INTERVAL;
    const entries = rows.map((row, i) => ({ rank: i + 1, ...row, score: row.coins * 10 }));
    const body = Buffer.from(JSON.stringify({ updatedAt, nextRefreshAt, entries }));
    snapshot = {
      body,
      gzip: gzipSync(body),
      etag: 'W/"' + createHash('sha256').update(body).digest('base64url') + '"',
      expires: nextRefreshAt
    };
    return snapshot;
  };

  return async () => {
    const time = now();
    if (snapshot && (time < snapshot.expires || time < retryAt)) return snapshot;
    if (!pending) pending = update().catch(error => {
      if (!snapshot) throw error;
      retryAt = now() + 15_000;
      console.warn('Leaderboard refresh failed', error.code ?? error.name);
      return snapshot;
    }).finally(() => { pending = undefined; });
    return pending;
  };
}

export function personalRanking(db, now = Date.now) {
  const cache = new Map();
  const maxEntries = 1000;

  async function load(playerId) {
    // Each count follows a prefix of the ranking index and covers a distinct
    // part of the ordering used by the public leaderboard.
    const { rows: [best] } = await db.query(`
      SELECT own.coins, own.distance,
        1 +
        (SELECT count(*) FROM personal_bests b WHERE b.coins > own.coins) +
        (SELECT count(*) FROM personal_bests b
          WHERE b.coins = own.coins AND b.distance > own.distance) +
        (SELECT count(*) FROM personal_bests b
          WHERE b.coins = own.coins AND b.distance = own.distance
            AND b.achieved_at < own.achieved_at) +
        (SELECT count(*) FROM personal_bests b
          WHERE b.coins = own.coins AND b.distance = own.distance
            AND b.achieved_at = own.achieved_at AND b.player_id < own.player_id) AS rank
      FROM personal_bests own WHERE own.player_id = $1
    `, [playerId]);
    return best ? { ...best, rank: Number(best.rank), score: best.coins * 10 } : null;
  }

  function get(playerId) {
    const previous = cache.get(playerId);
    if (previous && now() < previous.expires) return previous.pending;
    cache.delete(playerId);
    if (cache.size >= maxEntries) cache.delete(cache.keys().next().value);
    const entry = { expires: now() + BOARD_INTERVAL };
    entry.pending = load(playerId).catch(error => {
      if (cache.get(playerId) === entry) cache.delete(playerId);
      throw error;
    });
    cache.set(playerId, entry);
    return entry.pending;
  }

  return { get, invalidate: playerId => cache.delete(playerId) };
}
