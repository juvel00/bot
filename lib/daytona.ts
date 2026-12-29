import { Daytona } from "@daytona/sdk"

export async function getBotSandbox(botId: string, sandboxId: string) {
  const sandbox = await new Daytona().v0.get(sandboxId)
  if (sandbox.labels?.botId !== botId) throw new Error("Sandbox mismatch")
  return sandbox
}

type BotSandbox = Awaited<ReturnType<typeof getBotSandbox>>

async function wakeSandbox(sandbox: BotSandbox) {
  try {
    await sandbox.start()
  } catch (error) {
    // The chat worker and the preview can wake the same sandbox together.
    await sandbox.refreshData()
    if (sandbox.state === "starting") await sandbox.waitUntilStarted()
    else if (sandbox.state !== "started") throw error
  }
}

export async function startBotSandbox(botId: string, sandboxId: string) {
  const sandbox = await getBotSandbox(botId, sandboxId)
  if (sandbox.state === "stopping") await sandbox.waitUntilStopped()
  if (sandbox.state === "starting") await sandbox.waitUntilStarted()
  else if (sandbox.state === "started") await sandbox.refreshActivity()
  else await wakeSandbox(sandbox)
  return sandbox
}

export async function ensureDesktop(sandbox: BotSandbox) {
  const computer = sandbox.computerUse
  if ((await computer.getStatus()).status === "active") return
  try {
    await computer.start()
  } catch (error) {
    if ((await computer.getStatus()).status !== "active") throw error
  }
}
