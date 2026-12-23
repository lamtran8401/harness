import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const script = join(import.meta.dirname, '..', 'install.sh')
const hasClaude = spawnSync('claude', ['--version']).status === 0
const finder = join(import.meta.dirname, '..', 'plugins', 'harness', 'hooks', 'find-runtime.sh')
const bun = spawnSync('sh', ['-c', `. '${finder}' && find_bun`], { encoding: 'utf8' }).stdout.trim()

// one owner journey: install, check, install again, then clean everything, all in a throwaway HOME
test('install, status, a second install and clean --full leave the home as it was', { skip: (!hasClaude && 'claude is not installed') || (!bun && 'bun is not installed') }, () => {
  const home = mkdtempSync(join(tmpdir(), 'install-'))
  mkdirSync(join(home, '.claude', 'rules'), { recursive: true })
  const settingsFile = join(home, '.claude', 'settings.json')
  writeFileSync(settingsFile, JSON.stringify({ model: 'opus', permissions: { allow: ['Bash(ls *)'] } }))
  writeFileSync(join(home, '.claude', 'rules', 'writing.md'), 'my old rule')
  writeFileSync(join(home, '.claude', 'CLAUDE.md'), 'my own instructions')
  mkdirSync(join(home, '.local', 'bin'), { recursive: true })
  const oldCommand = join(home, '.local', 'bin', 'ste-check')
  symlinkSync('/gone/harness/tools/ste-check/ste-check.sh', oldCommand)
  // the status check runs the guard with a bare PATH, where only ~/.bun can hold bun
  mkdirSync(join(home, '.bun', 'bin'), { recursive: true })
  if (bun) symlinkSync(bun, join(home, '.bun', 'bin', 'bun'))
  const env = { ...process.env, HOME: home, PATH: `${dirname(process.execPath)}:${process.env.PATH}` }
  const install = (...args) => spawnSync('sh', [script, ...args, '--yes'], { env, encoding: 'utf8' })
  const settings = () => JSON.parse(readFileSync(settingsFile, 'utf8'))

  assert.equal(install('install').status, 0)
  assert.ok(lstatSync(join(home, '.claude', 'harness')).isSymbolicLink())
  assert.match(settings().statusLine.command, /statusline\.sh/)
  assert.equal(settings().model, 'opus')
  assert.equal(existsSync(join(home, '.claude', 'rules', 'writing.md')), false, 'the old rule moves to a backup')

  assert.throws(() => lstatSync(oldCommand), 'the command of an older version is gone')

  const status = install('status')
  assert.equal(status.status, 0, status.stdout)

  const again = install('install')
  assert.match(again.stdout, /already merged/)
  assert.ok(existsSync(join(home, '.claude', 'rules', 'harness', 'workflow.md')), 'the rules link works')

  assert.equal(install('clean', '--full').status, 0)
  assert.equal(existsSync(join(home, '.claude', 'harness')), false)
  assert.equal(readFileSync(join(home, '.claude', 'CLAUDE.md'), 'utf8'), 'my own instructions')
  assert.equal(settings().statusLine, undefined)
  assert.equal(settings().env, undefined)
  assert.deepEqual(settings().permissions, { allow: ['Bash(ls *)'] }, 'the install never touched the rules of the owner')
  assert.equal(readFileSync(join(home, '.claude', 'rules', 'writing.md'), 'utf8'), 'my old rule')
})
