import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

// replays one case with a stand-in for `claude`, a shell script that gets the prompt as $2; the judge gets the key
const replay = (claude) => {
  const dir = mkdtempSync(join(tmpdir(), 'replay-test-'))
  mkdirSync(join(dir, 'cases', 'returns', 'code'), { recursive: true })
  writeFileSync(join(dir, 'cases', 'returns', 'code', 'flow.ts'), 'export {}')
  writeFileSync(join(dir, 'cases', 'returns', 'request.md'), 'add returns')
  writeFileSync(join(dir, 'cases', 'returns', 'key.md'), '- name: `data` is vague\n- flow: no main flow\n- shape: too many files\n')
  writeFileSync(join(dir, 'claude'), `#!/bin/sh\n${claude}\n`)
  chmodSync(join(dir, 'claude'), 0o755)
  return spawnSync(process.execPath, [join(import.meta.dirname, 'run.mjs'), join(dir, 'cases'), 'verifier', '2'], { encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } })
}

const toResult = (text) => `cat <<'EOF'\n${JSON.stringify({ type: 'result', is_error: false, result: text })}\nEOF`

test('counts a correction only when its quote is in the report, and keeps the key from the reviewer', () => {
  const marks = { caught: [{ number: 1, quote: 'rename data' }, { number: 2, quote: 'words that nobody wrote' }], extra: ['a slow loop'] }
  const run = replay(`case $2 in
*CORRECTIONS*) ${toResult(JSON.stringify(marks))}
;;
*) if echo "$@" | grep -q 'is vague' || grep -rq 'is vague' .; then echo 'the reviewer sees the key' >&2; exit 1; fi
${toResult('Please rename\ndata. The loop is slow.')}
;;
esac`)
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.match(run.stdout, /returns, run 1: caught 1; missed 2, 3; 1 extra/)
  assert.match(run.stdout, /returns: 2 of 6 caught/)
})

test('stops with the reason, and counts nothing, when claude cannot answer', () => {
  const run = replay('echo "Not logged in" >&2; exit 1')
  assert.equal(run.status, 2)
  assert.match(run.stderr, /cannot answer: .*Not logged in/)
  assert.doesNotMatch(run.stdout, /caught/)
})
