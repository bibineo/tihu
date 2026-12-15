import { createHash, randomBytes } from 'node:crypto';

const AUTHORIZE = 'https://x.com/i/oauth2/authorize';
const TOKEN = 'https://api.x.com/2/oauth2/token';
const PROFILE = 'https://api.x.com/2/users/me?user.fields=profile_image_url';

export const token = () => randomBytes(32).toString('base64url');
export const hash = value => createHash('sha256').update(value).digest('base64url');

export function createOAuth({ clientId, clientSecret, origin }, request = fetch) {
  const enabled = Boolean(clientId && clientSecret);
  const redirectUri = new URL('/auth/x/callback', origin).href;

  function authorize(state, verifier) {
    const url = new URL(AUTHORIZE);
    url.search = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: 'tweet.read users.read',
      state,
      code_challenge_method: 'S256',
      code_challenge: hash(verifier)
    }).toString().replaceAll('+', '%20');
    return url;
  }

  async function profile(code, verifier) {
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await request(TOKEN, {
      method: 'POST',
      redirect: 'error',
      headers: { Authorization: 'Basic ' + credentials },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier
      }),
      signal: AbortSignal.timeout(8500)
    });
    if (!response.ok) throw new Error('X token exchange HTTP ' + response.status);
    const { access_token: accessToken } = await response.json();
    if (typeof accessToken !== 'string' || !accessToken) throw new Error('Empty X access token');

    const lookup = await request(PROFILE, {
      headers: { Authorization: 'Bearer ' + accessToken },
      redirect: 'error',
      signal: AbortSignal.timeout(8500)
    });
    if (!lookup.ok) throw new Error('X profile lookup HTTP ' + lookup.status);
    const { data } = await lookup.json();
    if (!data || typeof data.id !== 'string' || !/^\d{1,24}$/.test(data.id) || !/^[a-zA-Z0-9_]{1,50}$/.test(data.username) ||
        typeof data.name !== 'string') throw new Error('Invalid X profile');

    let avatar = null;
    try {
      const url = new URL(data.profile_image_url);
      const isProfile = url.origin === 'https://pbs.twimg.com' && url.pathname.startsWith('/profile_images/');
      const isDefault = ['https://pbs.twimg.com', 'https://abs.twimg.com'].includes(url.origin) &&
        url.pathname.startsWith('/sticky/default_profile_images/');
      if ((isProfile || isDefault) && !url.username && !url.password && url.href.length <= 1024) avatar = url.href;
    } catch {}
    return { id: data.id, username: data.username, name: data.name.trim().slice(0, 100) || data.username, avatar };
  }
  return { enabled, authorize, profile };
}
