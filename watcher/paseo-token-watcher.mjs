import fs from "node:fs/promises"

const endpoint = process.env.USAGE_LEDGER_URL
const secret = process.env.USAGE_LEDGER_INGEST_SECRET
const ports = (process.env.PASEO_PORTS || "2540,10084").split(",").map(Number).filter(Boolean)
const stateFile = process.env.USAGE_LEDGER_STATE || "./paseo-token-watcher-state.json"
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

if (!endpoint || !secret) throw new Error("Set USAGE_LEDGER_URL and USAGE_LEDGER_INGEST_SECRET")

async function state() {
  try { return JSON.parse(await fs.readFile(stateFile, "utf8")) } catch { return {} }
}
async function save(value) { await fs.writeFile(stateFile, JSON.stringify(value), "utf8") }
async function get(url) { const response = await fetch(url, { signal: AbortSignal.timeout(5000) }); if (!response.ok) throw new Error(`${response.status} ${url}`); return response.json() }
async function send(message) {
  const info = message?.info
  if (!info || info.role !== "assistant" || !info.tokens) return
  if (memory.sent?.[info.id]) return
  const response = await fetch(endpoint, { method: "POST", signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify({ id: info.id, sessionID: info.sessionID, model: `${info.providerID}/${info.modelID}`, time: info.time.completed || info.time.created, tokens: { input: info.tokens.input, output: info.tokens.output, reasoning: info.tokens.reasoning, cacheRead: info.tokens.cache?.read || 0, cacheWrite: info.tokens.cache?.write || 0 } }) })
  if (!response.ok) throw new Error(`ingest ${response.status}`)
  memory.sent ||= {}
  memory.sent[info.id] = Date.now()
}
const memory = await state()
memory.sent ||= {}
while (true) {
  for (const port of ports) try {
    const sessions = await get(`http://127.0.0.1:${port}/session`)
    for (const session of [...sessions].sort((a, b) => (b.time?.updated || 0) - (a.time?.updated || 0)).slice(0, 8)) {
      const messages = await get(`http://127.0.0.1:${port}/session/${session.id}/message`)
      for (const message of messages) await send(message)
      memory[`${port}:${session.id}`] = Date.now()
    }
    await save(memory)
  } catch {}
  await sleep(Number(process.env.USAGE_LEDGER_POLL_MS || 15000))
}
