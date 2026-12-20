import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkToolCall, parseSecretPaths } from './guard.mjs'

const home = '/home/owner'
const cwd = '/work/space'
const secretPaths = ['/work/space/docs/secrets/', '/work/space/cloud-key.json', '/home/owner/.config/tool/', 'service-account.json']

const check = (toolName, toolInput, lastUserText = '') => checkToolCall({ toolName, toolInput, lastUserText, secretPaths, home, cwd, currentBranch: 'feature/x' })
const bash = (command) => check('Bash', { command })

test('blocks reading an env file and allows its example', () => {
  assert.match(check('Read', { file_path: '/work/space/app/.env.local' }), /secret/)
  assert.equal(check('Read', { file_path: '/work/space/app/.env.example' }), null)
})

test('blocks a path that the workspace lists as a secret, and a file inside a listed folder', () => {
  assert.match(check('Read', { file_path: '/work/space/cloud-key.json' }), /secret/)
  assert.match(check('Edit', { file_path: '/work/space/docs/secrets/db.md' }), /secret/)
  assert.equal(check('Read', { file_path: '/work/space/docs/adr/0001.md' }), null)
})

test('blocks a shell command that reads a key or a listed secret', () => {
  assert.match(bash('cat ~/.ssh/id_ed25519'), /secret/)
  assert.match(bash('head -3 docs/secrets/db.md'), /secret/)
  assert.equal(bash('cat docs/adr/0001.md'), null)
})

test('blocks each file that a glob or a regex line of the secret list matches, and no other', () => {
  const list = parseSecretPaths(['# comment', '**/*.pem', 'config/*.secret', 'tokens-?.json', 're:vault-\\d+\\.txt$'].join('\n'), cwd, home)
  const read = (file_path) => checkToolCall({ toolName: 'Read', toolInput: { file_path }, lastUserText: '', secretPaths: list, home, cwd, currentBranch: 'x' })
  for (const secret of ['/work/space/a/b/key.pem', '/work/space/config/db.secret', '/work/space/deep/tokens-1.json', '/work/space/x/vault-42.txt']) {
    assert.match(read(secret), /secret/, secret)
  }
  for (const other of ['/work/space/a/key.pub', '/work/space/other/db.secret', '/work/space/tokens-12.json', '/work/space/vault-x.txt']) {
    assert.equal(read(other), null, other)
  }
  assert.match(checkToolCall({ toolName: 'Bash', toolInput: { command: 'cat certs/server.pem' }, secretPaths: list, home, cwd, currentBranch: 'x' }), /secret/)
})

test('a line of the secret list that is not a valid regex stops the guard and names the line', () => {
  assert.throws(() => parseSecretPaths('docs/\nre:(open', cwd, home), /line 2: invalid regex/)
})

test('blocks a recursive search of a folder that holds a secret, and allows one of another folder', () => {
  assert.match(bash('grep -rn token docs'), /holds a secret/)
  assert.match(check('Grep', { pattern: 'token', path: '/work/space' }), /holds a secret/)
  assert.equal(bash('grep -rn token src'), null)
  assert.equal(check('Grep', { pattern: 'token', path: '/work/space/src' }), null)
})

test('blocks a force push, a push to a main branch, a hard reset, a clean and a forced branch delete', () => {
  assert.match(bash('git push --force origin feature/x'), /force push/)
  assert.match(bash('git push --force-with-lease'), /force push/)
  assert.match(bash('git push -f'), /force push/)
  assert.match(bash('git push origin develop'), /main branch/)
  assert.match(bash('git reset --hard origin/develop'), /hard reset/)
  assert.match(bash('git clean -fd'), /clean/)
  assert.match(bash('git branch -D feature/x'), /branch delete/)
})

test('allows a normal push of a feature branch and a soft reset', () => {
  assert.equal(bash('git push -u origin feature/PROJ-1-export'), null)
  assert.equal(bash('git reset --soft HEAD~1'), null)
})

test('blocks a commit or a pull request that credits an AI tool, and allows a plain one', () => {
  assert.match(bash('git commit -m "fix(api): trim\n\nCo-Authored-By: Bot <bot@x>"'), /AI credit/)
  assert.match(bash('gh pr create --title t --body "Generated with a tool"'), /AI credit/)
  assert.equal(bash('git commit -m "fix(api): trim the header"'), null)
})

test('blocks an edit of the Claude settings, and allows a read of them', () => {
  assert.match(check('Edit', { file_path: '/work/space/.claude/settings.json' }), /settings/)
  assert.match(check('Write', { file_path: '/work/space/.claude/settings.local.json' }), /settings/)
  assert.match(bash("sed -i '' 's/a/b/' .claude/settings.json"), /settings/)
  assert.equal(bash('cat .claude/settings.json'), null)
})

test('blocks the yolo skill unless the last owner message holds the word yolo', () => {
  assert.match(check('Skill', { skill: 'harness:yolo' }, 'implement the rest'), /yolo/)
  assert.equal(check('Skill', { skill: 'harness:yolo' }, 'yolo the rest of the plan'), null)
  assert.equal(check('Skill', { skill: 'harness:build' }, 'implement the rest'), null)
})

test('exits 2 with the reason for a blocked call, and 0 for an allowed one', () => {
  const run = (input) =>
    spawnSync(process.execPath, [join(import.meta.dirname, 'guard.mjs')], { input: JSON.stringify(input), encoding: 'utf8' })
  const blocked = run({ tool_name: 'Bash', tool_input: { command: 'git reset --hard' }, cwd })
  assert.equal(blocked.status, 2)
  assert.match(blocked.stderr, /hard reset/)
  const allowed = run({ tool_name: 'Bash', tool_input: { command: 'git status' }, cwd })
  assert.equal(allowed.status, 0)
})

test('blocks a recursive grep of a folder that holds an env file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  mkdirSync(join(dir, 'app'))
  writeFileSync(join(dir, 'app', '.env'), 'X=1')
  mkdirSync(join(dir, 'src'))
  const grep = (command) => checkToolCall({ toolName: 'Bash', toolInput: { command }, lastUserText: '', secretPaths: [], home, cwd: dir, currentBranch: 'feature/x' })
  assert.match(grep('grep -rn token .'), /holds a secret/)
  assert.equal(grep('grep -rn token src'), null)
  rmSync(dir, { recursive: true })
})

test('blocks an edit of the guard or of the secret list unless the owner says guard', () => {
  assert.match(check('Edit', { file_path: '/work/space/.claude/secret-paths.txt' }, 'fix the list'), /guard/)
  assert.match(check('Write', { file_path: '/h/harness/plugins/harness/hooks/guard.mjs' }, 'tidy up'), /guard/)
  assert.equal(check('Edit', { file_path: '/h/harness/plugins/harness/hooks/guard.mjs' }, 'fix the guard false block'), null)
})

test('allows git commands that only name a protected word in a branch name or a message', () => {
  assert.equal(bash('git push -u origin main-menu'), null)
  assert.equal(bash('git checkout -b fix/push-notification develop'), null)
  assert.equal(bash('git commit -m "docs: block a push to develop and a reset --hard"'), null)
  assert.equal(bash('git commit -m "docs: explain the Generated with line rule"'), null)
})

test('blocks the call when the guard itself fails', () => {
  const run = spawnSync(process.execPath, [join(import.meta.dirname, 'guard.mjs')], { input: '{not json', encoding: 'utf8' })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /guard failed/)
})

test('the wrapper blocks the call when it finds no node', () => {
  const run = spawnSync('/bin/sh', [join(import.meta.dirname, 'run-guard.sh')], { input: '{}', encoding: 'utf8', env: { HOME: '/nonexistent', PATH: '/nonexistent' } })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /needs node/)
})

test('the wrapper runs the guard with the node that it finds', () => {
  const input = JSON.stringify({ tool_name: 'Read', tool_input: { file_path: `${process.env.HOME}/.ssh/id_rsa` }, cwd: '/tmp' })
  const run = spawnSync('/bin/sh', [join(import.meta.dirname, 'run-guard.sh')], { input, encoding: 'utf8', env: { ...process.env, PATH: `${join(process.execPath, '..')}:/usr/bin:/bin` } })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /secret file/)
})
