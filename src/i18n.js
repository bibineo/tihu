const strings = {
  pageTitle: ['云端飞骑 · Pelican Skyride', 'Pelican Skyride'],
  gameName: ['云端飞骑', 'Pelican Skyride'],
  creatorProfile: ['在 X 上查看 neolee_ai', 'View neolee_ai on X'],
  canvasLabel: ['鹈鹕骑自行车的 3D 空中跑酷游戏', '3D pelican cycling game'],
  options: ['游戏选项', 'Game options'],
  language: ['界面语言', 'Language'],
  soundOff: ['关闭声音', 'Mute sound'],
  soundOn: ['打开声音', 'Unmute sound'],
  fullscreen: ['全屏', 'Fullscreen'],
  exitFullscreen: ['退出全屏', 'Exit fullscreen'],
  pause: ['暂停', 'Pause'],
  onlineOptions: ['联机功能', 'Online features'],
  boardShort: ['全球榜', 'Leaderboard'],
  localBest: ['最高纪录', 'Personal best'],
  points: ['分', 'pts'],
  metres: ['米', 'm'],
  start: ['开始骑行', 'Start riding'],
  changeLane: ['换道', 'Switch lanes'],
  spaceKey: ['空格', 'Space'],
  jumpControls: ['跳跃 / 二段跳', 'Jump / Double jump'],
  touchControls: ['左右滑动换道 · 上滑或轻点跳跃 · 可二段跳', 'Swipe left or right to change lanes. Tap or swipe up to jump.'],
  left: ['向左换道', 'Switch left'],
  right: ['向右换道', 'Switch right'],
  jump: ['跳跃', 'Jump'],
  collected: ['收集金币', 'Coins collected'],
  distanceRidden: ['骑行米数', 'Distance (m)'],
  highScore: ['最高分', 'Best score'],
  tipScore: ['沿着金币的弧线起跳，每枚金币计 10 分。', 'Follow the coin arc when you jump. Each coin is worth 10 points.'],
  tipHazards: ['高塔必须换道，断桥可以用二段跳飞越。', 'Switch lanes to dodge towers. Double-jump across wider gaps.'],
  back: ['返回主页', 'Back to home'],
  boardTitle: ['全球排行榜', 'Global leaderboard'],
  boardInfo: ['前 500 名 · 每 5 分钟更新', 'Top 500 · Updates every 5 min'],
  myRank: ['我的名次', 'My rank'],
  myRankLoading: ['正在读取你的名次…', 'Loading your rank…'],
  myRankUnranked: ['尚未排名，登录后完成一局即可获得名次。', 'Not ranked yet. Finish a ride while signed in to get your rank.'],
  myRankFailed: ['暂时读不到你的名次，稍后会重试。', 'Could not load your rank. Retrying shortly.'],
  closeBoard: ['关闭排行榜', 'Close leaderboard'],
  signIn: ['通过 X 登录', 'Sign in with X'],
  signInShort: ['X 登录', 'X sign-in'],
  resultSignInNotice: ['登录 X 后开始的游戏，成绩才能计入全球排行榜。', 'Sign in with X before starting a ride for your score to count toward the global leaderboard.'],
  resultSignIn: ['登录 X，参与全球排名', 'Sign in with X to compete'],
  startPromptTitle: ['参与全球排行榜？', 'Join the global leaderboard?'],
  startPromptMessage: ['使用社媒账号登录，游戏成绩可以同步到全球排行榜。现在登录吗？', 'Sign in with a social account to sync your scores to the global leaderboard. Sign in now?'],
  startLogin: ['是，登录 Twitter', 'Yes, sign in with Twitter'],
  startOffline: ['否，单机游玩', 'No, play offline'],
  signOut: ['退出登录', 'Sign out'],
  position: ['排名', 'Rank'],
  player: ['玩家', 'Player'],
  score: ['积分', 'Score'],
  distance: ['距离', 'Distance'],
  previousPage: ['上一页', 'Previous'],
  nextPage: ['下一页', 'Next'],
  support: ['无法启动 3D 画面。请使用支持 WebGL 2 的浏览器，并开启硬件加速。', 'Unable to start 3D graphics. Use a browser with WebGL 2 and hardware acceleration enabled.'],
  paused: ['骑行暂停', 'Ride paused'],
  record: ['刷新纪录！', 'New personal best!'],
  rideEnded: ['本次骑行结束', 'Ride complete'],
  fell: ['掉下了断桥，试试空中再跳一次', 'You missed the landing. Try jumping again midair.'],
  hitTower: ['撞上了高塔，提前换道躲开它', 'You hit a tower. Switch lanes a little earlier.'],
  hitFence: ['撞上了路障，跟着金币的弧线起跳', 'You hit a barrier. Follow the coin arc when you jump.'],
  currentScore: ['当前积分 {score}', 'Current score: {score}'],
  continue: ['继续骑行', 'Resume ride'],
  replay: ['再骑一次', 'Ride again'],
  promptLeftTouch: ['向左滑动，避开高塔', 'Swipe left to dodge the towers'],
  promptLeft: ['← 左移换道，避开高塔', '← Switch left to dodge the towers'],
  promptJumpTouch: ['轻点跳跃，空中可再跳一次', 'Tap to jump. Tap again midair.'],
  promptJump: ['空格跳跃，空中可再跳一次', 'Press Space to jump. Press again midair.'],
  promptGap: ['在红线前起跳，飞越断桥', 'Jump before the red line to clear the gap'],
  promptCoins: ['每枚金币 +10 分', '+10 points per coin'],
  promptLong: ['长断桥 · 连跳两次穿过金环', 'Double-jump through the ring'],
  promptAgain: ['再跳一次！', 'Jump again!'],
  accountBest: ['{name} · 个人最高 {best} 分', '{name} · Personal best: {best} pts'],
  boardConsent: ['登录后开始的对局会计入排名，入榜时公开你的 X 名称与头像。', 'Rides started after sign-in count toward the leaderboard. Your X name and avatar are public if you rank.'],
  accountOffline: ['账号服务暂不可用。', 'Sign-in service is temporarily unavailable.'],
  oauthUnavailable: ['当前服务器尚未开通 X 登录。', 'X sign-in is unavailable on this server.'],
  webOnly: ['通过服务器地址打开游戏即可使用 X 登录和全球榜。', 'Open the hosted game to sign in with X and view the global leaderboard.'],
  signedIn: ['已通过 X 登录', 'Signed in with X'],
  signInFailed: ['X 授权失败，请重新登录', 'X sign-in failed. Try signing in again.'],
  signInCancelled: ['已取消 X 授权', 'X sign-in cancelled'],
  signOutFailed: ['退出失败，请重试。', 'Could not sign out. Try again.'],
  ruleStart: ['游戏规则已更新，请刷新页面后再参与排行。', 'The rules have changed. Reload the page before starting a ranked ride.'],
  unrankedStart: ['本局未连接到排行榜，成绩将保存在这台设备上。', 'The leaderboard was unreachable at the start. This ride counts toward your local record.'],
  tooLong: ['本局超过排行对局的记录上限。', 'This ride exceeded the ranked recording limit.'],
  verifying: ['正在验证并保存本局成绩…', 'Verifying and saving your score…'],
  submitted: ['已记入全球排行 · 榜单最多 5 分钟更新', 'Ranked score saved. Standings update within 5 minutes.'],
  ruleChanged: ['规则版本已变更，本局积分已保存在本机。', 'The rules have changed. Your score was saved locally.'],
  rejected: ['本局未通过排行验证，积分已保存在本机。', 'This ride could not be verified. Your score was saved locally.'],
  loginExpired: ['登录已过期，重新登录后会重试上传。', 'Your session expired. Sign in again to retry the upload.'],
  queued: ['已暂存本局，连接恢复后自动提交。', 'Score queued. It will upload when the server is reachable.'],
  pageCount: ['{page} / {total} 页', 'Page {page} of {total}'],
  emptyBoard: ['排行榜还没有成绩。登录并完成一局，留下第一条纪录。', 'There are no ranked scores yet. Sign in and finish a ride to set the first record.'],
  loadingBoard: ['正在读取全球排名…', 'Loading the global leaderboard…'],
  staleBoard: ['暂时无法刷新，正在显示上一次的排行。', 'Could not refresh. Showing the last available standings.'],
  failedBoard: ['暂时读不到排行榜，稍后会重试。', 'Could not load the leaderboard. Retrying shortly.']
};

const key = 'pelicanSkyride.locale';
let language = 'zh-CN';
try {
  if (localStorage.getItem(key) === 'en') language = 'en';
} catch {}

export function t(id, values = {}) {
  const phrase = strings[id]?.[language === 'en' ? 1 : 0] ?? '';
  return phrase.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

let numberFormatter;
let timeFormatter;
export const formatNumber = value => numberFormatter.format(value);
export const formatTime = value => timeFormatter.format(value);
const selector = document.getElementById('language');

function applyLanguage() {
  document.documentElement.lang = language;
  document.title = t('pageTitle');
  numberFormatter = new Intl.NumberFormat(language);
  timeFormatter = new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit', hour12: false });

  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  for (const element of document.querySelectorAll('[data-i18n-label]')) {
    const label = t(element.dataset.i18nLabel);
    element.setAttribute('aria-label', label);
    if (element.hasAttribute('title')) element.title = label;
  }
  selector.value = language;
}
applyLanguage();
selector.addEventListener('change', () => {
  language = selector.value === 'en' ? 'en' : 'zh-CN';
  try { localStorage.setItem(key, language); } catch {}
  applyLanguage();
  document.dispatchEvent(new Event('languagechange'));
});

export function onLanguageChange(callback) {
  document.addEventListener('languagechange', callback);
}
