import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { addedRules, describeAdded, mergeSettings, revertSettings } from './merge-settings.mjs'

const recommended = {
  attribution: { commit: '', pr: '' },
  env: { DEPTH: '1' },
  permissions: { allow: ['Bash(git status *)'], deny: ['Read(**/.env)'] },
}

test('keeps each value and each rule that the owner set, and adds only the missing ones', () => {
  const current = {
    model: 'opus',
    env: { DEPTH: '3' },
    permissions: { allow: ['Bash(ls *)', 'Bash(git status *)'], ask: ['Bash(docker *)'] },
  }
  assert.deepEqual(mergeSettings(current, recommended), {
    model: 'opus',
    attribution: { commit: '', pr: '' },
    env: { DEPTH: '3' },
    permissions: { allow: ['Bash(ls *)', 'Bash(git status *)'], ask: ['Bash(docker *)'], deny: ['Read(**/.env)'] },
  })
})

test('never adds a rule that the owner already has in another list', () => {
  const current = { permissions: { ask: ['Read(**/.env)'] } }
  assert.deepEqual(mergeSettings(current, recommended).permissions, { ask: ['Read(**/.env)'], allow: ['Bash(git status *)'], deny: [] })
})

test('lists each permission rule that the merge adds, so the owner sees what can now ask or deny', () => {
  const current = { permissions: { allow: ['Bash(git push origin *)'] } }
  const added = { permissions: { allow: ['Bash(git status *)'], ask: ['Bash(git push *)'] } }
  assert.deepEqual(addedRules(current, mergeSettings(current, added)), ['allow: Bash(git status *)', 'ask: Bash(git push *)'])
})

test('removes only what the merge added, and keeps a rule or a value that the owner has', () => {
  const current = { model: 'opus', permissions: { allow: ['Bash(ls *)'], ask: ['Bash(docker *)'] }, env: { DEPTH: '3' } }
  const merged = mergeSettings(current, recommended)
  const added = describeAdded(current, merged)
  assert.deepEqual(added, { keys: ['attribution'], env: [], permissions: { allow: ['Bash(git status *)'], ask: [], deny: ['Read(**/.env)'] } })
  assert.deepEqual(revertSettings(merged, added, recommended), current)
})

test('keeps a setting that the owner changed after the merge', () => {
  const merged = mergeSettings({}, recommended)
  const added = describeAdded({}, merged)
  const changed = { ...merged, attribution: { commit: 'x', pr: '' } }
  assert.deepEqual(revertSettings(changed, added, recommended).attribution, { commit: 'x', pr: '' })
})

test('runs through a symlink, merges once, and reverts to the first state', () => {
  const home = mkdtempSync(join(tmpdir(), 'merge-settings-'))
  mkdirSync(join(home, '.claude'))
  const before = `${JSON.stringify({ model: 'opus', permissions: { allow: ['Bash(ls *)'] } }, null, 2)}\n`
  writeFileSync(join(home, '.claude', 'settings.json'), before)
  const link = join(home, 'link.mjs')
  symlinkSync(new URL('./merge-settings.mjs', import.meta.url).pathname, link)
  const run = (...args) => execFileSync(process.execPath, [link, ...args], { env: { ...process.env, HOME: home }, encoding: 'utf8' })
  assert.match(run(), /merged the recommended settings/)
  assert.match(run(), /already merged/)
  assert.match(run('--revert'), /reverted/)
  assert.equal(readFileSync(join(home, '.claude', 'settings.json'), 'utf8'), before)
})

const script = new URL('./merge-settings.mjs', import.meta.url).pathname

test('merges only the given template into a given file, and leaves the user file alone', () => {
  const home = mkdtempSync(join(tmpdir(), 'merge-settings-'))
  const extra = join(home, 'extra.json')
  writeFileSync(extra, JSON.stringify({ permissions: { allow: ['Bash(cargo test*)'] } }))
  const file = join(home, 'workspace', 'settings.json')
  execFileSync(process.execPath, [script, '--file', file, '--with', extra], { env: { ...process.env, HOME: home }, encoding: 'utf8' })
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), { permissions: { allow: ['Bash(cargo test*)'] } })
  assert.equal(existsSync(join(home, '.claude')), false)
})

test('removes what an old merge added to the user file, from the backup that it saved', () => {
  const home = mkdtempSync(join(tmpdir(), 'merge-settings-'))
  mkdirSync(join(home, '.claude'))
  const original = { model: 'opus', permissions: { allow: ['Bash(ls *)'] } }
  writeFileSync(join(home, '.claude', 'settings.json'), JSON.stringify(original))
  const env = { ...process.env, HOME: home }
  const template = join(home, 'template.json')
  writeFileSync(template, JSON.stringify({ permissions: { allow: ['Bash(cargo test*)'], deny: ['Read(**/.env)'] } }))
  execFileSync(process.execPath, [script, '--with', template], { env, encoding: 'utf8' })
  const backupFile = join(home, 'before.json')
  writeFileSync(backupFile, JSON.stringify(original))
  rmSync(join(home, '.claude', 'harness-state'), { recursive: true })
  execFileSync(process.execPath, [script, '--revert-since', backupFile, '--with', template], { env, encoding: 'utf8' })
  assert.deepEqual(JSON.parse(readFileSync(join(home, '.claude', 'settings.json'), 'utf8')), original)
})
