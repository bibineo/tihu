# 自部署 · Self-hosting

## Docker 部署

需要可运行 Docker Compose 的服务器、自己管理的域名，以及 PostgreSQL 的持久存储空间。

1. 将游戏域名和 API 域名指向自己的服务器。示例使用 `game.example.com` 和 `api.example.com`。
2. 在项目目录运行 `cp .env.example .env`。
3. 将 `APP_ORIGIN` 和 `API_ORIGIN` 改为自己的 HTTPS 地址，仅保留协议、主机名和可选端口。
4. 为 `POSTGRES_PASSWORD` 设置随机密码。需要 X 登录时，再填写自己的 `X_CLIENT_ID` 和 `X_CLIENT_SECRET`。不填写 X 凭据时，游戏与公共榜单仍可运行。
5. 确认服务器的 80 和 443 端口可以由 Caddy 使用，然后运行以下命令。

```sh
docker compose up -d --build
docker compose logs --tail=100 app
```

Caddy 为两个域名提供 HTTPS，并把请求转发给应用。PostgreSQL 和证书使用持久卷，应用启动时自动创建数据表。使用自己的 API 域名检查 `/healthz`，然后从游戏域名测试登录、游玩和成绩上传。

不要提交 `.env`、数据库备份或玩家数据。配置示例保持空凭据，生产密码只保存在部署环境。

## X 应用配置

在 [X Developer Console](https://console.x.com/) 配置支持 OAuth 2.0 的 Web App，并使用只读权限。

| 配置项 | 示例 |
| --- | --- |
| 网站地址 | `https://game.example.com` |
| 回调地址 | `https://api.example.com/auth/x/callback` |
| `APP_ORIGIN` | `https://game.example.com` |
| `API_ORIGIN` | `https://api.example.com` |
| `X_CLIENT_ID` | 自己的 OAuth 2.0 Client ID |
| `X_CLIENT_SECRET` | 自己的 OAuth 2.0 Client Secret |

代码请求 `tweet.read users.read` scope，用当前用户资料查询获取玩家身份和头像。访问令牌仅在该请求流程中使用。应用自己的登录会话有效期为 30 天，数据库保存会话令牌的哈希。

更改服务器上的 X 凭据后，重新创建应用容器以加载新配置。

```sh
docker compose up -d --force-recreate app
```

## 使用已有 PostgreSQL 与反向代理

```sh
npm ci
npm run build
npm start
```

启动前提供 `APP_ORIGIN`、`API_ORIGIN`，以及 `DATABASE_URL` 或标准 PostgreSQL 环境变量。两个域名都代理到同一应用端口，保留各自的 Host 请求头。

| 环境变量 | 用途与默认值 |
| --- | --- |
| `APP_ORIGIN` | 游戏对外地址，生产必填 |
| `API_ORIGIN` | API 对外地址，默认与游戏地址相同 |
| `PORT` | 应用端口，默认 `8080` |
| `HOST` | 生产默认 `0.0.0.0`，本地模式默认 `127.0.0.1` |
| `DATABASE_URL` | PostgreSQL 连接地址，也可用 `PGHOST`、`PGPORT`、`PGDATABASE`、`PGUSER`、`PGPASSWORD` |
| `PG_POOL_SIZE` | 数据库连接池上限，默认 `10` |
| `X_CLIENT_ID` / `X_CLIENT_SECRET` | 可选，必须同时提供 |
| `TRUST_PROXY` | 仅当应用只接受受信代理连接，且代理覆盖 `X-Real-IP` 时设为 `1` |
| `LOCAL_PG_DATA` | 本地 PGlite 数据目录，默认 `.local-pg` |

跨域带凭据的请求仅允许配置的游戏域名。应用提供源站校验、HttpOnly Cookie、OAuth state 与 PKCE 校验、请求体限制、登录频率限制和成绩复算并发限制。

生产数据位于自己的 PostgreSQL 实例或 Docker 持久卷，部署者负责备份与访问控制。榜单缓存保存在单个应用进程内，多实例部署时每个实例分别维护自己的缓存。

<a id="english"></a>

## English

Use a server with Docker Compose and point your game and API domains to it. Copy `.env.example` to `.env`, replace the placeholder domains, and set a random PostgreSQL password. Leave both X credential fields empty for guest play, or configure your own OAuth 2.0 Web App with read-only permissions.

Register `https://api.example.com/auth/x/callback` as the X callback, substituting your API domain. Set the website to your game domain. The application requests `tweet.read users.read` and uses the current-user endpoint for identity and avatar data. Access tokens are used during that request flow. Application sessions last 30 days and are stored as hashed tokens.

Run `docker compose up -d --build` with ports 80 and 443 available for Caddy. The provided configuration provisions HTTPS and persistent PostgreSQL and certificate volumes. Check `/healthz` on your API host, then test sign-in and score submission from the game host. Recreate the app container after changing credentials.

For an existing proxy and database, run `npm ci`, `npm run build` and `npm start` with both public origins and either `DATABASE_URL` or the standard PostgreSQL environment variables. Keep the incoming Host header. Enable `TRUST_PROXY=1` only when the application is reachable solely through a trusted proxy that overwrites `X-Real-IP`.

`PORT` defaults to 8080 and the production bind address defaults to `0.0.0.0`. `PG_POOL_SIZE` defaults to 10. Public origins must be bare HTTPS origins. HTTP loopback is accepted for local development. Local mode defaults to `http://localhost:8080` with PGlite data in `.local-pg/`.

Keep `.env`, credentials, player data and database backups out of Git. Each deployment uses its own X application and database. The operator manages backups and database access. Leaderboard caches are process-local, so multiple instances refresh their caches independently.
