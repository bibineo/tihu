import { RULESET, MAX_INPUTS, MAX_TICKS } from './replay.js';
import { t, formatNumber, formatTime, onLanguageChange } from './i18n.js';

const byId = id => document.getElementById(id);
const dialog = byId('board');
const pagesize = 20;
const onWeb = /^https?:$/.test(location.protocol);
const queuePrefix = 'skyride.pending.';
const apiOrigin = document.querySelector('meta[name=skyride-api-origin]').content || location.origin;
let user = null;
let oauthEnabled = false;
let sessionFailed = false;
let board = null;
let page = 0;
let requestBoard;
let refreshTimer;
let retryTimer;
let currentResult;
let authMessage;
let uploadMessage;
let boardError;
let myRank;
let myRankError;
let requestMyRank;
const queue = new Map();
const sending = new Set();

async function api(path, data, timeout = 4500) {
  const options = {
    signal: AbortSignal.timeout(timeout),
    credentials: path === '/api/leaderboard' ? 'omit' : 'include'
  };
  if (data !== undefined) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(new URL(path, apiOrigin), options);
  if (!response.ok) {
    const failure = new Error('HTTP ' + response.status);
    failure.status = response.status;
    throw failure;
  }
  return response;
}

function accountUI() {
  const account = byId('account');
  account.textContent = user ? user.name : t('signInShort');
  account.hidden = !user && !oauthEnabled;
  account.title = user ? '@' + user.username : t('signIn');
  byId('boardIdentity').textContent = user
    ? t('accountBest', { name: user.name, best: formatNumber(user.best) })
    : t(oauthEnabled ? 'boardConsent' : !onWeb ? 'webOnly'
      : sessionFailed ? 'accountOffline' : 'oauthUnavailable');
  byId('signIn').hidden = Boolean(user) || !oauthEnabled;
  byId('signOut').hidden = !user;
  byId('resultAuth').hidden = Boolean(user);
  byId('resultSignIn').hidden = Boolean(user) || !oauthEnabled;
}

async function loadSession() {
  if (!onWeb) return;
  try {
    const status = await (await api('/api/session')).json();
    const previousId = user?.id;
    user = status.user;
    if (previousId !== user?.id) {
      myRank = undefined;
      myRankError = '';
      requestMyRank = null;
    }
    oauthEnabled = status.oauthEnabled;
    sessionFailed = false;
    if (user) {
      try {
        for (const key of Object.keys(localStorage)) {
          if (!key.startsWith(queuePrefix)) continue;
          const pending = JSON.parse(localStorage.getItem(key));
          if (pending?.playerId === user.id) queue.set(pending.id, pending);
        }
      } catch {}
      flush();
    }
  } catch {
    sessionFailed = true;
  }
  accountUI();
  renderMyRank();
  if (user && dialog.open) void refreshMyRank();
}

const initialSession = loadSession();
accountUI();

function signInWithX() {
  location.assign(new URL('/auth/x', apiOrigin));
}

export async function chooseStartMode() {
  await initialSession;
  if (user) return 'ranked';
  if (!onWeb || !oauthEnabled) return 'offline';

  const prompt = byId('startPrompt');
  prompt.returnValue = 'cancel';
  const choice = await new Promise(resolve => {
    prompt.addEventListener('close', () => resolve(prompt.returnValue), { once: true });
    prompt.showModal();
  });
  if (choice === 'login') signInWithX();
  return choice === 'offline' ? 'offline' : 'cancel';
}

byId('startLogin').onclick = () => byId('startPrompt').close('login');
byId('startOffline').onclick = () => byId('startPrompt').close('offline');

if (onWeb) {
  const url = new URL(location.href);
  const authStatus = url.searchParams.get('auth');
  if (authStatus) {
    url.searchParams.delete('auth');
    history.replaceState(null, '', url);
    const notice = byId('authStatus');
    authMessage = ({
      ok: 'signedIn',
      failed: 'signInFailed',
      cancelled: 'signInCancelled',
      unavailable: 'oauthUnavailable'
    })[authStatus] || 'signInFailed';
    notice.textContent = t(authMessage);
    notice.hidden = false;
    setTimeout(() => { notice.hidden = true; }, 7000);
  }
}

export async function beginRankedRun() {
  if (!onWeb) return null;
  await initialSession;
  if (!user) return null;
  try {
    const attempt = await (await api('/api/runs', {})).json();
    if (attempt.ruleset !== RULESET) return { error: 'ruleStart' };
    return { ...attempt, inputs: [] };
  } catch (error) {
    if (error.status === 401) void loadSession();
    return { error: 'unrankedStart' };
  }
}

function resultMessage(key) {
  uploadMessage = key;
  const status = byId('uploadStatus');
  status.textContent = t(key);
  status.hidden = !key;
}

export function clearUploadStatus() {
  currentResult = null;
  resultMessage('');
}

export function saveRankedRun(attempt, ticks) {
  if (!attempt?.id || attempt.inputs.length > MAX_INPUTS || ticks > MAX_TICKS) {
    const message = attempt?.error || (attempt?.id ? 'tooLong' : '');
    resultMessage(message);
    return;
  }
  const pending = { id: attempt.id, playerId: attempt.playerId, ticks, inputs: attempt.inputs };
  queue.set(pending.id, pending);
  try { localStorage.setItem(queuePrefix + pending.id, JSON.stringify(pending)); } catch {}
  currentResult = pending.id;
  resultMessage('verifying');
  void upload(pending);
}

function removePending(id) {
  queue.delete(id);
  try { localStorage.removeItem(queuePrefix + id); } catch {}
}

async function upload(pending) {
  const { id, playerId, ticks, inputs } = pending;
  if (sending.has(id) || user?.id !== playerId) return;
  sending.add(id);
  const show = message => { if (currentResult === id) resultMessage(message); };
  try {
    const result = await (await api('/api/runs/' + id + '/finish', { ticks, inputs }, 15000)).json();
    removePending(id);
    if (user?.id === playerId) {
      user.best = Math.max(user.best, result.score);
      myRank = undefined;
      myRankError = '';
      requestMyRank = null;
      accountUI();
      if (dialog.open) void refreshMyRank();
    }
    show('submitted');
  } catch (error) {
    if ([404, 409, 413, 422].includes(error.status)) {
      removePending(id);
      show(error.status === 409 ? 'ruleChanged' : 'rejected');
    } else if (error.status === 401) {
      show('loginExpired');
      void loadSession();
    } else {
      show('queued');
    }
  } finally {
    sending.delete(id);
    scheduleRetry();
  }
}

function scheduleRetry() {
  clearTimeout(retryTimer);
  if (user && [...queue.values()].some(pending => pending.playerId === user.id)) {
    retryTimer = setTimeout(flush, 30_000);
  }
}

function flush() {
  clearTimeout(retryTimer);
  if (!navigator.onLine || !user) {
    scheduleRetry();
    return;
  }
  const pending = [...queue.values()].find(entry => entry.playerId === user.id && !sending.has(entry.id));
  if (pending) void upload(pending);
}

window.addEventListener('online', () => {
  if (sessionFailed) void loadSession();
  else flush();
});

function playerLabel(item) {
  const player = document.createElement('div');
  player.className = 'player-cell';
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = Array.from(item.name)[0] || 'X';
  avatar.setAttribute('aria-hidden', 'true');
  if (item.avatar && /^https:\/\/(pbs|abs)\.twimg\.com\//.test(item.avatar)) {
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove();
    img.src = item.avatar;
    avatar.append(img);
  }

  const name = document.createElement('span');
  name.className = 'player-label';
  const title = document.createElement('strong');
  title.textContent = item.name;
  title.title = item.name;
  const handle = document.createElement('small');
  handle.textContent = '@' + item.username;
  handle.title = handle.textContent;
  name.append(title, handle);
  player.append(avatar, name);
  return player;
}

function renderBoard() {
  const entries = board?.entries || [];
  const total = Math.max(1, Math.ceil(entries.length / pagesize));
  page = Math.min(page, total - 1);
  const items = entries.slice(page * pagesize, (page + 1) * pagesize);

  byId('rankRows').replaceChildren(...items.map(item => {
    const row = document.createElement('tr');
    row.classList.toggle('is-me', item.username.toLowerCase() === user?.username.toLowerCase());

    const rank = row.insertCell();
    rank.className = item.rank <= 3 ? 'place medal' : 'place';
    rank.textContent = String(item.rank);

    row.insertCell().append(playerLabel(item));
    row.insertCell().textContent = formatNumber(item.score);
    row.insertCell().textContent = formatNumber(item.distance) + ' ' + t('metres');
    return row;
  }));
  byId('rankTable').hidden = !items.length;
  byId('boardFooter').hidden = total === 1;
  byId('rankPrev').disabled = page === 0;
  byId('rankNext').disabled = page + 1 >= total;
  byId('rankPage').textContent = t('pageCount', { page: page + 1, total });
  const status = byId('rankStatus');
  status.hidden = !boardError && items.length > 0;
  status.textContent = t(boardError || (board ? 'emptyBoard' : onWeb ? 'loadingBoard' : 'webOnly'));
  byId('boardInfo').textContent = t('boardInfo') + (board ? ' · ' + formatTime(board.updatedAt) : '');
  renderMyRank();

}

function renderMyRank() {
  const visible = Boolean(user) && !board?.entries.some(entry =>
    entry.username.toLowerCase() === user.username.toLowerCase());
  byId('myRank').hidden = !visible;
  if (!visible) return;

  const entry = myRank?.playerId === user.id ? myRank.entry : undefined;
  byId('myRankDetails').hidden = !entry;
  byId('myRankStatus').hidden = Boolean(entry);
  byId('myRankStatus').textContent = t(myRankError || (
    entry === undefined ? 'myRankLoading' : 'myRankUnranked'));
  if (!entry) return;

  byId('myRankPosition').textContent = '#' + formatNumber(entry.rank);
  byId('myRankPlayer').replaceChildren(playerLabel(user));
  byId('myRankScore').textContent = formatNumber(entry.score) + ' ' + t('points');
  byId('myRankDistance').textContent = formatNumber(entry.distance) + ' ' + t('metres');
}

async function refreshMyRank() {
  if (!user || requestMyRank) return;
  const playerId = user.id;
  const pending = {};
  requestMyRank = pending;
  try {
    const result = await (await api('/api/leaderboard/me')).json();
    if (user?.id !== playerId || requestMyRank !== pending) return;
    myRank = { playerId, entry: result.entry };
    myRankError = '';
  } catch (error) {
    if (user?.id !== playerId || requestMyRank !== pending) return;
    myRankError = 'myRankFailed';
    if (error.status === 401) void loadSession();
  } finally {
    if (requestMyRank === pending) requestMyRank = null;
    renderMyRank();
  }
}

function scheduleBoard(delay) {
  clearTimeout(refreshTimer);
  if (!dialog.open || !onWeb || document.hidden) return;
  refreshTimer = setTimeout(refreshBoard, delay);
}

async function refreshBoard() {
  if (!onWeb || requestBoard) return;
  void refreshMyRank();
  requestBoard = (async () => {
    try {
      const response = await api('/api/leaderboard');
      board = await response.json();
      boardError = '';
      renderBoard();
      const serverClock = Date.parse(response.headers.get('Date') ?? '');
      const age = Number(response.headers.get('Age')) || 0;
      const next = board.nextRefreshAt - (Number.isFinite(serverClock) ? serverClock + age * 1000 : board.updatedAt);
      scheduleBoard(Math.max(15_000, Math.min(300_000, next + 1_500)));
    } catch {
      boardError = board ? 'staleBoard' : 'failedBoard';
      renderBoard();
      scheduleBoard(30_000);
    } finally {
      requestBoard = null;
    }
  })();
}

function openBoard() {
  if (dialog.open) return;
  if (sessionFailed) void loadSession();
  page = 0;
  accountUI();
  renderBoard();
  dialog.showModal();
  byId('closeBoard').focus();
  void refreshBoard();
}

document.querySelectorAll('[data-board-open]').forEach(button => button.onclick = openBoard);
byId('account').onclick = openBoard;
byId('closeBoard').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => clearTimeout(refreshTimer));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(refreshTimer);
  else if (dialog.open) void refreshBoard();
});
byId('rankPrev').onclick = () => { page--; renderBoard(); byId('rankViewport').scrollTop = 0; };
byId('rankNext').onclick = () => { page++; renderBoard(); byId('rankViewport').scrollTop = 0; };
byId('signIn').onclick = signInWithX;
byId('resultSignIn').onclick = byId('signIn').onclick;
byId('signOut').onclick = async () => {
  try {
    await api('/api/logout', {});
    user = null;
    myRank = undefined;
    myRankError = '';
    requestMyRank = null;
    clearTimeout(retryTimer);
    accountUI();
    renderBoard();
  } catch {
    byId('boardIdentity').textContent = t('signOutFailed');
  }
};

onLanguageChange(() => {
  accountUI();
  resultMessage(uploadMessage);
  if (authMessage) byId('authStatus').textContent = t(authMessage);
  if (dialog.open) renderBoard();
});
