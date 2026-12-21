import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkToolCall, parseGuardList } from './guard.mjs'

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
  assert.match(check('Write', { file_path: '/work/space/.claude/guard.yml' }, 'add a secret'), /guard/)
  assert.match(bash('bun - <<EOF\nrequire("fs").writeFileSync(".claude/guard.yml", "")\nEOF'), /guard/)
  assert.equal(bash('node <<EOF\nconsole.log(require("fs").readFileSync("plugins/harness/hooks/guard.mjs", "utf8").length)\nEOF'), null)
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

test('the wrapper blocks the call when it finds no bun', () => {
  const run = spawnSync('/bin/sh', [join(import.meta.dirname, 'run-guard.sh')], { input: '{}', encoding: 'utf8', env: { HOME: '/nonexistent', PATH: '/nonexistent' } })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /needs bun/)
})

const hasBun = spawnSync('sh', ['-c', `. '${join(import.meta.dirname, 'find-runtime.sh')}' && find_bun`]).status === 0

const readWith = (secretPaths, file_path) => checkToolCall({ toolName: 'Read', toolInput: { file_path }, lastUserText: '', secretPaths, home, cwd, currentBranch: 'x' })

test('blocks each entry of guard.yml as .gitignore does, with what lies below it', () => {
  const list = parseGuardList(['config/prod', 'secrets', '*.pem', 'certs/**/*.key', '~/.config/tool/'], cwd, home)
  const blocked = ['/work/space/config/prod/db.yml', '/work/space/app/secrets/a.txt', '/work/space/a/b/c.pem', '/work/space/certs/x/y.key', '/home/owner/.config/tool/t.json']
  for (const secret of blocked) assert.match(readWith(list, secret), /secret/, secret)
  for (const other of ['/work/space/config/dev/db.yml', '/work/space/app/secrets.md', '/work/space/other/y.key']) assert.equal(readWith(list, other), null, other)
})

test('guard.yml that is not a list of texts stops the guard and names the entry', () => {
  assert.deepEqual(parseGuardList(null, cwd, home), [])
  assert.throws(() => parseGuardList({ block: ['a'] }, cwd, home), /must be a list/)
  assert.throws(() => parseGuardList(['ok', 7], cwd, home), /entry 2 must be a text/)
})

test('the guard on bun reads guard.yml of the workspace, and blocks each call when the file is wrong', () => {
  assert.ok(hasBun, 'install bun: the guard runs on bun')
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  mkdirSync(join(dir, '.claude'))
  const run = (file_path) => {
    const input = JSON.stringify({ tool_name: 'Read', tool_input: { file_path }, cwd: dir })
    return spawnSync('/bin/sh', [join(import.meta.dirname, 'run-guard.sh')], { input, encoding: 'utf8', env: { HOME: process.env.HOME, PATH: '/usr/bin:/bin', CLAUDE_PROJECT_DIR: dir } })
  }
  writeFileSync(join(dir, '.claude', 'guard.yml'), "# secrets\n- '*.pem'\n")
  assert.equal(run(join(dir, 'certs', 'server.pem')).status, 2)
  assert.equal(run(join(dir, 'certs', 'server.crt')).status, 0)
  writeFileSync(join(dir, '.claude', 'guard.yml'), 'block:\n  - x\n')
  const wrong = run(join(dir, 'README.md'))
  assert.equal(wrong.status, 2)
  assert.match(wrong.stderr, /must be a list/)
  rmSync(dir, { recursive: true })
})

test('the wrapper blocks the call when the guard crashes, not only when it says no', () => {
  assert.ok(hasBun, 'install bun: the guard runs on bun')
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  for (const file of ['run-guard.sh', 'find-runtime.sh']) writeFileSync(join(dir, file), readFileSync(join(import.meta.dirname, file)))
  writeFileSync(join(dir, 'guard.mjs'), 'throw new Error("broken")\n')
  const run = spawnSync('/bin/sh', [join(dir, 'run-guard.sh')], { input: '{}', encoding: 'utf8', env: { HOME: process.env.HOME, PATH: '/usr/bin:/bin' } })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /stopped with exit 1/)
  rmSync(dir, { recursive: true })
})

test('blocks each shape of an edit of a guard file without the word guard, and allows a read or a copy out', () => {
  const edits = [
    'echo x > plugins/harness/hooks/guard.mjs && echo done',
    "printf -- '- x\\n' >> .claude/guard.yml; echo ok",
    'rm .claude/guard.yml && ls',
    'rm -rf plugins/harness/hooks',
    'cp /tmp/x plugins/harness/hooks/guard.mjs',
    "python3 -c \"open('plugins/harness/hooks/guard.mjs','w')\"",
    "perl -pi -e 's/a/b/' .claude/guard.yml",
    "python3 - <<-PY\n\tfrom pathlib import Path; Path('.claude/guard.yml').write_text('')\n\tPY",
    "/usr/bin/env python3 - <<'PY'\nimport os; os.remove('plugins/harness/hooks/guard.mjs')\nPY",
    'git rm .claude/guard.yml',
    'git checkout HEAD~3 -- plugins/harness/hooks/guard.mjs',
    'if true; then cp /tmp/x .claude/guard.yml; fi',
    'for f in a; do rm plugins/harness/hooks/guard.mjs; done',
    '{ rm .claude/guard.yml; }',
    'timeout 5 rm .claude/guard.yml',
    "# it's the fix\nrm .claude/guard.yml",
    'echo "a #b" && rm .claude/guard.yml',
    "bash -lc 'rm .claude/guard.yml'",
    "python3 - <<'PY'\np = '.claude/guard.yml'\nwith open(p, 'w') as f:\n    f.write('')\nPY",
  ]
  for (const command of edits) assert.match(check('Bash', { command }, 'tidy up'), /guard/, command)
  const allowed = [
    'cat plugins/harness/hooks/guard.mjs',
    'cp plugins/harness/hooks/guard.mjs /tmp/guard.copy',
    "node <<'JS'\nconst n = require('fs').readFileSync('plugins/harness/hooks/guard.mjs', 'utf8').length\nconsole.log(n > 0)\nJS",
    "cat > /tmp/note.md <<'EOF'\nthe file plugins/harness/hooks/guard.mjs and .claude/settings.json > x\nEOF\npython3 - <<'PY'\nprint(1)\nPY",
    "cat <<'MD-EOF' > x.md\nhi; rm .claude/guard.yml\nMD-EOF",
    "node -e \"process.stdout.write(require('fs').readFileSync('plugins/harness/hooks/guard.mjs', 'utf8'))\"",
    'git commit -m "fix #12: ignore the comment sign"',
    "python3 - <<'PY'\nnote = 'the guard reads .claude/guard.yml'\nopen('works/x/progress.md', 'w').write(note)\nPY",
  ]
  for (const command of allowed) assert.equal(check('Bash', { command }, 'tidy up'), null, command)
})

test('blocks a push of HEAD to a main branch, and a push whose branch it cannot read', () => {
  const pushOn = (command, branchOf) => checkToolCall({ toolName: 'Bash', toolInput: { command }, lastUserText: '', secretPaths, home, cwd, currentBranch: branchOf })
  const app = (dir) => (dir === '/work/space/projects/app' ? 'main' : '')
  assert.match(pushOn('git push origin HEAD', () => 'main'), /main branch/)
  assert.match(pushOn('git -C projects/app push', app), /main branch/)
  assert.match(pushOn('cd projects/app && git push', app), /main branch/)
  assert.match(pushOn('git push', () => ''), /cannot read the branch/)
  assert.equal(pushOn('git push origin HEAD', () => 'feature/x'), null)
})

test('checks a Monitor command, a secret read inside a script, and a grep of a folder with an env file', () => {
  assert.match(check('Monitor', { command: 'tail -f ~/.ssh/id_rsa' }), /secret/)
  assert.match(bash("python3 - <<'PY'\nprint(open('app/.env').read())\nPY"), /secret/)
  assert.match(bash("bash <<'EOF'\ncat ~/.ssh/id_ed25519\nEOF"), /secret/)
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  mkdirSync(join(dir, 'app'))
  writeFileSync(join(dir, 'app', '.env'), 'X=1')
  const grep = checkToolCall({ toolName: 'Grep', toolInput: { pattern: 'x', path: dir }, lastUserText: '', secretPaths: [], home, cwd: dir, currentBranch: 'x' })
  assert.match(grep, /holds a secret/)
  rmSync(dir, { recursive: true })
})

test('reads an AI credit only at the start of a line, and a branch delete with grouped flags', () => {
  assert.equal(bash('git commit -m "docs: note the claude.ai/code link rule"'), null)
  assert.match(bash('git commit -m "fix: x\n\nhttps://claude.ai/code/session_1"'), /AI credit/)
  assert.match(bash('git branch -df old'), /forced branch delete/)
})
