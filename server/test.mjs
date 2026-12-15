import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { PGlite } from '@electric-sql/pglite';
import { newRun } from '../src/game.js';
import { TICK_SECONDS } from '../src/replay.js';
import { createApp } from './app.js';
import { createOAuth, hash } from './oauth.js';
import { personalRanking } from './leaderboard.js';

const engine = new PGlite();
await engine.exec(await readFile(new URL('schema.sql', import.meta.url), 'utf8'));
const db = {
  async query(sql, args) {
    const result = await engine.query(sql, args);
    return { ...result, rowCount: result.affectedRows };
  }
};
const origin = 'http://127.0.0.1:18842';
const apiOrigin = 'http://127.0.0.1:18843';
const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const profile = {
  id: '3001', username: 'pelican', name: '鹈鹕骑士',
  profile_image_url: 'https://pbs.twimg.com/profile_images/42/avatar_normal.jpg'
};
let verifier;
let profileReads = 0;
const oauth = createOAuth({ origin: apiOrigin, clientId: 'fake-client', clientSecret: 'fake-secret' }, async (url, opts) => {
  if (url.endsWith('/oauth2/token')) {
    assert.match(opts.headers.Authorization, /^Basic /);
    assert.equal(opts.body.get('code'), 'test-code');
    verifier = opts.body.get('code_verifier');
    return Response.json({ access_token: 'test-token' });
  }
  assert.equal(url, 'https://api.x.com/2/users/me?user.fields=profile_image_url');
  assert.equal(opts.headers.Authorization, 'Bearer test-token');
  profileReads++;
  return Response.json({ data: profile });
});
let time = Date.now();
const processApp = () => createApp({ db, oauth, origin, apiOrigin, page, now: () => time });
const app = processApp().listen(18842, '127.0.0.1');
const backend = processApp().listen(18843, '127.0.0.1');
await Promise.all([once(app, 'listening'), once(backend, 'listening')]);

const base = { redirect: 'manual' };
const get = (route, opts) => fetch(apiOrigin + route, { ...base, ...opts });
const post = (route, cookie, body, source = origin) => get(route, {
  method: 'POST',
  headers: { cookie, 'Content-Type': 'application/json', Origin: source },
  body: JSON.stringify(body)
});

async function authenticate() {
  const start = await get('/auth/x');
  assert.equal(start.status, 303);
  const cookie = start.headers.getSetCookie()[0].split(';')[0];
  const parameters = new URL(start.headers.get('Location')).searchParams;
  assert.equal(parameters.get('code_challenge_method'), 'S256');
  assert.equal(parameters.get('scope'), 'tweet.read users.read');
  assert.equal(parameters.get('redirect_uri'), apiOrigin + '/auth/x/callback');
  const state = encodeURIComponent(parameters.get('state'));
  const callback = '/auth/x/callback?code=test-code&state=' + state;
  const bogus = await get(callback);
  assert.equal(bogus.headers.get('Location'), origin + '/?auth=failed');
  const done = await get(callback, { headers: { cookie } });
  assert.equal(done.headers.get('Location'), origin + '/?auth=ok');
  assert.equal(hash(verifier), parameters.get('code_challenge'));
  assert.equal((await get(callback, { headers: { cookie } })).headers.get('Location'), origin + '/?auth=failed');
  return done.headers.getSetCookie().find(value => value.startsWith('sky_session=') && /Max-Age=2592000/.test(value)).split(';')[0];
}

async function createAttempt(cookie) {
  const response = await post('/api/runs', cookie, {});
  assert.equal(response.status, 201);
  const run = await response.json();
  await db.query("UPDATE runs SET started_at = now() - interval '2 minutes' WHERE id = $1", [run.id]);
  return '/api/runs/' + run.id + '/finish';
}

try {
  assert.equal((await get('/healthz')).status, 200);
  assert.equal((await fetch(origin + '/api/leaderboard')).status, 404);
  assert.equal((await get('/')).status, 404);
  const preflight = await get('/api/runs', {
    method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(preflight.headers.get('Access-Control-Allow-Credentials'), 'true');
  const denied = await get('/api/runs', {
    method: 'OPTIONS', headers: { Origin: 'https://denied.example', 'Access-Control-Request-Method': 'POST' }
  });
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await post('/api/runs', '', {})).status, 401);
  assert.equal((await get('/api/leaderboard/me')).status, 401);
  const cookie = await authenticate();
  const getMyRank = () => get('/api/leaderboard/me', { headers: { cookie } });
  const unranked = await getMyRank();
  assert.equal(unranked.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await unranked.json(), { entry: null });
  const ses = await (await get('/api/session', { headers: { cookie } })).json();
  assert.equal(ses.user.name, profile.name);
  assert.equal(ses.user.avatar, profile.profile_image_url);
  assert.equal((await post('/api/runs', cookie, {}, 'https://other.example')).status, 403);

  const cachedBoard = await get('/api/leaderboard');
  const etag = cachedBoard.headers.get('etag');
  assert.deepEqual((await cachedBoard.json()).entries, []);
  assert.equal((await get('/api/leaderboard', { headers: { 'If-None-Match': etag } })).status, 304);

  const ride = newRun();
  let ticks = 0;
  while (!ride.player.reason) {
    ticks++;
    ride.step(TICK_SECONDS);
  }
  const finish = await createAttempt(cookie);
  assert.equal((await post(finish, cookie, { ticks: 1, inputs: [[1, 1]] })).status, 422);
  const saved = await post(finish, cookie, { ticks, inputs: [], score: 999_999 });
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), { coins: 5, score: 50, distance: 33 });
  assert.deepEqual((await (await getMyRank()).json()).entry, { coins: 5, score: 50, distance: 33, rank: 1 });
  assert.equal((await post(finish, cookie, { ticks })).status, 200);

  await db.query('UPDATE players SET last_start_at = NULL WHERE x_id = $1', [profile.id]);
  const finishLower = await createAttempt(cookie);
  const other = newRun();
  other.shift(1);
  let lowerTicks = 0;
  while (!other.player.reason) {
    lowerTicks++;
    other.step(TICK_SECONDS);
  }
  assert.equal((await post(finishLower, cookie, { ticks: lowerTicks, inputs: [[0, 1]] })).status, 200);
  const { rows: [runCount] } = await db.query('SELECT count(*)::int AS count FROM runs WHERE finished_at IS NOT NULL');
  assert.equal(runCount.count, 2);
  assert.equal((await (await get('/api/session', { headers: { cookie } })).json()).user.best, 50);
  assert.deepEqual((await (await get('/api/leaderboard')).json()).entries, []);

  await db.query(`
    WITH accounts AS (
      INSERT INTO players (x_id, username, display_name)
      SELECT '2' || n, 'rider' || n, 'Rider ' || n FROM generate_series(1, 504) n RETURNING x_id
    )
    INSERT INTO personal_bests (player_id, coins, distance, achieved_at)
    SELECT x_id, 7, 250, now() FROM accounts
  `);
  time += 300_001;
  const response = await get('/api/leaderboard');
  assert.equal(response.status, 200);
  const { entries } = await response.json();
  assert.equal(entries.length, 500);
  assert.equal(entries[0].score, 70);
  assert.equal(entries.at(-1).rank, 500);
  assert.equal(new Set(entries.map(entry => entry.username)).size, 500);
  assert.deepEqual((await (await getMyRank()).json()).entry, { coins: 5, score: 50, distance: 33, rank: 505 });

  // The public list and personal ranking must use exactly the same tie breakers.
  const ranking = personalRanking(db, () => time);
  for (const values of [
    [8, 1, '2020-01-01'],
    [7, 251, '2020-01-01'],
    [7, 250, '2020-01-01'],
    [7, 250, '2040-01-01']
  ]) {
    await db.query('UPDATE personal_bests SET coins = $2, distance = $3, achieved_at = $4 WHERE player_id = $1', [profile.id, ...values]);
    ranking.invalidate(profile.id);
    const { rows: [expected] } = await db.query(`
      SELECT rank FROM (
        SELECT player_id, row_number() OVER (ORDER BY coins DESC, distance DESC, achieved_at, player_id) AS rank
        FROM personal_bests
      ) ranked WHERE player_id = $1
    `, [profile.id]);
    assert.equal((await ranking.get(profile.id)).rank, Number(expected.rank));
  }
  await db.query("UPDATE personal_bests SET coins = 7, distance = 250, achieved_at = (SELECT achieved_at FROM personal_bests WHERE player_id = '21') WHERE player_id = $1", [profile.id]);
  ranking.invalidate(profile.id);
  assert.equal((await ranking.get(profile.id)).rank, 505);
  await db.query("UPDATE personal_bests SET coins = 5, distance = 33, achieved_at = now() WHERE player_id = $1", [profile.id]);
  assert.notEqual(response.headers.get('etag'), etag);
  assert.equal(profileReads, 1);
  console.log('OAuth, replay verification, score history, top 500 and personal rank passed');

  if (process.argv.includes('--browser')) {
    const { chromium } = await import('playwright-core');
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
    try {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const view = await context.newPage();
      const errors = [];
      view.on('pageerror', e => errors.push(e.message));
      view.on('console', e => {
        if (e.type() === 'error') console.log('browser', e.text().slice(0, 300));
      });
      await view.route(apiOrigin + '/auth/x', async route => {
        const authorization = await route.fetch({ maxRedirects: 0 });
        const url = new URL(authorization.headers().location);
        assert.equal(url.origin, 'https://x.com');
        const redirect = new URL(url.searchParams.get('redirect_uri'));
        redirect.searchParams.set('state', url.searchParams.get('state'));
        redirect.searchParams.set('code', 'test-code');
        await route.fulfill({
          status: 303,
          headers: { 'Set-Cookie': authorization.headers()['set-cookie'], Location: redirect.href }
        });
      });
      await view.goto(origin);
      assert.equal(await view.locator('html').getAttribute('lang'), 'zh-CN');
      await view.locator('#language').selectOption('en');
      assert.equal(await view.locator('html').getAttribute('lang'), 'en');
      assert.match(await view.locator('#start').innerText(), /Start riding/);
      await view.locator('#start').click();
      await view.locator('#startPrompt').waitFor();
      assert.match(await view.locator('#startPromptMessage').innerText(), /sync your scores to the global leaderboard/);
      assert.equal(await view.locator('#startLogin').innerText(), 'Yes, sign in with Twitter');
      await view.setViewportSize({ width: 390, height: 844 });
      await view.screenshot({ path: '/private/tmp/skyride-start-login-en.jpg', quality: 90 });
      await view.keyboard.press('Escape');
      assert.equal(await view.getAttribute('body', 'data-mode'), 'menu');
      await view.locator('#language').selectOption('zh-CN');
      await view.locator('#start').click();
      await view.locator('#startPrompt').waitFor();
      assert.match(await view.locator('#startPromptMessage').innerText(), /现在登录吗/);
      assert.equal(await view.locator('#startOffline').innerText(), '否，单机游玩');
      await view.screenshot({ path: '/private/tmp/skyride-start-login-zh.jpg', quality: 90 });
      await view.locator('#startOffline').click();
      await view.waitForSelector('body[data-mode=playing]');
      assert.equal(await view.locator('#startPrompt').isVisible(), false);
      await view.keyboard.press('Escape');
      assert.equal(await view.locator('#resultAuth').isVisible(), false);
      await view.locator('#again').click();
      await view.waitForSelector('body[data-mode=over]', { timeout: 15000 });
      await view.locator('#language').selectOption('en');
      assert.match(await view.locator('#resultAuth').innerText(), /Sign in with X before starting a ride/);
      assert.equal(await view.locator('#resultSignIn').isVisible(), true);
      assert.equal(await view.locator('#uploadStatus').isVisible(), false);
      await view.setViewportSize({ width: 390, height: 844 });
      await view.screenshot({ path: '/private/tmp/skyride-result-signin-en.jpg', quality: 90 });
      await view.locator('#language').selectOption('zh-CN');
      assert.match(await view.locator('#resultAuth').innerText(), /登录 X 后开始的游戏，成绩才能计入全球排行榜/);
      assert.equal(await view.locator('#resultSignIn').innerText(), '登录 X，参与全球排名');
      await view.screenshot({ path: '/private/tmp/skyride-result-signin-zh.jpg', quality: 90 });
      await view.locator('#language').selectOption('en');
      await view.setViewportSize({ width: 1280, height: 720 });
      await view.locator('#resultBoard').click();
      assert.equal(await view.locator('#boardTitle').innerText(), 'Global leaderboard');
      await view.locator('#rankRows tr').first().waitFor();
      assert.equal(await view.locator('#rankRows tr').count(), 20);
      assert.match(await view.locator('#boardInfo').innerText(), /Top 500/);
      assert.equal(await view.locator('#myRank').isVisible(), false);
      await view.locator('#rankNext').click();
      assert.equal(await view.locator('#rankRows .place').first().innerText(), '21');
      await view.locator('#closeBoard').click();
      await view.locator('#resultSignIn').click();
      await view.waitForFunction(expected => document.querySelector('#account').textContent === expected, profile.name, { timeout: 10000 })
        .catch(async error => {
          console.log('browser login status', view.url(), await view.locator('#authStatus').count());
          throw error;
        });
      await db.query('UPDATE players SET last_start_at = NULL WHERE x_id = $1', [profile.id]);
      assert.equal(await view.locator('#language').inputValue(), 'en');
      await view.locator('#start').click();
      await view.waitForSelector('body[data-mode=playing]');
      assert.equal(await view.locator('#startPrompt').isVisible(), false);
      await view.waitForSelector('body[data-mode=over]', { timeout: 15000 });
      await view.waitForFunction(() => document.querySelector('#uploadStatus')?.textContent.includes('Ranked score saved'));
      assert.equal(await view.locator('#resultAuth').isVisible(), false);
      assert.equal(await view.locator('#points').innerText(), '50');
      assert.match(await view.locator('#detail').innerText(), /You hit a tower/);
      assert.match(await view.locator('#again').innerText(), /Ride again/);
      await view.locator('#language').selectOption('zh-CN');
      assert.match(await view.locator('#detail').innerText(), /撞上了高塔/);
      assert.match(await view.locator('#uploadStatus').innerText(), /已记入全球排行/);
      await view.locator('#language').selectOption('en');
      time += 300_001;
      await view.locator('#resultBoard').click();
      await view.waitForFunction(() => document.querySelector('#boardIdentity').textContent.includes('50 pts'));
      await view.waitForFunction(() => document.querySelector('#myRankPosition').textContent === '#505');
      assert.equal(await view.locator('#myRankScore').innerText(), '50 pts');
      assert.equal(await view.locator('#myRankLabel').innerText(), 'My rank');
      for (let i = 0; i < 24; i++) await view.locator('#rankNext').click();
      assert.equal(await view.locator('#rankRows .place').last().innerText(), '500');
      assert.equal(await view.locator('#rankNext').isEnabled(), false);
      await view.setViewportSize({ width: 390, height: 844 });
      await view.screenshot({ path: '/private/tmp/skyride-board-500-en.jpg', quality: 90 });
      assert.equal(await view.locator('#boardTitle').innerText(), 'Global leaderboard');
      await view.keyboard.press('Escape');
      await view.locator('#language').selectOption('zh-CN');
      await view.locator('#resultBoard').click();
      await view.waitForFunction(() => document.querySelector('#myRankPosition').textContent === '#505');
      assert.equal(await view.locator('#myRankLabel').innerText(), '我的名次');
      await view.screenshot({ path: '/private/tmp/skyride-board-500-zh.jpg', quality: 90 });
      await view.locator('#signOut').click();
      await view.waitForFunction(() => document.querySelector('#myRank').hidden);
      // A returning player inside the top 500 should use the ordinary highlighted row.
      await db.query('UPDATE personal_bests SET coins = 100 WHERE player_id = $1', [profile.id]);
      time += 300_001;
      await view.locator('#closeBoard').click();
      await view.locator('#back').click();
      await view.locator('#start').click();
      await view.locator('#startPrompt').waitFor();
      await view.locator('#startLogin').click();
      await view.waitForFunction(expected => document.querySelector('#account').textContent === expected, profile.name);
      await view.locator('[data-board-open]').first().click();
      await view.locator('#rankRows tr.is-me').waitFor();
      assert.equal(await view.locator('#myRank').isVisible(), false);
      await view.keyboard.press('Escape');
      assert.equal(await view.locator('#board').isVisible(), false);
      await view.locator('#language').selectOption('en');
      await view.reload();
      assert.equal(await view.locator('#language').inputValue(), 'en');
      assert.match(await view.locator('#home').innerText(), /Pelican/i);
      await view.screenshot({ path: '/private/tmp/skyride-menu-en.jpg', quality: 90 });
      assert.deepEqual(errors, []);
      console.log('Browser OAuth redirect, ranked game, result upload, board and pagination passed');
    } finally {
      await browser.close();
    }
  }

  assert.equal((await post('/api/logout', cookie, {})).status, 200);
  assert.equal((await post(finish, cookie, {})).status, 401);
} finally {
  const awaitingClose = Promise.all([once(app, 'close'), once(backend, 'close')]);
  app.close();
  backend.close();
  await awaitingClose;
  await engine.close();
}
