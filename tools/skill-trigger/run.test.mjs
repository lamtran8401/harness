import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const EVALS = '## draft-frame\n\n| "add returns" | "fix the typo" | none |\n'

// runs the evaluation with a stand-in for `claude`, a shell script that gets the prompt as $2
const evaluate = (claude) => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-trigger-'))
  writeFileSync(join(dir, 'claude'), `#!/bin/sh\n${claude}\n`)
  chmodSync(join(dir, 'claude'), 0o755)
  writeFileSync(join(dir, 'evals.md'), EVALS)
  return spawnSync(process.execPath, [join(import.meta.dirname, 'run.mjs'), join(dir, 'evals.md'), join(dir, 'out.json')], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } })
}

test('passes when the right prompt loads the skill and the near miss does not', () => {
  const skill = '{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Skill","input":{"skill":"harness:draft-frame"}}]}}'
  const run = evaluate(`case $2 in "add returns") echo '${skill}' ;; *) echo '{"type":"result","is_error":false}' ;; esac`)
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.match(run.stdout, /done: 2\/2 pass/)
})

test('stops with the reason, and passes nothing, when claude cannot answer', () => {
  const failures = [`echo '{"type":"result","is_error":true,"result":"Not logged in"}'; exit 1`, 'echo "Not logged in" >&2; exit 1']
  for (const claude of failures) {
    const run = evaluate(claude)
    assert.equal(run.status, 2)
    assert.match(run.stderr, /cannot answer: .*Not logged in/)
    assert.doesNotMatch(run.stdout, /PASS/)
  }
})
