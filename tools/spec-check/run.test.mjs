import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const SPEC = `# Return an order

## Acceptance criteria

1. A customer returns an order within 30 days. (US AC1)
   Test: \`takes the items back\`
2. A return after 30 days is refused, and \`state\` stays. (US AC2)
   Tests: \`refuses a late return\`, \`keeps the state\`
   Test: \`tells the customer why\`
3. The label fits the box of the warehouse. (PO)
   Proof: the owner prints one label.

Nobody confirmed these:

4. Two returns at once refund once. (proposed)

## Decisions

1. Not a criterion.
`

const check = (spec, ...reports) => {
  const dir = mkdtempSync(join(tmpdir(), 'spec-check-'))
  writeFileSync(join(dir, 'spec.md'), spec)
  const paths = reports.map((tests, index) => {
    const path = join(dir, `${index}.json`)
    writeFileSync(path, JSON.stringify({ testResults: [{ assertionResults: Object.entries(tests).map(([title, status]) => ({ title, status })) }] }))
    return path
  })
  const { stdout, status } = spawnSync(process.execPath, [join(import.meta.dirname, 'run.mjs'), join(dir, 'spec.md'), ...paths], { encoding: 'utf8' })
  return { status, lines: stdout.trim().split('\n').map((line) => line.trim()) }
}

test('names each criterion with no test, and each named test that does not pass in every report', () => {
  const web = { 'takes the items back': 'passed', 'keeps the state': 'passed', 'refuses a late return': 'passed' }
  const { status, lines } = check(SPEC, web, { 'refuses a late return': 'failed' })
  assert.equal(status, 1)
  assert.match(lines[0], /^proved +1\./)
  assert.match(lines[1], /^NOT GREEN +2\./)
  assert.deepEqual(lines.slice(2, 4), ['refuses a late return', 'tells the customer why'])
  assert.match(lines[4], /^by hand +3\./)
  assert.match(lines[6], /^NO TEST +4\./)
})

test('succeeds only when nothing is open, and a spec with no criterion never passes', () => {
  const green = { 'takes the items back': 'passed', 'refuses a late return': 'passed', 'keeps the state': 'passed', 'tells the customer why': 'passed' }
  assert.equal(check(SPEC.replace(/^4\..*$/m, ''), green).status, 0)
  assert.equal(check('# Return an order\n', green).status, 2)
})
