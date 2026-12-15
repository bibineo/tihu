import { createServer } from 'node:http';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { hash, token } from './oauth.js';
import { leaderboard, personalRanking } from './leaderboard.js';
import { RULESET, TICK_SECONDS, validReplay } from '../src/replay.js';
import { verifyReplay } from './replay.js';

const DAY = 86_400;
const JSON_LIMIT = 256 * 1024;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const opaque = /^[A-Za-z0-9_-]{43}$/;

class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function readJson(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    req.resume();
    throw new RequestError(415, 'json_required');
  }
  if (Number(req.headers['content-length']) > JSON_LIMIT) {
    req.resume();
    throw new RequestError(413, 'replay_too_large');
  }
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size <= JSON_LIMIT) parts.push(chunk);
  }
  if (size > JSON_LIMIT) throw new RequestError(413, 'replay_too_large');
  try {
    const data = JSON.parse(Buffer.concat(parts).toString());
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new RequestError(400, 'invalid_json');
  }
}

function cookieValue(req, key) {
  const cookies = (req.headers.cookie ?? '').split(/;\s*/);
  return cookies.find(cookie => cookie.startsWith(key + '='))?.slice(key.length + 1) ?? '';
}

function acceptsGzip(req) {
  return (req.headers['accept-encoding'] ?? '').split(',').some(value => {
    const [encoding, weight] = value.trim().split(';');
    return encoding === 'gzip' && !/^q=0(?:\.0*)?$/.test(weight?.trim() ?? '');
  });
}

export function createApp({ db, oauth, origin, apiOrigin = origin, page, trustProxy = false, now = Date.now }) {
  const secure = apiOrigin.startsWith('https://');
  const splitDomains = origin !== apiOrigin;
  const gameHost = new URL(origin).host;
  const apiHost = new URL(apiOrigin).host;
  const publicPage = splitDomains
    ? page.replace('<meta name="skyride-api-origin" content="">', `<meta name="skyride-api-origin" content="${apiOrigin}">`)
    : page;
  const sessionCookie = secure ? '__Host-sky_session' : 'sky_session';
  const oauthCookie = secure ? '__Host-sky_oauth' : 'sky_oauth';
  const board = leaderboard(db, now);
  const personalRank = personalRanking(db, now);
  const html = Buffer.from(publicPage);
  const compressedHtml = gzipSync(html);
  const scriptHash = createHash('sha256').update(page.match(/<script>([\s\S]*?)<\/script>/)[1]).digest('base64');
  let validating = 0;

  function setCookie(res, name, value, life) {
    const cookies = res.getHeader('Set-Cookie') ?? [];
    cookies.push(`${name}=${value}; Path=/; Max-Age=${life}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`);
    res.setHeader('Set-Cookie', cookies);
  }

  function redirect(res, location) {
    res.writeHead(303, { Location: splitDomains ? new URL(location, origin).href : location, 'Cache-Control': 'no-store' });
    res.end();
  }

  async function session(req) {
    const value = cookieValue(req, sessionCookie);
    if (!opaque.test(value)) return null;
    const { rows } = await db.query(`
      SELECT p.x_id AS id, p.username, p.display_name AS name, p.avatar_url AS avatar,
             COALESCE(b.coins, 0)::integer * 10 AS best
      FROM sessions s JOIN players p ON p.x_id = s.player_id
      LEFT JOIN personal_bests b ON b.player_id = p.x_id
      WHERE s.token_hash = $1 AND s.expires_at > now()
    `, [hash(value)]);
    return rows[0] ?? null;
  }

  async function requirePlayer(req) {
    const player = await session(req);
    if (!player) throw new RequestError(401, 'sign_in_required');
    return player;
  }

  async function logout(req, res) {
    const value = cookieValue(req, sessionCookie);
    if (opaque.test(value)) await db.query('DELETE FROM sessions WHERE token_hash = $1', [hash(value)]);
    setCookie(res, sessionCookie, '', 0);
  }

  const authLimits = new Map();
  function limitAuth(req) {
    const ip = (trustProxy && req.headers['x-real-ip']) || req.socket.remoteAddress;
    const window = Math.floor(now() / 60_000);
    const previous = authLimits.get(ip);
    if (previous?.window === window) {
      if (++previous.count > 12) throw new RequestError(429, 'too_many_requests');
    } else {
      if (authLimits.size >= 4096) {
        for (const [address, sample] of authLimits) {
          if (sample.window < window) authLimits.delete(address);
        }
        if (authLimits.size >= 4096) throw new RequestError(429, 'too_many_requests');
      }
      authLimits.set(ip, { window, count: 1 });
    }
  }

  async function oauthStart(req, res) {
    if (!oauth.enabled) return redirect(res, '/?auth=unavailable');
    limitAuth(req);
    const state = token();
    const browser = token();
    const verifier = token();
    await db.query(`
      INSERT INTO oauth_states (state_hash, browser_hash, verifier, expires_at)
      VALUES ($1, $2, $3, now() + interval '10 minutes')
    `, [hash(state), hash(browser), verifier]);
    setCookie(res, oauthCookie, browser, 600);
    redirect(res, oauth.authorize(state, verifier).href);
  }

  async function oauthCallback(req, res, params) {
    if (!oauth.enabled) return redirect(res, '/?auth=unavailable');
    const state = params.get('state') ?? '';
    const browser = cookieValue(req, oauthCookie);
    if (!opaque.test(state) || !opaque.test(browser)) return redirect(res, '/?auth=failed');
    const { rows: [request] } = await db.query(`
      DELETE FROM oauth_states
      WHERE state_hash = $1 AND browser_hash = $2 AND expires_at > now()
      RETURNING verifier
    `, [hash(state), hash(browser)]);
    if (!request) return redirect(res, '/?auth=failed');
    setCookie(res, oauthCookie, '', 0);
    const code = params.get('code');
    if (params.has('error')) return redirect(res, '/?auth=cancelled');
    if (!code || code.length > 1500) return redirect(res, '/?auth=failed');

    let profile;
    try {
      profile = await oauth.profile(code, request.verifier);
    } catch (error) {
      console.warn('X login failed', error.message);
      return redirect(res, '/?auth=failed');
    }
    await logout(req, res);
    const sid = token();
    await db.query(`
      WITH account AS (
        INSERT INTO players (x_id, username, display_name, avatar_url) VALUES ($1, $2, $3, $4)
        ON CONFLICT (x_id) DO UPDATE SET username = EXCLUDED.username,
          display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url
        RETURNING x_id
      )
      INSERT INTO sessions (token_hash, player_id, expires_at)
      SELECT $5, x_id, now() + interval '30 days' FROM account
    `, [profile.id, profile.username, profile.name, profile.avatar, hash(sid)]);
    setCookie(res, sessionCookie, sid, DAY * 30);
    redirect(res, '/?auth=ok');
  }

  async function startRun(req, res) {
    const player = await requirePlayer(req);
    const id = randomUUID();
    const seed = randomBytes(4).readUInt32LE();
    const { rowCount } = await db.query(`
      WITH eligible AS (
        UPDATE players SET last_start_at = now()
        WHERE x_id = $1 AND (last_start_at IS NULL OR last_start_at < now() - interval '1 second')
        RETURNING x_id
      )
      INSERT INTO runs (id, player_id, seed, ruleset)
      SELECT $2, x_id, $3, $4 FROM eligible
    `, [player.id, id, seed, RULESET]);
    if (!rowCount) throw new RequestError(429, 'start_rate_limit');
    sendJson(res, 201, { id, seed, ruleset: RULESET, playerId: player.id });
  }

  async function finishRun(req, res, id) {
    const player = await requirePlayer(req);
    if (!uuid.test(id)) throw new RequestError(404, 'run_not_found');
    const { rows: [run] } = await db.query(`
      SELECT seed, ruleset, coins, distance, finished_at,
             EXTRACT(epoch FROM (now() - started_at)) * 1000 AS age_ms
      FROM runs WHERE id = $1 AND player_id = $2
    `, [id, player.id]);
    if (!run) throw new RequestError(404, 'run_not_found');
    if (run.finished_at) {
      req.resume();
      return sendJson(res, 200, { coins: run.coins, distance: run.distance, score: run.coins * 10 });
    }
    const replay = await readJson(req);
    if (run.ruleset !== RULESET) throw new RequestError(409, 'rules_changed');
    if (!validReplay(replay) || replay.ticks * TICK_SECONDS * 1000 > Number(run.age_ms) + 700) {
      throw new RequestError(422, 'invalid_replay');
    }
    if (validating >= 4) throw new RequestError(503, 'replay_busy');
    validating++;
    try {
      const { rowCount } = await db.query(`
        UPDATE runs SET checked_at = now()
        WHERE id = $1 AND finished_at IS NULL
          AND (checked_at IS NULL OR checked_at < now() - interval '10 seconds')
      `, [id]);
      if (!rowCount) throw new RequestError(429, 'validation_pending');

      const result = await verifyReplay(Number(run.seed), replay);
      if (!result) throw new RequestError(422, 'invalid_replay');
      const { rows: [stored] } = await db.query(`
        WITH completed AS (
          UPDATE runs SET coins = $2, distance = $3, finished_at = now()
          WHERE id = $1 AND finished_at IS NULL
          RETURNING player_id, coins, distance, finished_at
        ), best AS (
          INSERT INTO personal_bests (player_id, coins, distance, achieved_at)
          SELECT player_id, coins, distance, finished_at FROM completed
          ON CONFLICT (player_id) DO UPDATE SET coins = EXCLUDED.coins,
            distance = EXCLUDED.distance, achieved_at = EXCLUDED.achieved_at
          WHERE (EXCLUDED.coins, EXCLUDED.distance) > (personal_bests.coins, personal_bests.distance)
        )
        SELECT coins, distance FROM completed
      `, [id, result.coins, result.distance]);
      if (!stored) throw new RequestError(429, 'validation_pending');
      personalRank.invalidate(player.id);
      sendJson(res, 200, { ...stored, score: stored.coins * 10 });
    } finally {
      validating--;
    }
  }

  async function handle(req, res) {
    const url = new URL(req.url, origin);
    const path = url.pathname;
    const method = req.method;
    const host = req.headers.host;
    const apiRoute = path.startsWith('/api/') || path.startsWith('/auth/');
    const requestOrigin = req.headers.origin;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (apiRoute && splitDomains) {
      if (host !== apiHost) throw new RequestError(404, 'not_found');
      res.setHeader('Vary', 'Origin');
      if (requestOrigin === origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Expose-Headers', 'Date, Age');
      }
      if (method === 'OPTIONS') {
        if (requestOrigin !== origin || !['GET', 'POST'].includes(req.headers['access-control-request-method'])) {
          throw new RequestError(403, 'origin_not_allowed');
        }
        res.writeHead(204, {
          'Access-Control-Allow-Methods': 'GET, POST',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '600'
        });
        return res.end();
      }
    }
    if (method === 'POST' && requestOrigin !== origin) throw new RequestError(403, 'origin_not_allowed');

    if (method === 'GET') {
      if (path === '/' || path === '/index.html') {
        if (splitDomains && host !== gameHost) throw new RequestError(404, 'not_found');
        const gzip = acceptsGzip(req);
        res.writeHead(200, {
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; img-src 'self' data: https://pbs.twimg.com https://abs.twimg.com; connect-src 'self'${splitDomains ? ' ' + apiOrigin : ''}; base-uri 'none'; frame-ancestors 'none'`,
          Vary: 'Accept-Encoding',
          ...(gzip && { 'Content-Encoding': 'gzip' })
        });
        return res.end(gzip ? compressedHtml : html);
      }
      if (path === '/healthz') {
        await db.query('SELECT 1');
        return sendJson(res, 200, { ready: true });
      }
      if (path === '/auth/x') return oauthStart(req, res);
      if (path === '/auth/x/callback') return oauthCallback(req, res, url.searchParams);
      if (path === '/api/session') {
        return sendJson(res, 200, { user: await session(req), oauthEnabled: oauth.enabled });
      }
      if (path === '/api/leaderboard/me') {
        const player = await requirePlayer(req);
        return sendJson(res, 200, { entry: await personalRank.get(player.id) });
      }
      if (path === '/api/leaderboard') {
        const data = await board();
        const gzip = acceptsGzip(req);
        const maxAge = Math.max(0, Math.floor((data.expires - now()) / 1000));
        const headers = {
          ETag: data.etag,
          'Cache-Control': `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-if-error=86400`,
          Vary: splitDomains ? 'Origin, Accept-Encoding' : 'Accept-Encoding'
        };
        if (req.headers['if-none-match'] === data.etag) {
          res.writeHead(304, headers);
          return res.end();
        }
        res.writeHead(200, {
          ...headers, 'Content-Type': 'application/json; charset=utf-8',
          ...(gzip && { 'Content-Encoding': 'gzip' })
        });
        return res.end(gzip ? data.gzip : data.body);
      }
    }
    if (method === 'POST') {
      if (path === '/api/logout') {
        await logout(req, res);
        return sendJson(res, 200, { user: null });
      }
      if (path === '/api/runs') return startRun(req, res);
      const finish = /^\/api\/runs\/([^/]+)\/finish$/.exec(path);
      if (finish) return finishRun(req, res, finish[1]);
    }
    throw new RequestError(404, 'not_found');
  }

  return createServer({ requestTimeout: 20_000, headersTimeout: 12_000 }, (req, res) => {
    handle(req, res).catch(error => {
      if (res.headersSent) return res.destroy();
      if (error instanceof RequestError) return sendJson(res, error.status, { error: error.message });
      console.error('Request failed', error.code ?? error.name);
      sendJson(res, 503, { error: 'service_unavailable' });
    });
  });
}
