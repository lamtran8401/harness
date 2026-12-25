// Runs one prompt in a fresh `claude -p` session, for the tools that measure the skills and the agents.
import { spawn } from 'node:child_process'

const running = new Set()

// resolves to { text } with the answer, { stopped } with what onTool returned, { timeout: true }, or { error } when
// claude gave no answer
export const runClaude = ({ prompt, args = [], cwd, timeoutMs, onTool = () => undefined }) =>
  new Promise((resolve) => {
    const env = { ...process.env }
    delete env.CLAUDECODE
    const fixed = ['--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}']
    const child = spawn('claude', ['-p', prompt, ...fixed, ...args], { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
    running.add(child)
    let buffer = ''
    let stderr = ''
    const finish = (outcome) => {
      clearTimeout(timer)
      running.delete(child)
      child.kill('SIGTERM')
      // bun 1.2.21 can miss the exit of a child, and then the tool never ends
      child.stdout.destroy()
      child.stderr.destroy()
      child.unref()
      resolve(outcome)
    }
    const timer = setTimeout(() => finish({ timeout: true }), timeoutMs)
    const readEvent = (line) => {
      let event
      try {
        event = JSON.parse(line)
      } catch {
        return
      }
      if (event.type === 'result') return finish(event.is_error ? { error: String(event.result ?? event.subtype) } : { text: String(event.result ?? '') })
      if (event.type !== 'assistant') return
      for (const block of event.message?.content ?? []) {
        const stopped = block.type === 'tool_use' ? onTool(block) : undefined
        if (stopped !== undefined) return finish({ stopped })
      }
    }
    child.on('error', (error) => finish({ error: error.message }))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop()
      lines.forEach(readEvent)
    })
    child.on('close', (code) => finish({ error: `claude ended with exit ${code} and no result. ${stderr.trim()}` }))
  })

export const stop = (message) => {
  for (const child of running) child.kill('SIGTERM')
  console.error(message)
  process.exit(2)
}

// runs the jobs with at most `parallel` at once
export const runAll = async (jobs, parallel, run) => {
  let next = 0
  const worker = async () => {
    while (next < jobs.length) await run(jobs[next++])
  }
  await Promise.all(Array.from({ length: parallel }, worker))
}
