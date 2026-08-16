# 运维说明

## 启动

```powershell
npm run relay
```

Windows 用户也可以双击 `start-relay.cmd`。

## 健康检查

```text
http://127.0.0.1:8787/api/health
```

返回中的 `records` 是本机 SQLite 已保存的响应数量，`now` 是 Relay 当前时间戳。

## 日志

Relay 使用 Node 标准输出。需要保存日志时：

```powershell
node relay\relay.mjs *> relay.log
```

日志中出现 `Usage Ledger relay listening` 代表 HTTP 服务已经启动。

## 数据位置

默认数据库：

```text
%LOCALAPPDATA%\UsageLedger\usage-ledger.sqlite
```

不要把这个数据库提交到 Git。它包含本机使用记录，虽然不含 Prompt，但仍属于个人数据。

## 远程访问

推荐 Tailscale：

```text
http://你的电脑Tailscale地址:8787
```

临时 Quick Tunnel：

```powershell
npx --yes cloudflared tunnel --url http://127.0.0.1:8787
```

Quick Tunnel 地址会变化，且没有稳定性保证。生产使用请使用 Tailscale 或正式命名 Tunnel。

## 常见问题

### 页面没有新记录

1. 检查 Relay 是否仍在运行。
2. 检查 Paseo 的 OpenCode 端口是否包含在 `PASEO_PORTS`。
3. 查看 `/api/health` 是否返回 `200`。
4. 确认 Paseo 已经产生 assistant 响应，而不是只切换了模型。

### 记录延迟

Relay 监听 OpenCode SSE 事件，新记录写入 SQLite 后页面每 15 秒刷新一次。页面显示的是北京时间。

### Relay 启动后退出

使用 Node.js 24+，因为项目使用内置 `node:sqlite`。检查：

```powershell
node --version
```
