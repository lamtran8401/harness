import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkToolCall, findQuestion, parseGuardList, rewriteToolCall } from './guard.mjs'

const home = '/home/owner'
const cwd = '/work/space'
const secretPaths = ['/work/space/docs/secrets/', '/work/space/cloud-key.json', '/home/owner/.config/tool/', 'service-account.json']

const check = (toolName, toolInput) => checkToolCall({ toolName, toolInput, secretPaths, home, cwd, currentBranch: 'feature/x' })
const bash = (command) => check('Bash', { command })
const ask = (toolName, toolInput, dir = cwd) => findQuestion({ toolName, toolInput, home, cwd: dir })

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

test('blocks a Grep of a folder that holds a secret, and allows a search of another folder', () => {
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

test('exits 2 with the reason for a blocked call, and 0 for an allowed one', () => {
  const run = (input) =>
    spawnSync(process.execPath, [join(import.meta.dirname, 'guard.mjs')], { input: JSON.stringify(input), encoding: 'utf8' })
  const blocked = run({ tool_name: 'Bash', tool_input: { command: 'git reset --hard' }, cwd })
  assert.equal(blocked.status, 2)
  assert.match(blocked.stderr, /hard reset/)
  const allowed = run({ tool_name: 'Bash', tool_input: { command: 'git status' }, cwd })
  assert.equal(allowed.status, 0)
})

const SECRET_FILES = ['.env', '.npmrc', 'server.pem', "it's.key", 'private.txt', 'secrets/db.txt', 'dist/.env', 'a/b/c/d/e/f/.env']

const withSecretFolder = (run) => {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  for (const file of [...SECRET_FILES, 'Login.java']) {
    mkdirSync(join(dir, 'app', file, '..'), { recursive: true })
    writeFileSync(join(dir, 'app', file), 'token')
  }
  const secrets = parseGuardList(['*.pem', '*.key', 'secrets'], dir, home)
  const toCall = (command, secretPaths = secrets, denyRules = ['Read(**/private.txt)', 'Read(~/.config/twg/**)']) => ({
    toolName: 'Bash',
    toolInput: { command },
   
    secretPaths,
    denyRules,
    home,
    cwd: dir,
    currentBranch: 'x',
  })
  run({
    dir,
    toCall,
    add: (file) => {
      mkdirSync(join(dir, file, '..'), { recursive: true })
      writeFileSync(join(dir, file), 'token')
    },
    check: (command, secretPaths) => checkToolCall(toCall(command, secretPaths)),
    rewrite: (command, secretPaths) => rewriteToolCall(toCall(command, secretPaths))?.toolInput.command ?? null,
    search: (command) => spawnSync('sh', ['-c', command], { cwd: dir, encoding: 'utf8' }),
  })
  rmSync(dir, { recursive: true })
}

test('a recursive grep runs with each secret left out, in every shape that the guard edits', () => {
  withSecretFolder(({ check, rewrite, search }) => {
    const commands = [
      'grep -rl token app',
      "grep -rl token app --include='.env*' --include='*.java' --include='*.pem'",
      'grep -rl token app 2>/dev/null',
      'grep -rl token app 2>&1 | sort',
      'cd app && grep -rl token .',
      'grep -rl token app # every file',
      '/usr/bin/grep -rl token app',
      'fgrep -rl token app',
    ]
    for (const command of commands) {
      assert.equal(check(command), null, command)
      const run = search(rewrite(command))
      assert.match(run.stdout.trim(), /^(\.\/|app\/)Login\.java$/, `${command}: ${run.stdout}${run.stderr}`)
    }
  })
})

test('an rg search gets a negated glob for each secret after its own globs', () => {
  withSecretFolder(({ rewrite }) => {
    assert.match(rewrite("rg --hidden token -g '.env*' app"), /-g '\.env\*' app .*-g '!\.env\*' .*-g '!\.npmrc'/)
    assert.match(rewrite('rg -. token | head -5'), /-g '!\*\.pem'.* \| head -5$/)
  })
})

test('a search of the home folder leaves out the key folders, and a search inside one is blocked', () => {
  withSecretFolder(({ check, rewrite }) => {
    assert.match(rewrite('grep -rn token /home'), /--exclude-dir='\.ssh'.*--exclude-dir='twg'/)
    assert.doesNotMatch(rewrite('grep -rn token app'), /twg|\.ssh/)
    assert.match(check('grep -rn token /home/owner/.config/twg'), /holds a secret/)
  })
})

test('leaves alone a command that runs no recursive search', () => {
  withSecretFolder(({ rewrite }) => {
    for (const command of ['cat app/Login.java', 'grep token app/Login.java', 'echo grep -r token', 'command -v rg', "git commit -m 'grep -r'"]) {
      assert.equal(rewrite(command), null, command)
    }
  })
})

test('blocks a search of a secret folder that the guard cannot edit', () => {
  withSecretFolder(({ check, rewrite }) => {
    const blocked = [
      '(grep -rn token app)',
      'grep -rn token -- app',
      "rg --hidden token --iglob '.ENV' app",
      "grep -rn token app >out.txt --include='.env'",
      "bash -c 'grep -rn token app'",
      "bash <<'EOF'\ngrep -rn token app\nEOF",
      'git grep -r token app',
      'ag token app',
    ]
    for (const command of blocked) {
      assert.match(check(command) ?? '', /holds a secret/, command)
      assert.equal(rewrite(command), null, command)
    }
  })
})

test('blocks a search that reaches a pattern whose name the guard cannot leave out', () => {
  withSecretFolder(({ check, dir }) => {
    assert.match(check('grep -rn token app', parseGuardList(['app/secrets/*'], dir, home)) ?? '', /holds a secret/)
  })
})

test('does not edit a command with an escape or a subshell, and blocks its search', () => {
  withSecretFolder(({ check, rewrite }) => {
    assert.equal(rewrite('grep -rn token\\> app/Login.java'), null)
    const blocked = [
      'grep -rn token\\> app',
      "grep -rn -e token -e it\\'s app || true",
      "grep -rn token app \\' ; true",
      "grep -rn $'a\\'b' app | head",
      'grep -rn "a\\"b" app | head',
      '\\grep -rn token app',
      'cd nope; (grep -rn token app)',
      '(cd nope); grep -rn token app',
      'cd nope; git grep -r token app',
    ]
    for (const command of blocked) {
      assert.match(check(command) ?? '', /holds a secret/, command)
      assert.equal(rewrite(command), null, command)
    }
    assert.match(rewrite('grep -rn "a\\.b$" app'), /--exclude=/)
  })
})

test('reads a quote in a comment as part of the comment', () => {
  withSecretFolder(({ check, rewrite }) => {
    assert.equal(rewrite("# don't\ngrep -rn token\\> app/Login.java # it's"), null)
    for (const command of ["# don't\ngrep -rn -e token -e it\\'s app || true", "# don't\ncd nope; (grep -rn token app); true # it's"]) {
      assert.match(check(command) ?? '', /holds a secret/, command)
      assert.equal(rewrite(command), null, command)
    }
    assert.match(rewrite("# it's all (old) files\ngrep -rn token app"), /--exclude=/)
  })
})

test('finds a deny rule with no name at any depth, and covers a class, a brace and a whole project', () => {
  withSecretFolder(({ toCall, add, search, dir }) => {
    add('app/b/c/d/e/f/dist/vault/v.txt')
    assert.match(checkToolCall(toCall('grep -rn token app/b', [], ['Read(**/vault/*)'])) ?? '', /holds a secret/)
    add('other/key1.txt')
    add('other/{id}.cert')
    add('other/ok.txt')
    const listed = parseGuardList(['{id}.cert'], dir, home)
    const edit = rewriteToolCall(toCall('grep -rl token other', listed, ['Read(**/key[0-9].txt)']))
    assert.equal(search(edit.toolInput.command).stdout.trim(), 'other/ok.txt')
    assert.match(checkToolCall(toCall('grep -rn token other', [], ['Read(/**)'])) ?? '', /holds a secret/)
  })
})

test('leaves secrets out after a cd that fails, and blocks a search that starts in a secret folder', () => {
  withSecretFolder(({ check, rewrite, search, add, dir }) => {
    add('app/vault/v.txt')
    const secrets = parseGuardList(['*.pem', '*.key', 'secrets', 'app/vault/v.txt'], dir, home)
    for (const command of ['cd nope; grep -rl token app', 'grep --directories=recurse -l token app']) {
      assert.equal(check(command, secrets), null, command)
    }
    assert.match(rewrite('cd nope; grep -rl token app', secrets), /--exclude='v\.txt'/)
    assert.equal(search(rewrite('cd nope; grep -rl token app', secrets)).stdout.trim(), 'app/Login.java')
    assert.match(check('cd app && cd secrets && grep -rn token .') ?? '', /holds a secret/)
  })
})

test('leaves out a listed name with a bracket, and each form of a Read deny rule', () => {
  withSecretFolder(({ toCall, search, add }) => {
    add('app/key[1].txt')
    add('app/cert.p12')
    const listed = parseGuardList(['*.pem', '*.key', 'secrets', 'key[1].txt'], '/', home)
    const call = toCall('grep -rl token app', listed, ['Read(**/private.txt)', 'Read(**/*.{crt,p12})'])
    assert.equal(search(rewriteToolCall(call).toolInput.command).stdout.trim(), 'app/Login.java')
  })
})

test('blocks a search that reaches a deny rule that no flag can leave out', () => {
  withSecretFolder(({ toCall, add }) => {
    add('app/vault/v.txt')
    for (const command of ['grep -rn token app', '(grep -rn token app/vault)', 'git grep -r token app']) {
      assert.match(checkToolCall(toCall(command, [], ['Read(**/vault/*)'])) ?? '', /holds a secret/, command)
    }
  })
})

test('the hook answers a recursive grep with the edited command and no permission decision', () => {
  const run = spawnSync(process.execPath, [join(import.meta.dirname, 'guard.mjs')], {
    input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'grep -rn token src', timeout: 5 }, cwd }),
    encoding: 'utf8',
    env: { HOME: '/nonexistent', PATH: process.env.PATH },
  })
  assert.equal(run.status, 0)
  const { hookSpecificOutput } = JSON.parse(run.stdout)
  assert.equal(hookSpecificOutput.permissionDecision, undefined)
  assert.equal(hookSpecificOutput.updatedInput.timeout, 5)
  assert.match(hookSpecificOutput.updatedInput.command, /^grep -rn token src --exclude='\.env\*'/)
  assert.match(hookSpecificOutput.additionalContext, /left secret files out/)
})

const grepTool = (glob) => {
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  writeFileSync(join(dir, '.env'), 'token')
  const reason = checkToolCall({ toolName: 'Grep', toolInput: { pattern: 'token', glob }, secretPaths: [], home, cwd: dir, currentBranch: 'x' })
  rmSync(dir, { recursive: true })
  return reason
}

test('a Grep passes when its glob skips the secret file, and else names the glob that does', () => {
  for (const glob of ['*.java', '!.env*']) assert.equal(grepTool(glob), null, glob)
  for (const glob of ['.env*', '*.{java,env}', '*.java .env']) assert.match(grepTool(glob), /holds a secret/, glob)
  assert.match(grepTool(undefined), /\.env.*glob "!\.env\*"/)
})

test('asks before an edit of the guard or of the secret list, and not before a read', () => {
  assert.match(ask('Write', { file_path: '/work/space/.claude/guard.yml' }), /guard/)
  assert.match(ask('Edit', { file_path: '/h/harness/plugins/harness/hooks/guard.mjs' }), /guard/)
  assert.match(ask('Bash', { command: 'bun - <<EOF\nrequire("fs").writeFileSync(".claude/guard.yml", "")\nEOF' }), /guard/)
  assert.equal(ask('Bash', { command: 'node <<EOF\nconsole.log(require("fs").readFileSync("plugins/harness/hooks/guard.mjs", "utf8").length)\nEOF' }), null)
  assert.equal(ask('Read', { file_path: '/h/harness/plugins/harness/hooks/guard.mjs' }), null)
})

const withFrameRepo = (run) => {
  const dir = mkdtempSync(join(tmpdir(), 'frame-'))
  const git = (...args) => spawnSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args])
  mkdirSync(join(dir, 'returns'))
  for (const file of ['return-order.types.ts', 'return-order.flow.ts', 'return-form.screen.tsx', 'refund.ts']) writeFileSync(join(dir, 'returns', file), 'export {}\n')
  git('init', '-q')
  git('add', '.')
  git('commit', '-qm', 'frame')
  run(dir)
  rmSync(dir, { recursive: true })
}

test('asks before the first change of an accepted frame, by an edit or by a shell command', () => {
  withFrameRepo((dir) => {
    for (const file of ['return-order.types.ts', 'return-order.flow.ts', 'return-form.screen.tsx']) {
      assert.match(ask('Edit', { file_path: join(dir, 'returns', file) }, dir) ?? '', /accepted frame/, file)
    }
    const changes = [
      "sed -i 's/a/b/' returns/return-order.flow.ts",
      'cd returns && echo x > return-order.types.ts',
      'rm returns/return-form.screen.tsx',
      'cp /tmp/x returns/return-order.flow.ts',
    ]
    for (const command of changes) assert.match(ask('Bash', { command }, dir) ?? '', /return-\S+ is an accepted frame/, command)
    writeFileSync(join(dir, 'returns', 'return-order.flow.ts'), 'export const open = 1\n')
    assert.equal(ask('Edit', { file_path: join(dir, 'returns', 'return-order.flow.ts') }, dir), null, 'the owner agreed to this change already')
  })
})

test('does not ask for a leaf, a new frame, a read of a frame or a file outside git', () => {
  withFrameRepo((dir) => {
    writeFileSync(join(dir, 'returns', 'new.flow.ts'), 'export {}\n')
    for (const file of ['refund.ts', 'new.flow.ts', 'missing.types.ts']) assert.equal(ask('Write', { file_path: join(dir, 'returns', file) }, dir), null, file)
    assert.equal(ask('Bash', { command: 'cat returns/return-order.flow.ts > /tmp/copy.txt' }, dir), null)
    assert.equal(ask('Read', { file_path: join(dir, 'returns', 'return-order.flow.ts') }, dir), null)
  })
  assert.equal(ask('Edit', { file_path: '/nonexistent/a.flow.ts' }), null)
})

test('the hook answers a frame edit with a question, and keeps secrets out of a search in the same command', () => {
  withFrameRepo((dir) => {
    const run = (tool_name, tool_input) => spawnSync(process.execPath, [join(import.meta.dirname, 'guard.mjs')], { input: JSON.stringify({ tool_name, tool_input, cwd: dir }), encoding: 'utf8' })
    const edit = run('Edit', { file_path: join(dir, 'returns', 'return-order.flow.ts') })
    assert.equal(edit.status, 0)
    assert.equal(JSON.parse(edit.stdout).hookSpecificOutput.permissionDecision, 'ask')
    const both = JSON.parse(run('Bash', { command: 'grep -rn token . ; rm returns/return-order.flow.ts' }).stdout).hookSpecificOutput
    assert.equal(both.permissionDecision, 'ask')
    assert.match(both.updatedInput.command, /--exclude='\.env\*'/)
  })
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
  // a stub of find-runtime.sh, because the real one also looks in fixed folders that can hold bun on this machine
  const dir = mkdtempSync(join(tmpdir(), 'guard-'))
  writeFileSync(join(dir, 'run-guard.sh'), readFileSync(join(import.meta.dirname, 'run-guard.sh')))
  writeFileSync(join(dir, 'find-runtime.sh'), 'find_bun() { return 1; }\n')
  const run = spawnSync('/bin/sh', [join(dir, 'run-guard.sh')], { input: '{}', encoding: 'utf8' })
  assert.equal(run.status, 2)
  assert.match(run.stderr, /needs bun/)
})

const hasBun = spawnSync('sh', ['-c', `. '${join(import.meta.dirname, 'find-runtime.sh')}' && find_bun`]).status === 0

const readWith = (secretPaths, file_path) => checkToolCall({ toolName: 'Read', toolInput: { file_path }, secretPaths, home, cwd, currentBranch: 'x' })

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

test('asks before each shape of an edit of a guard file, and not before a read or a copy out', () => {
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
  for (const command of edits) assert.match(ask('Bash', { command }) ?? '', /guard/, command)
  const allowed = [
    'cat plugins/harness/hooks/guard.mjs',
    'cp plugins/harness/hooks/guard.mjs /tmp/guard.copy',
    "node <<'JS'\nconst n = require('fs').readFileSync('plugins/harness/hooks/guard.mjs', 'utf8').length\nconsole.log(n > 0)\nJS",
    "cat > /tmp/note.md <<'EOF'\nthe file plugins/harness/hooks/guard.mjs and .claude/settings.json > x\nEOF\npython3 - <<'PY'\nprint(1)\nPY",
    "cat <<'MD-EOF' > x.md\nhi; rm .claude/guard.yml\nMD-EOF",
    "node -e \"process.stdout.write(require('fs').readFileSync('plugins/harness/hooks/guard.mjs', 'utf8'))\"",
    'git commit -m "fix #12: ignore the comment sign"',
    "python3 - <<'PY'\nnote = 'the guard reads .claude/guard.yml'\nopen('tasks/in-progress/x/task.md', 'w').write(note)\nPY",
  ]
  for (const command of allowed) {
    assert.equal(ask('Bash', { command }), null, command)
    assert.equal(bash(command), null, command)
  }
})

test('blocks a push of HEAD to a main branch, and a push whose branch it cannot read', () => {
  const pushOn = (command, branchOf) => checkToolCall({ toolName: 'Bash', toolInput: { command }, secretPaths, home, cwd, currentBranch: branchOf })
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
  const grep = checkToolCall({ toolName: 'Grep', toolInput: { pattern: 'x', path: dir }, secretPaths: [], home, cwd: dir, currentBranch: 'x' })
  assert.match(grep, /holds a secret/)
  rmSync(dir, { recursive: true })
})

test('reads an AI credit only at the start of a line, and a branch delete with grouped flags', () => {
  assert.equal(bash('git commit -m "docs: note the claude.ai/code link rule"'), null)
  assert.match(bash('git commit -m "fix: x\n\nhttps://claude.ai/code/session_1"'), /AI credit/)
  assert.match(bash('git branch -df old'), /forced branch delete/)
})
