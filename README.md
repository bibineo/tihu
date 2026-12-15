<div align="center">

# 云端飞骑 · Pelican Skyride

骑上自行车，和鹈鹕一起穿过浮空岛、断桥与金环。

[在线游玩](https://tihu.dfunapp.com) · [作者 X](https://x.com/neolee_ai) · [游戏发布帖](https://x.com/neolee_ai/status/2132313587297538247) · [English](README.en.md)

</div>

[![云端飞骑首页，戴着风镜的鹈鹕骑在空中轨道上](docs/images/menu.jpg)](https://tihu.dfunapp.com)

一个用 Three.js 实现的 3D 无限跑酷游戏。鹈鹕会自动蹬车前进，你需要换道、跳跃和二段跳，收集金币并挑战自己的最高纪录。游戏提供中文和英文界面，支持键盘与触屏，也可以连接自部署的排行榜服务。

## 游戏画面

| 空中轨道与金币 | 长断桥与二段跳 |
| --- | --- |
| ![在浮空轨道上换道并收集金币](docs/images/ride.jpg) | ![二段跳穿越长断桥前的金环](docs/images/flight.jpg) |

![一局结束后的金币、距离和积分结算](docs/images/score.jpg)

截图来自游戏运行画面。实玩演示见[游戏发布帖](https://x.com/neolee_ai/status/2132313587297538247)。

## 可以玩到什么

- **一条无限赛道**。开局约 100 米固定，后续随机组合高塔、矮栏、窄桥、断桥和金环，速度随距离增加。
- **空中骑行**。沿着弯曲起伏的轨道换道，用跳跃和二段跳跨越缺口。
- **金币积分**。每枚金币计 10 分，结算展示金币数、骑行距离、本局积分与最高纪录。
- **本地纪录**。浏览器保存最高分、语言和静音偏好，离线也可以反复挑战。
- **中英文切换**。在右上角选择中文或 English，即时切换并保留偏好。
- **全球排行榜**。X 登录后提交成绩，展示前 500 名玩家的头像、名称与最高分。未上榜的玩家可查看自己的实际名次。
- **游戏原声**。通过 Web Audio 生成音乐、风声和金币、跳跃、穿环音效。

## 快速开始

需要 Node.js 22 或更高版本，以及支持 WebGL 2 的浏览器。

```sh
git clone https://github.com/bibineo/tihu.git
cd tihu
npm ci
npm run build
npm run dev
```

打开 [http://localhost:8080](http://localhost:8080)。本地开发模式使用 PGlite，将数据保存在被 Git 忽略的 `.local-pg/` 目录。没有 X 凭据时可以访客游玩并查看空榜。

也可以直接用浏览器打开仓库中的 `index.html` 离线游玩。该文件包含脚本、3D 场景与天空插画，修改源码后运行 `npm run build` 更新它。X 登录、联网榜单和成绩同步需要 HTTP 服务及相应后端配置。

本地开发默认不需要 `.env`。如果已有生产环境配置，请为本地开发将 `APP_ORIGIN` 与 `API_ORIGIN` 都设为 `http://localhost:8080`。

## 操作

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 开始或重玩 | 空格 / Enter | 点击开始或再骑一次 |
| 换道 | ← → / A D | 左右滑动或点击方向键 |
| 跳跃 | 空格 / ↑ / W | 轻点画面、上滑或点击 ↑ |
| 二段跳 | 在空中再次跳跃 | 在空中再次跳跃 |
| 暂停或继续 | Esc / P | 点击暂停或继续骑行 |

高塔需要提前换道，矮栏可以跳过。长断桥前，在地面箭头附近起跳，接近第一次跳跃的最高点时再跳一次。窄桥只剩一条轨道时，沿着金币路线保持方向。

## 排行榜与成绩同步

服务端使用 Node.js 和 PostgreSQL。登录通过 X OAuth 2.0 与 PKCE 完成，读取玩家的名称、用户名和头像。每位玩家只用自己的最高成绩参与排名，依次按金币数、距离、达成时间和玩家 ID 排序。

前 500 名的公共榜单缓存 5 分钟，并合并同时到达的刷新请求。响应支持 gzip、ETag 和条件请求，浏览器每页显示 20 条记录并按需加载头像。个人名次同样有最长 5 分钟的缓存，提交成绩后清除自己的缓存。

每局由服务端分配随机种子，客户端记录操作，完赛后由服务端复算金币和距离。复算可以验证成绩与游戏规则一致，自动操作仍可能获得有效成绩。单局最多支持 4 小时有效骑行时间及 16,000 次操作。断线时客户端暂存待上传成绩，继续使用同一浏览器和账号可以重试。

## 自部署

仓库提供 Docker Compose、PostgreSQL 和 Caddy 配置。详细步骤、环境变量和 X 回调配置见[部署指南](docs/DEPLOYMENT.md)。

```sh
cp .env.example .env
# 编辑 .env，填写自己的域名、数据库密码及可选的 X 应用凭据
docker compose up -d --build
```

`.env.example` 仅包含示例域名和空凭据。开源仓库排除了真实密钥、数据库、玩家资料、内部服务器地址和本地录像。部署副本使用自己的数据库和 X 应用。

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 将源码与插画打包为独立 `index.html` |
| `npm test` | 碰撞、二段跳，以及 9 条各 10 公里随机路线的可通行性检查 |
| `npm run test:server` | 使用内存数据库和模拟 X 响应测试登录、榜单、个人名次与成绩校验 |
| `npm run test:browser` | 使用本机 Chrome 检查操作、结算、重玩、存档及不同屏幕布局 |
| `npm run test:flight` | 使用固定随机路线检查长断桥和穿环 |
| `npm run test:online` | 服务端测试及 Chrome 联机流程检查 |

浏览器测试需要本机安装 Google Chrome。GitHub Actions 会执行构建、游戏逻辑和服务端测试。

```text
src/                 场景、鹈鹕与自行车、赛道、物理、音频、界面和多语言
server/              X 授权、PostgreSQL、排行榜、个人名次和操作复算
assets/sky.png       天空插画
docs/images/         游戏运行截图
docs/DEPLOYMENT.md   自部署指南
index.html           可直接打开的独立网页
build.mjs            单文件构建脚本
compose.yaml         应用、PostgreSQL 与 HTTPS 服务
```

## 作者与许可

由 [neolee_ai](https://x.com/neolee_ai) 制作。欢迎在 [X 游戏发布帖](https://x.com/neolee_ai/status/2132313587297538247)交流游玩体验，也可以在 [Issues](https://github.com/bibineo/tihu/issues) 报告问题。

项目代码和原创素材采用 [MIT License](LICENSE)。第三方依赖保留各自许可证，详见[第三方声明](THIRD_PARTY_NOTICES.md)。Three.js 的 MIT 许可文本也嵌入了独立网页。
