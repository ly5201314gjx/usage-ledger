<div align="center">

# Usage Ledger

### 给 Paseo / OpenCode 的私人 Token 观测台

一套轻量、准确、可远程访问的 Token 使用记录系统。
它把每一次模型响应变成可检索的明细，让“今天到底用了多少”不再靠猜。

<p>
  <a href="https://github.com/ly5201314gjx/usage-ledger/stargazers"><img src="https://img.shields.io/github/stars/ly5201314gjx/usage-ledger?style=flat-square&color=d8e66c&labelColor=183b32" alt="Stars"></a>
  <a href="https://github.com/ly5201314gjx/usage-ledger/blob/master/LICENSE"><img src="https://img.shields.io/github/license/ly5201314gjx/usage-ledger?style=flat-square&color=75b4c9&labelColor=183b32" alt="License"></a>
  <img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-f4f1e9?style=flat-square&labelColor=183b32" alt="Cloudflare">
  <img src="https://img.shields.io/badge/PWA-ready-e18b70?style=flat-square&labelColor=183b32" alt="PWA">
</p>

<br>

![Usage Ledger dashboard](docs/dashboard-preview.svg)

</div>

## 它解决什么问题？

模型越来越多，供应商越来越杂，Context、缓存和推理 Token 也越来越难追踪。
Usage Ledger 不做复杂的计费平台，也不收集你的对话内容，它只做一件事：

> **把本机 Paseo / OpenCode 产生的 Token 用量，准确地记下来，并在任何设备上清楚地看见。**

你可以回答这些问题：

- 今天哪个模型用得最多？
- 昨天的总量是多少？和今天差多少？
- 某个模型在某个时间段消耗了多少？
- 哪一次响应造成了异常峰值？
- 输入、输出、推理、缓存读取分别占多少？

## 设计取向

Usage Ledger 的界面刻意避开常见的“AI 控制台”风格：没有黑色霓虹，没有无意义的渐变，没有堆满屏幕的装饰卡片。
它更像一张安静的工作台：浅色纸张、克制的绿色、清晰的数字、足够的留白，以及可以真正操作的明细表。

![Usage Ledger visual language](docs/visual-language.svg)

## 功能一览

| 能力 | 说明 |
| --- | --- |
| 逐条记录 | 每个 assistant response 单独入库，按消息 ID 幂等去重 |
| 五类 Token | 输入、输出、推理、缓存读取、缓存写入分别保存 |
| 精确时间 | 按响应完成时间记录，支持中国时区自然日和小时统计 |
| 模型筛选 | 新供应商和新模型实际产生响应后自动出现在列表 |
| 日期范围 | 今天、近 7 天、近 30 天、任意起止日期 |
| 趋势分析 | 日趋势、小时趋势、点击时间柱查看拆分数据 |
| 明细账本 | 模型、会话、完成时间和每类 Token 分页查看 |
| 手机友好 | 触控点击，不依赖 hover；适配窄屏和 PWA |
| 远程访问 | Cloudflare Worker 提供带密码的看板入口 |
| 隐私优先 | 只存 Token 元数据，不存 Prompt、回答、文件和密钥 |

## 数据流

![Usage Ledger architecture](docs/architecture.svg)

```text
Paseo / OpenCode
        │  本机读取 /session 与 /session/:id/message
        ▼
本地 watcher
        │  仅发送 Token 元数据，带写入密钥
        ▼
Cloudflare Worker
        │  鉴权、校验、幂等写入
        ▼
Cloudflare D1
        │  SQL 日期 / 模型 / 时间聚合
        ▼
Usage Ledger PWA
```

## 快速部署

### 环境要求

- Node.js 20 或更高版本
- Cloudflare 账号
- Wrangler
- Paseo 本机暴露的 OpenCode 端口

### 1. 创建 D1 数据库

```bash
npm install
npx wrangler login
npx wrangler d1 create usage-ledger
```

把命令返回的 `database_id` 填入 `wrangler.toml`，然后初始化表结构：

```bash
npx wrangler d1 execute usage-ledger --remote --file schema.sql
```

### 2. 设置 Worker 密钥

三个密钥都只通过 Wrangler Secret 保存，绝不要写进 Git：

```bash
npx wrangler secret put DASHBOARD_PASSWORD
npx wrangler secret put DASHBOARD_SECRET
npx wrangler secret put INGEST_SECRET
```

字段用途：

- `DASHBOARD_PASSWORD`：网页登录密码。
- `DASHBOARD_SECRET`：签发网页登录 Cookie 的 HMAC 密钥。
- `INGEST_SECRET`：本机 watcher 写入数据的密钥。

### 3. 部署看板

```bash
npx wrangler deploy
```

部署完成后，Worker 会输出一个 `workers.dev` 地址。浏览器打开它即可进入看板。

### 4. 启动本机 watcher

复制 `watcher/paseo-token-watcher.mjs` 到本机目录，并设置环境变量：

```powershell
$env:USAGE_LEDGER_URL = "https://your-worker.workers.dev/api/ingest"
$env:USAGE_LEDGER_INGEST_SECRET = "与 Worker 相同的 INGEST_SECRET"
$env:PASEO_PORTS = "2540,10084"
$env:USAGE_LEDGER_POLL_MS = "5000"
node .\paseo-token-watcher.mjs
```

watcher 会轮询 Paseo 的 OpenCode 兼容 API，只发送以下字段：

```json
{
  "id": "assistant-message-id",
  "sessionID": "session-id",
  "model": "provider/model",
  "time": 0,
  "tokens": {
    "input": 0,
    "output": 0,
    "reasoning": 0,
    "cacheRead": 0,
    "cacheWrite": 0
  }
}
```

## 本地开发

```bash
copy .dev.vars.example .dev.vars
npx wrangler dev
```

初始化本地 D1：

```bash
npx wrangler d1 execute usage-ledger --local --file schema.sql
```

检查代码：

```bash
npm run check
```

## PWA 安装

部署完成后，Usage Ledger 自带：

- Web App Manifest
- Service Worker
- 可安装图标
- 移动端主屏幕适配
- 网络优先的页面更新策略

在 Chrome / Edge 中打开看板后，使用地址栏的安装图标，或菜单中的“安装 Usage Ledger”。
手机端使用“添加到主屏幕”即可。

## 安全边界

请认真阅读：

- 不要提交 `DASHBOARD_PASSWORD`、`DASHBOARD_SECRET`、`INGEST_SECRET`。
- 不要提交 Cloudflare API Token、GitHub Token 或任何供应商 API Key。
- D1 只保存标准化 Token 元数据，不保存 Prompt、回答、文件和上下文正文。
- 如果凭据曾经出现在聊天、截图、日志或公开仓库中，请立即轮换。
- 公开部署时，建议使用强密码，并定期更新 `DASHBOARD_SECRET`。

## 项目结构

```text
src/index.js                       Worker、API、看板和 PWA 资源
schema.sql                         D1 表结构与索引
watcher/paseo-token-watcher.mjs    通用 Paseo/OpenCode 本机采集器
wrangler.toml                      本地部署配置
wrangler.example.toml              安全配置模板
docs/dashboard-preview.svg         看板预览图
docs/architecture.svg              架构数据流图
docs/visual-language.svg           视觉系统图
```

## 路线图

- [x] 逐条 assistant Token 记录
- [x] D1 持久化与幂等写入
- [x] 模型与日期区间筛选
- [x] 日 / 小时趋势
- [x] 移动端点击交互
- [x] PWA 安装
- [ ] CSV / JSON 明细导出
- [ ] 多用户与 Cloudflare Access
- [ ] 费用估算与供应商价格配置

## 贡献

欢迎提交 Issue、改进建议和 Pull Request。
如果要增加新的 Provider 适配，请优先保持“只传 Token 元数据、不传对话正文”的隐私边界。

## License

[MIT](LICENSE)
