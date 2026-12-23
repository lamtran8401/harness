// Sends each prompt of evals.md to a fresh `claude -p` in the workspace and records the first skill it loads.
// Usage, from a workspace: bun ~/.claude/harness/tools/skill-trigger/run.mjs ~/.claude/harness/tools/skill-trigger/evals.md <out.json> [skill or all] [parallel]
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const [evalsPath, outPath, onlySkill, parallelArg] = process.argv.slice(2)
const WORKSPACE = process.cwd()
const TIMEOUT_MS = 150_000
const PARALLEL = Number(parallelArg ?? 6)
const DENIED = ['Edit', 'Write', 'NotebookEdit', 'Bash', 'Agent', 'Workflow', 'ScheduleWakeup', 'CronCreate', 'RemoteTrigger', 'PushNotification']

const parseCases = (markdown) => {
  const cases = []
  let skill = ''
  for (const line of markdown.split('\n')) {
    const heading = line.match(/^## (\S+)$/)
    if (heading) skill = heading[1]
    const row = line.match(/^\| "(.+?)" \| "(.+?)" \| (.+?) \|$/)
    if (!skill || !row) continue
    cases.push({ skill, prompt: row[1], kind: 'must-load', expect: skill })
    cases.push({ skill, prompt: row[2], kind: 'near-miss', expect: row[3].replace(/`/g, '') })
  }
  return cases
}

const running = new Set()

// resolves to the skill that the session loaded, with `error` set when claude gave no answer
const runPrompt = (prompt) =>
  new Promise((resolve) => {
    const env = { ...process.env }
    delete env.CLAUDECODE
    const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--disallowedTools', ...DENIED]
    const child = spawn('claude', args, { cwd: WORKSPACE, env, stdio: ['ignore', 'pipe', 'pipe'] })
    running.add(child)
    const tools = []
    let buffer = ''
    let stderr = ''
    const finish = (outcome) => {
      clearTimeout(timer)
      running.delete(child)
      child.kill('SIGTERM')
      resolve({ skill: null, tools, ...outcome })
    }
    const timer = setTimeout(() => finish({ note: 'timeout' }), TIMEOUT_MS)
    child.on('error', (error) => finish({ error: error.message }))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        let event
        try {
          event = JSON.parse(line)
        } catch {
          continue
        }
        if (event.type === 'result') return finish(event.is_error ? { error: String(event.result ?? event.subtype) } : { note: 'no skill' })
        if (event.type !== 'assistant') continue
        for (const block of event.message?.content ?? []) {
          if (block.type !== 'tool_use') continue
          tools.push(block.name)
          if (block.name === 'Skill') return finish({ skill: block.input?.skill ?? block.input?.command ?? '?', note: 'skill' })
        }
      }
    })
    child.on('close', (code) => finish({ error: `claude ended with exit ${code} and no result. ${stderr.trim()}` }))
  })

// a session that timed out shows nothing about the skill, so it never passes
const judge = (testCase, { skill, note }) => {
  if (note === 'timeout') return false
  const loaded = skill?.replace(/^\//, '').replace(/^[\w-]+:/, '') ?? 'none'
  return testCase.kind === 'must-load' ? loaded === testCase.skill : loaded !== testCase.skill
}

const stop = (message) => {
  for (const child of running) child.kill('SIGTERM')
  console.error(message)
  process.exit(2)
}

const cases = parseCases(readFileSync(evalsPath, 'utf8')).filter((c) => !onlySkill || onlySkill === 'all' || c.skill === onlySkill)
if (cases.length === 0) stop(`No prompt found in ${evalsPath}${onlySkill ? ` for ${onlySkill}` : ''}.`)
const results = []
let next = 0
const worker = async () => {
  while (next < cases.length) {
    const testCase = cases[next++]
    const outcome = await runPrompt(testCase.prompt)
    if (outcome.error) stop(`Stopped after ${results.length} of ${cases.length} prompts, because claude cannot answer: ${outcome.error}`)
    const row = { ...testCase, loaded: outcome.skill ?? 'none', pass: judge(testCase, outcome), tools: outcome.tools.join(' > '), note: outcome.note }
    results.push(row)
    console.log(`${row.pass ? 'PASS' : 'FAIL'} ${row.skill} ${row.kind} "${row.prompt}" -> ${row.loaded} (${row.note}; ${row.tools})`)
    writeFileSync(outPath, JSON.stringify(results, null, 2))
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker))
console.log(`done: ${results.filter((r) => r.pass).length}/${results.length} pass`)
process.exitCode = results.every((r) => r.pass) ? 0 : 1
