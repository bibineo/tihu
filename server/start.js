import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { createApp } from './app.js';
import { createOAuth } from './oauth.js';

const port = Number(process.env.PORT || 8080);
const local = process.argv.includes('--local');
if (!local && !process.env.APP_ORIGIN) throw new Error('Set APP_ORIGIN to the public game URL');
function publicOrigin(value, label) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.href !== url.origin + '/' || (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback))) {
    throw new Error(label + ' must be a bare HTTPS origin, or HTTP loopback for local testing');
  }
  return url.origin;
}
const origin = publicOrigin(process.env.APP_ORIGIN || `http://localhost:${port}`, 'APP_ORIGIN');
const apiOrigin = publicOrigin(process.env.API_ORIGIN || origin, 'API_ORIGIN');
const clientId = process.env.X_CLIENT_ID;
const clientSecret = process.env.X_CLIENT_SECRET;
if (Boolean(clientId) !== Boolean(clientSecret)) throw new Error('Set both X_CLIENT_ID and X_CLIENT_SECRET');

let db;
let closeDb;
if (local) {
  const { PGlite } = await import('@electric-sql/pglite');
  const engine = new PGlite(process.env.LOCAL_PG_DATA || '.local-pg');
  db = { query: async (sql, args) => {
    if (!args?.length && sql === schema) return engine.exec(sql);
    const result = await engine.query(sql, args);
    return { ...result, rowCount: result.affectedRows };
  } };
  closeDb = () => engine.close();
} else {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.PG_POOL_SIZE || 10),
    connectionTimeoutMillis: 4000,
    statement_timeout: 6000,
    idleTimeoutMillis: 30_000
  });
  pool.on('error', error => console.warn('Idle database connection failed', error.code ?? error.name));
  db = pool;
  closeDb = () => pool.end();
}
const schema = await readFile(new URL('schema.sql', import.meta.url), 'utf8');
await db.query(schema);
const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const oauth = createOAuth({ clientId, clientSecret, origin: apiOrigin });
const app = createApp({ db, oauth, origin, apiOrigin, page, trustProxy: process.env.TRUST_PROXY === '1' });

async function cleanup() {
  for (const sql of [
    'DELETE FROM oauth_states WHERE expires_at < now()',
    'DELETE FROM sessions WHERE expires_at < now()',
    "DELETE FROM runs WHERE finished_at IS NULL AND started_at < now() - interval '3 days'"
  ]) await db.query(sql);
}
const janitor = setInterval(() => cleanup().catch(error => {
  console.warn('Database cleanup failed', error.code ?? error.name);
}), 15 * 60_000).unref();
app.listen(port, process.env.HOST || (local ? '127.0.0.1' : '0.0.0.0'), () => {
  console.log('Skyride listening on port', port, 'for', origin, 'using API', apiOrigin);
});
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  clearInterval(janitor);
  app.close(() => closeDb().catch(console.error));
});
