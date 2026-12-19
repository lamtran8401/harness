// Sends each prompt of evals.md to a fresh `claude -p` in the workspace and records the first skill it loads.
// Usage, from a workspace: node ~/.claude/harness/tools/skill-trigger/run.mjs ~/.claude/harness/tools/skill-trigger/evals.md <out.json> [skill or all] [parallel]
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

const firstSkill = (prompt) =>
  new Promise((resolve) => {
    const env = { ...process.env }
    delete env.CLAUDECODE
    const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}', '--disallowedTools', ...DENIED]
    const child = spawn('claude', args, { cwd: WORKSPACE, env, stdio: ['ignore', 'pipe', 'ignore'] })
    const tools = []
    let buffer = ''
    let done = false
    const finish = (skill, note) => {
      if (done) return
      done = true
      child.kill('SIGTERM')
      resolve({ skill, tools, note })
    }
    const timer = setTimeout(() => finish(null, 'timeout'), TIMEOUT_MS)
    child.stdout.on('data', (chunk) => {
      buffer += chunk
      let index
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index)
        buffer = buffer.slice(index + 1)
        let event
        try {
          event = JSON.parse(line)
        } catch {
          continue
        }
        if (event.type === 'result') return clearTimeout(timer), finish(null, 'no skill')
        if (event.type !== 'assistant') continue
        for (const block of event.message?.content ?? []) {
          if (block.type !== 'tool_use') continue
          tools.push(block.name)
          if (block.name === 'Skill') return clearTimeout(timer), finish(block.input?.skill ?? block.input?.command ?? '?', 'skill')
        }
      }
    })
    child.on('close', () => (clearTimeout(timer), finish(null, 'closed')))
  })

const judge = (testCase, skill) => {
  const loaded = skill?.replace(/^\//, '').replace(/^[\w-]+:/, '') ?? 'none'
  if (testCase.kind === 'must-load') return loaded === testCase.skill
  return loaded !== testCase.skill
}

const cases = parseCases(readFileSync(evalsPath, 'utf8')).filter((c) => !onlySkill || onlySkill === 'all' || c.skill === onlySkill)
const results = []
let next = 0
const worker = async () => {
  while (next < cases.length) {
    const testCase = cases[next++]
    const { skill, tools, note } = await firstSkill(testCase.prompt)
    const row = { ...testCase, loaded: skill ?? 'none', pass: judge(testCase, skill), tools: tools.join(' > '), note }
    results.push(row)
    console.log(`${row.pass ? 'PASS' : 'FAIL'} ${row.skill} ${row.kind} "${row.prompt}" -> ${row.loaded} (${note}; ${row.tools})`)
    writeFileSync(outPath, JSON.stringify(results, null, 2))
  }
}
await Promise.all(Array.from({ length: PARALLEL }, worker))
console.log(`done: ${results.filter((r) => r.pass).length}/${results.length} pass`)
