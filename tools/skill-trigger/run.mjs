// Sends each prompt of evals.md to a fresh `claude -p` in the workspace and records the first skill it loads.
// Usage, from a workspace: bun ~/.claude/harness/tools/skill-trigger/run.mjs ~/.claude/harness/tools/skill-trigger/evals.md <out.json> [skill or all] [parallel]
import { readFileSync, writeFileSync } from 'node:fs'
import { runAll, runClaude, stop } from '../claude-session.mjs'

const [evalsPath, outPath, onlySkill, parallelArg] = process.argv.slice(2)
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

// the skill that the session loaded first, or null
const runPrompt = async (prompt) => {
  const tools = []
  const onTool = ({ name, input }) => {
    tools.push(name)
    return name === 'Skill' ? (input?.skill ?? input?.command ?? '?') : undefined
  }
  const { stopped, timeout, error } = await runClaude({ prompt, args: ['--disallowedTools', ...DENIED], cwd: process.cwd(), timeoutMs: TIMEOUT_MS, onTool })
  return { skill: stopped ?? null, tools, error, note: timeout ? 'timeout' : stopped ? 'skill' : 'no skill' }
}

// a session that timed out shows nothing about the skill, so it never passes
const judge = (testCase, { skill, note }) => {
  if (note === 'timeout') return false
  const loaded = skill?.replace(/^\//, '').replace(/^[\w-]+:/, '') ?? 'none'
  return testCase.kind === 'must-load' ? loaded === testCase.skill : loaded !== testCase.skill
}

const cases = parseCases(readFileSync(evalsPath, 'utf8')).filter((c) => !onlySkill || onlySkill === 'all' || c.skill === onlySkill)
if (cases.length === 0) stop(`No prompt found in ${evalsPath}${onlySkill ? ` for ${onlySkill}` : ''}.`)
if (!(PARALLEL >= 1)) stop(`The number of parallel sessions must be 1 or more, not ${parallelArg}.`)
const results = []
await runAll(cases, PARALLEL, async (testCase) => {
  const outcome = await runPrompt(testCase.prompt)
  if (outcome.error) stop(`Stopped after ${results.length} of ${cases.length} prompts, because claude cannot answer: ${outcome.error}`)
  const row = { ...testCase, loaded: outcome.skill ?? 'none', pass: judge(testCase, outcome), tools: outcome.tools.join(' > '), note: outcome.note }
  results.push(row)
  console.log(`${row.pass ? 'PASS' : 'FAIL'} ${row.skill} ${row.kind} "${row.prompt}" -> ${row.loaded} (${row.note}; ${row.tools})`)
  writeFileSync(outPath, JSON.stringify(results, null, 2))
})
console.log(`done: ${results.filter((r) => r.pass).length}/${results.length} pass`)
process.exitCode = results.every((r) => r.pass) ? 0 : 1
