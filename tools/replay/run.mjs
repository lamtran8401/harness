// Replays past corrections: gives the code before a correction to the verifier or to draft-frame, and counts how many
// of the corrections it finds by itself. The key stays out of the folder and the prompt of the session.
// Usage: bun tools/replay/run.mjs <folder of cases> <verifier or draft-frame> [runs of each case]
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runAll, runClaude, stop } from '../claude-session.mjs'

const [casesDir, step, runsArg] = process.argv.slice(2)
const RUNS = Number(runsArg ?? 3)
const PARALLEL = 3
const TIMEOUT_MS = 900_000
const PLUGIN = join(import.meta.dirname, '../../plugins/harness')
const STEPS = {
  verifier: {
    file: 'agents/verifier.md',
    args: ['--tools', 'Read,Grep,Glob'],
    ask: 'This folder holds the finished change. It has no spec.md, no commit of a frame and no way to run a check. Review the code as it stands, and write your report.',
  },
  'draft-frame': {
    file: 'skills/draft-frame/SKILL.md',
    args: ['--tools', 'Read,Grep,Glob,Edit,Write', '--permission-mode', 'acceptEdits'],
    ask: 'This folder holds the code before the change. The request is the whole spec. Draft the frame, and stop at the step that says so.',
  },
}

const readInstructions = (file) => readFileSync(join(PLUGIN, file), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '')

const readCase = (name) => {
  const read = (file) => readFileSync(join(casesDir, name, file), 'utf8')
  const corrections = [...read('key.md').matchAll(/^- (.+)$/gm)].map((match) => match[1])
  if (corrections.length === 0) stop(`No line that starts with "- " in the key.md of ${name}.`)
  return { name, request: read('request.md').trim(), corrections }
}

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=replay', '-c', 'user.email=replay@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' })

const askClaude = async (session) => {
  const { text, timeout, error } = await runClaude({ timeoutMs: TIMEOUT_MS, ...session })
  if (error || timeout) stop(`Stopped, because claude cannot answer: ${error ?? 'no answer in 15 minutes'}`)
  return text
}

// the answer of the step, with each line that it wrote in the files
const runStep = async ({ name, request }) => {
  const { file, args, ask } = STEPS[step]
  const cwd = mkdtempSync(join(tmpdir(), 'replay-'))
  cpSync(join(casesDir, name, 'code'), cwd, { recursive: true })
  git(cwd, 'init', '-q')
  git(cwd, 'add', '-A')
  git(cwd, 'commit', '-qm', 'before')
  const text = await askClaude({ prompt: `The request was: ${request}\n\n${ask}`, args: ['--append-system-prompt', readInstructions(file), ...args], cwd })
  git(cwd, 'add', '-A')
  const written = git(cwd, 'diff', '--cached')
  rmSync(cwd, { recursive: true })
  return `${text}\n${written}`
}

const toJudgePrompt = (output, corrections) => `You mark a code review. Below are the corrections that the owner of the code made, and the output of a reviewer who did not know them.

A correction is caught only when the output names the same problem in the same code, so that whoever follows the output makes the correction. The same area with another problem is not caught. For a frame, a correction is caught when the frame already has the shape that the owner asked for.

Answer with JSON only: {"caught": [{"number": 1, "quote": "<exact words of the output that show it>"}], "extra": ["<each other finding of the output, in a few words>"]}

CORRECTIONS
${corrections.map((correction, index) => `${index + 1}. ${correction}`).join('\n')}

OUTPUT
${output}`

const squash = (text) => text.replace(/\s+/g, ' ')

const readMarks = (answer) => {
  try {
    return JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1))
  } catch {
    return stop(`Stopped, because the marks are not JSON: ${answer.slice(0, 200)}`)
  }
}

// a mark counts only when its quote is in the output, so that the judge cannot invent a catch
const mark = async (output, corrections) => {
  const { caught, extra } = readMarks(await askClaude({ prompt: toJudgePrompt(output, corrections), args: ['--tools', ''], cwd: tmpdir() }))
  const proven = caught.filter(({ quote }) => quote && squash(output).includes(squash(quote)))
  return { caught: new Set(proven.map(({ number }) => number)), extra }
}

if (!casesDir || !STEPS[step]) stop('Usage: bun tools/replay/run.mjs <folder of cases> <verifier or draft-frame> [runs of each case]')
if (!(RUNS >= 1)) stop(`The number of runs must be 1 or more, not ${runsArg}.`)
const cases = readdirSync(casesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => readCase(name))
if (cases.length === 0) stop(`No case found in ${casesDir}.`)
const jobs = cases.flatMap((testCase) => Array.from({ length: RUNS }, (_, index) => ({ testCase, run: index + 1 })))
const hits = new Map(cases.map(({ name, corrections }) => [name, corrections.map(() => 0)]))
await runAll(jobs, PARALLEL, async ({ testCase: { name, request, corrections }, run }) => {
  const { caught, extra } = await mark(await runStep({ name, request }), corrections)
  const list = (isListed) => corrections.map((_, index) => index + 1).filter(isListed).join(', ') || 'none'
  caught.forEach((number) => (hits.get(name)[number - 1] += 1))
  console.log(`${name}, run ${run}: caught ${list((number) => caught.has(number))}; missed ${list((number) => !caught.has(number))}; ${extra.length} extra`)
  extra.forEach((point) => console.log(`  extra: ${point}`))
})
for (const { name, corrections } of cases) {
  const counts = hits.get(name)
  console.log(`\n${name}: ${counts.reduce((sum, count) => sum + count, 0)} of ${corrections.length * RUNS} caught`)
  corrections.forEach((correction, index) => console.log(`  ${counts[index]} of ${RUNS}: ${index + 1}. ${correction}`))
}
