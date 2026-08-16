<div align="center">

# Usage Ledger

### Paseo / OpenCode 的本机 Token 观测台

不用 Cloudflare Worker，不上传 Prompt，不依赖云端数据库。
Usage Ledger 连接本机 OpenCode 事件流，把每次模型响应实时写入 SQLite，
再用一张轻量的浅色看板展示模型、日期、小时和逐条 Token 明细。

<p>
  <img src="https://img.shields.io/badge/Node.js-24%2B-183b32?style=flat-square" alt="Node.js">
  <img src="https://img.shields.io/badge/SQLite-local-d8e66c?style=flat-square&labelColor=183b32" alt="SQLite">
  <img src="https://img.shields.io/badge/SSE-realtime-75b4c9?style=flat-square&labelColor=183b32" alt="SSE">
  <img src="https://img.shields.io/badge/PWA-ready-e18b70?style=flat-square&labelColor=183b32" alt="PWA">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-f4f1e9?style=flat-square&labelColor=183b32" alt="MIT License"></a>
</p>

![Usage Ledger dashboard](docs/dashboard-preview.svg)

</div>

## 这一次，数据留在你的电脑上

之前的云端 Worker 方案容易受到请求额度、网络状态和轮询重复上传的影响。
现在项目改成 Relay-first：

```text
Paseo / OpenCode
        │  /event SSE
        ▼
本机 Relay
        │ 立即写入
        ▼
SQLite（本机）
        │ 每 15 秒刷新看板
        ▼
浏览器 / 手机 / PWA
```

没有云端限流，没有逐条公网写入，也不需要把使用记录交给第三方数据库。
如果需要手机远程查看，使用 Tailscale；如果只是临时访问，可以使用 Cloudflare Quick Tunnel。

## 能看什么

- 输入、输出、推理、缓存读取、缓存写入五类 Token。
- 今天、昨天、近 7 天、近 30 天和自定义日期区间。
- 按模型和供应商筛选。
- 小范围小时趋势，大范围每日趋势。
- 点击 mini 柱查看对应时段的 Token 拆分。
- 每条 assistant 响应的北京时间、模型、会话和 Token 明细。
- 15 秒自动刷新，并显示最近更新时间。
- SSE 断线自动重连，重连后回填最近会话。
- PWA 安装、网络优先刷新和手机端适配。
- SQLite 本地主键去重，重复事件不会重复计量。

![Architecture](docs/architecture.svg)

## 三分钟启动

### 环境要求

- Windows / macOS / Linux
- Node.js 24 或更高版本
- Paseo 已经在本机运行

Node 24 是必要条件，因为 Relay 使用 Node 内置的 `node:sqlite`，不需要额外安装 SQLite 原生依赖。

### 启动 Relay

```bash
npm run relay
```

Windows 用户也可以双击：

```text
start-relay.cmd
```

本机访问：

```text
http://127.0.0.1:8787
```

### 配置 Paseo 端口

默认监听：`2540,10084`。

如果 Paseo 的 OpenCode 服务使用其他端口：

```powershell
$env:PASEO_PORTS = "2540,10084,新端口"
npm run relay
```

Relay 会同时连接这些端口的：

```text
/session
/session/:id/message
/event
```

### 健康检查

```text
http://127.0.0.1:8787/api/health
```

你会看到当前 SQLite 记录数和 Relay 当前时间。

## 手机远程查看

### 推荐：Tailscale

让电脑和手机加入同一个 Tailscale 网络，然后打开：

```text
http://电脑的 Tailscale IP:8787
```

例如：

```text
http://100.x.x.x:8787
```

### 临时：Cloudflare Quick Tunnel

这只负责转发浏览器请求，不参与 Token 采集：

```bash
npx --yes cloudflared tunnel --url http://127.0.0.1:8787
```

它会输出一个临时 `trycloudflare.com` 地址。电脑关机或 Tunnel 进程退出后，地址会失效或变化。

## PWA 安装

Relay 自带：

- Web App Manifest
- Service Worker
- 独立应用窗口
- 应用图标
- 网络优先的页面刷新
- 手机端主屏幕适配

Chrome / Edge 打开看板后，使用地址栏安装图标。手机浏览器使用“添加到主屏幕”。

## 数据和隐私

默认数据库位置：

```text
%LOCALAPPDATA%\UsageLedger\usage-ledger.sqlite
```

数据库只保存：

- assistant message ID
- session ID
- provider / model
- 完成时间
- Token 数量

不会保存 Prompt、模型回答、文件内容、API Key 或模型上下文正文。

不要把 `*.sqlite`、日志和本机状态文件提交到 Git。

## 目录结构

```text
relay/relay.mjs                 本机 SSE Relay、SQLite、API
relay/dashboard.html            本机看板和 PWA 前端
watcher/                        可选的旧版云端同步 watcher
start-relay.cmd                Windows 一键启动
.env.example                   本机配置示例
docs/OPERATIONS.md              运行、远程访问与故障排查
docs/dashboard-preview.svg     看板预览
docs/architecture.svg          数据流图
```

## 检查与运行

```bash
npm run check
npm run relay
```

项目不需要 `npm install` 才能运行 Relay，因为核心依赖全部来自 Node 24 内置模块。

## 故障排查

### 记录时间没有更新

1. 打开 `/api/health` 查看 Relay 是否存活。
2. 检查 Paseo 当前 OpenCode 端口是否配置在 `PASEO_PORTS`。
3. 确认 Paseo 已完成实际模型请求，而不是只切换模型。
4. 重新打开页面，页面默认每 15 秒刷新一次。

### 端口被占用

```powershell
netstat -ano | findstr :8787
```

换端口启动：

```powershell
$env:USAGE_LEDGER_PORT = "8788"
npm run relay
```

### 如何备份

停止 Relay 后复制：

```text
%LOCALAPPDATA%\UsageLedger\usage-ledger.sqlite
```

## License

[MIT](LICENSE)
