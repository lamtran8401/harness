import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

const script = join(import.meta.dirname, 'scaffold.sh')
const scaffold = (folder, ...args) => spawnSync('sh', [script, folder, ...args], { encoding: 'utf8' })
const newWorkspace = () => mkdtempSync(join(tmpdir(), 'scaffold-'))

test('creates the folders and the files of a workspace, and no CLAUDE.md', () => {
  const folder = newWorkspace()
  assert.equal(scaffold(folder).status, 0)
  for (const path of ['tasks/backlog', 'tasks/in-progress', 'tasks/done', 'docs/references', 'docs/adr', 'projects']) {
    assert.ok(existsSync(join(folder, path, '.gitkeep')), path)
  }
  assert.equal(existsSync(join(folder, 'CLAUDE.md')), false)
  assert.match(readFileSync(join(folder, '.claude', 'guard.yml'), 'utf8'), /^# - config\/prod\/$/m)
  assert.match(readFileSync(join(folder, '.gitignore'), 'utf8'), /^\/projects\/\*$/m)
})

test('creates a workspace settings file that holds every permission rule, and nothing else', () => {
  const folder = newWorkspace()
  scaffold(folder)
  const settings = JSON.parse(readFileSync(join(folder, '.claude', 'settings.json'), 'utf8'))
  assert.deepEqual(Object.keys(settings), ['permissions'], 'the status line and the env stay in the user file')
  assert.ok(settings.permissions.allow.includes('Bash(cargo test*)'), 'stack rule')
  assert.ok(settings.permissions.ask.includes('Bash(git push *)'), 'general rule')
  assert.ok(settings.permissions.deny.includes('Read(**/.env)'), 'secret rule')
})

test('keeps each file that the owner edited, and a second run adds nothing', () => {
  const folder = newWorkspace()
  writeFileSync(join(folder, '.gitignore'), 'node_modules/\n')
  scaffold(folder)
  assert.match(readFileSync(join(folder, '.gitignore'), 'utf8'), /^node_modules\/\n/)
  for (const file of ['guard.yml', 'settings.json']) writeFileSync(join(folder, '.claude', file), 'mine')
  assert.match(scaffold(folder).stdout, /Done: 0 added/)
  for (const file of ['guard.yml', 'settings.json']) assert.equal(readFileSync(join(folder, '.claude', file), 'utf8'), 'mine')
})

test('a dry run changes nothing', () => {
  const folder = newWorkspace()
  assert.equal(scaffold(folder, '--dry-run').status, 0)
  assert.equal(existsSync(join(folder, 'tasks')), false)
})
