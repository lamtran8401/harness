// PreToolUse guard: blocks a tool call that reads a secret, pushes to a main branch or by force, credits an AI tool
// or edits the Claude settings, and asks the owner before a call that changes the guard. Exit 2 blocks the call.
// It guards against mistakes, not against a hostile model: a shell can always hide a path from a text check.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isCodeWriteTo } from './code-writes.mjs'
import { addExcludes, isEditableSearch, isSkippedByGlob, readDenyRules, toDenyEntries, toExcludes } from './search-excludes.mjs'
import { expandPath, findReadSecret, hasListedSecret, isEnvFile, isSecretPath, parseGuardList, readGuardList, toSecretRoots } from './secret-paths.mjs'
import { findInlineScripts, findProgram, isInterpreter, isShell, isPlainCommand, splitHeredocs, splitSegmentSpans, splitSegments, splitWords } from './shell-words.mjs'

export { parseGuardList } from './secret-paths.mjs'

const PROTECTED_BRANCHES = ['main', 'master', 'develop']
const AI_CREDIT = /(^|["'\n])\s*(co-authored-by:|generated with\b|🤖|([\w-]+:\s*)?https?:\/\/claude\.ai\/code)/im
const SETTINGS_FILE = /\.claude\/settings(\.local)?\.json/
const GUARD_FILE = /\.claude\/guard\.yml|plugins\/harness\/hooks(\/|$)/
const GIT_VALUE_OPTIONS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace'])
const SHELL_TOOLS = ['Bash', 'Monitor']
const EDIT_TOOLS = ['Edit', 'Write', 'NotebookEdit']
const SEARCH_TOOLS = /^(grep|egrep|fgrep|rg|ag|ack)$/
// programs that take the name of a search tool as text, and do not run it
const NAME_READERS = /^(echo|printf|which|type|man|npm|pnpm|yarn|brew|apt|apt-get)$/
const SUBSTITUTION = /\$\(([^)]*)\)|`([^`]*)`/g
const VALUE_OPTIONS = new Set(['-A', '-B', '-C', '-e', '-f', '-m', '-t', '-T', '-g', '-M', '-j', '-d', '--type', '--type-not', '--glob', '--iglob', '--include', '--exclude', '--exclude-dir', '--max-depth'])
const REDIRECT = />{1,2}\s*(["']?)([^\s"';&|<>]+)\1/g
const QUOTED = /["'`]([^"'`\n]+)["'`]/g

const resolveLazy = (input, ...args) => (typeof input === 'function' ? input(...args) : input)

const toPathWords = (words) => words.filter((word) => !word.startsWith('-') && /[./~]|^\$/.test(word))

// the segments, each with its words and the folder that it runs in, after each `cd`
const trackFolders = (spans, { home, cwd }) => {
  let dir = cwd
  return spans.map((span) => {
    const words = splitWords(span.text)
    if (words[0] === 'cd' && words[1]) dir = expandPath(words[1], home, dir)
    return { ...span, words, dir }
  })
}

const findSearchedFolders = (words, home, cwd) => {
  const plain = []
  let hasPatternOption = false
  for (let index = 1; index < words.length; index += 1) {
    const word = words[index]
    if (VALUE_OPTIONS.has(word)) {
      hasPatternOption ||= word === '-e' || word === '-f'
      index += 1
    } else if (!word.startsWith('-')) plain.push(word)
  }
  const folders = (hasPatternOption ? plain : plain.slice(1)).map((word) => expandPath(word, home, cwd))
  return folders.length > 0 ? folders : [cwd]
}

const isRecursiveSearch = (words) => /^(rg|ag|ack)$/.test(words[0]) || words.slice(1).some((word) => /^-[a-zA-Z]*[rR]/.test(word) || word === '--recursive' || word === '--directories=recurse')

const isHiddenSearch = (words) => words[0] !== 'rg' || words.some((word) => word === '--hidden' || /^-u{2,}/.test(word))

const findFilePath = (toolInput) => toolInput.file_path ?? toolInput.notebook_path

const toSubfolderReason = (folder) =>
  `it searches ${folder}, which holds a secret; run a plain grep -r or rg command, which leaves secrets out, or search a subfolder that holds none`

// what a search must not read: the guard roots, and the Read deny rules of the settings
const toSearchRoots = ({ secretPaths, denyRules, home, cwd, projectDir = cwd }) => [
  ...toSecretRoots(secretPaths, home),
  ...parseGuardList((resolveLazy(denyRules) ?? []).flatMap(toDenyEntries), projectDir, home),
]

const isNameReader = (words) => NAME_READERS.test(findProgram(words).name) || (words[0] === 'command' && /^-[vV]/.test(words[1] ?? ''))

// the recursive searches of the segments, each with the folders that it searches
const findSearches = (spans, { home, cwd }) =>
  trackFolders(spans, { home, cwd }).flatMap(({ text, end, words, dir }) => {
    if (isNameReader(words)) return []
    const start = words.findIndex((word) => SEARCH_TOOLS.test(basename(word.replace(/^\\/, ''))))
    if (start < 0) return []
    const search = [basename(words[start].replace(/^\\/, '')), ...words.slice(start + 1)]
    if (!isRecursiveSearch(search)) return []
    return [{ segment: text, end, words, search, program: search[0], folders: [...new Set([cwd, dir].flatMap((from) => findSearchedFolders(search, home, from)))] }]
  })

// why a search can read a secret; a search that the guard edits is blocked only where no flag leaves the secret out
const findShellSearchReason = ({ segment, words, search, program, folders }, canEdit, context) => {
  const isEdited = canEdit && isEditableSearch(segment, words, program)
  const roots = context.searchRoots()
  const unnamed = isEdited ? roots.filter((root) => root instanceof RegExp && !root.secretName) : roots
  // an edited search has no flag for an unnamed secret, so the walk for one goes all the way down
  const reading = { readsEnv: !isEdited && isHiddenSearch(search), isSkipped: () => false, isDeep: isEdited }
  const holds = (folder) =>
    isSecretPath(folder, roots) || (!isEdited && hasListedSecret(folder, roots)) || Boolean(findReadSecret(folder, unnamed, reading))
  const folder = folders.find(holds)
  return folder ? toSubfolderReason(folder) : null
}

// the secrets that the segments of a shell command name or search
const checkShellSecrets = (outerSpans, context, canEdit) => {
  const { roots, home, cwd } = context
  const inner = outerSpans.flatMap(({ text }) => [...text.matchAll(SUBSTITUTION)].flatMap((match) => splitSegmentSpans(match[1] ?? match[2])))
  const spans = [...outerSpans, ...inner]
  const isNamed = trackFolders(spans, context).some(({ words, dir }) => toPathWords(words).some((word) => [cwd, dir].some((from) => isSecretPath(expandPath(word, home, from), roots))))
  if (isNamed) return 'the command names a secret file'
  return findSearches(spans, context).map((search) => findShellSearchReason(search, canEdit, context)).find(Boolean) ?? null
}

// why a Grep call can read a secret, or null when its glob skips each one
const findGrepReason = (folder, glob, roots) => {
  if (hasListedSecret(folder, roots)) return toSubfolderReason(folder)
  const secret = findReadSecret(folder, roots, { readsEnv: true, isSkipped: (name) => isSkippedByGlob(name, glob) })
  if (!secret) return null
  if (!isEnvFile(basename(secret))) return toSubfolderReason(folder)
  return `it searches ${folder}, which holds a secret: ${relative(folder, secret)}; skip it with the glob "!.env*", or search a subfolder that holds none`
}

// a script names a secret: a shell script by its commands, another script by the paths in its quotes
const findScriptSecret = ({ program, body }, context) => {
  if (isShell(program)) return checkShellSecrets(splitSegmentSpans(splitHeredocs(body).outside), context, false)
  const literals = [...body.matchAll(QUOTED)].map((match) => match[1])
  return literals.some((literal) => isSecretPath(expandPath(literal, context.home, context.cwd), context.roots)) ? 'the script names a secret file' : null
}

const checkScriptSecrets = (scripts, context) => scripts.map((script) => findScriptSecret(script, context)).find(Boolean) ?? null

const checkSecrets = (call, shell) => {
  const { toolName, toolInput, secretPaths, home, cwd } = call
  const context = { roots: toSecretRoots(secretPaths, home), searchRoots: () => toSearchRoots(call), home, cwd }
  if (EDIT_TOOLS.includes(toolName) || toolName === 'Read') {
    const file = findFilePath(toolInput)
    return file && isSecretPath(expandPath(file, home, cwd), context.roots) ? 'it reads or writes a secret file' : null
  }
  if (toolName === 'Grep') {
    const folder = expandPath(toolInput.path ?? cwd, home, cwd)
    if (isSecretPath(folder, context.roots)) return 'it searches a secret file'
    return findGrepReason(folder, toolInput.glob, context.roots)
  }
  if (!shell) return null
  return checkShellSecrets(splitSegmentSpans(shell.outside), context, shell.canEdit) || checkScriptSecrets(shell.scripts, context)
}

const findGitCall = (words) => {
  const start = words.findIndex((word) => /(^|[/`])git$/.test(word))
  if (start < 0) return null
  let index = start + 1
  let dir = null
  while (words[index]?.startsWith('-')) {
    if (words[index] === '-C') dir = words[index + 1]
    index += GIT_VALUE_OPTIONS.has(words[index]) ? 2 : 1
  }
  return { subcommand: words[index], args: words.slice(index + 1), dir }
}

const toTargetBranch = (refspec, current) => {
  const target = (refspec.includes(':') ? refspec.split(':').pop() : refspec).replace(/^\+/, '').replace(/^refs\/heads\//, '')
  return target === 'HEAD' || target === '@' ? current : target
}

const checkPush = (args, readBranch) => {
  if (args.some((arg) => /^-[a-zA-Z]*f/.test(arg) || arg.startsWith('--force') || arg.startsWith('+'))) return 'a force push is for the owner only'
  if (args.some((arg) => ['--mirror', '--all', '--branches', '--prune'].includes(arg))) return 'a push of every branch is for the owner only'
  const refspecs = args.filter((arg) => !arg.startsWith('-')).slice(1)
  const needsBranch = refspecs.length === 0 || refspecs.some((refspec) => /^(HEAD|@)$/.test(refspec.split(':').pop()))
  const current = needsBranch ? readBranch() : ''
  const branches = refspecs.length > 0 ? refspecs.map((refspec) => toTargetBranch(refspec, current)) : [current]
  if (branches.some((branch) => !branch)) return 'the guard cannot read the branch of this push; name the branch, such as git push origin feature/x'
  return branches.some((branch) => PROTECTED_BRANCHES.includes(branch)) ? 'a push to a main branch is for the owner only' : null
}

// the branch that a checkout or a switch goes to, or null when it changes files only
const findNewBranch = ({ subcommand, args, dir }) => {
  if (!['checkout', 'switch'].includes(subcommand) || args.includes('--')) return null
  if (args.includes('-')) return ''
  const name = args.find((arg) => !arg.startsWith('-'))
  return !name || (subcommand === 'checkout' && !PROTECTED_BRANCHES.includes(name) && existsSync(resolve(dir, name))) ? null : name
}

// the git calls of the segments, each with the folder that it runs in, after `cd` and `git -C`, also inside `bash -c "..."`,
// and with the branch when an earlier call of the command changes it
const findGitCalls = (segments, { home, cwd }) => {
  const branches = new Map()
  return trackFolders(segments.map((text) => ({ text })), { home, cwd }).flatMap(({ text, words, dir }) => {
    const inner = findInlineScripts([text]).filter(({ program }) => isShell(program))
    if (inner.length > 0) return inner.flatMap(({ body }) => findGitCalls(splitSegments(body), { home, cwd: dir }))
    const found = words[0] === 'cd' ? null : findGitCall(words)
    if (!found) return []
    const call = { ...found, dir: found.dir ? expandPath(found.dir, home, dir) : dir }
    const newBranch = findNewBranch(call)
    if (newBranch !== null) branches.set(call.dir, newBranch)
    return [{ ...call, branch: branches.get(call.dir) }]
  })
}

// a push reads the branch of the repo that it runs in
const checkPushes = (shell, { currentBranch }) =>
  shell.gitCalls
    .filter(({ subcommand }) => subcommand === 'push')
    .map(({ args, dir, branch }) => checkPush(args, () => branch ?? resolveLazy(currentBranch, dir)))
    .find(Boolean) ?? null

const isGithubMessage = (words) => {
  const gh = words.indexOf('gh')
  return gh >= 0 && (words[gh + 1] === 'api' || (['pr', 'issue'].includes(words[gh + 1]) && ['create', 'edit', 'comment'].includes(words[gh + 2])))
}

const findMessageFiles = (command) => [...command.matchAll(/(?:\s-F|--file|--body-file)[\s=]+(\S+)/g)].map((match) => match[1])

const checkAiCredit = (command, shell, cwd) => {
  if (!shell.gitCalls.some(({ subcommand }) => subcommand === 'commit') && !splitSegments(command).map(splitWords).some(isGithubMessage)) return null
  const files = findMessageFiles(command).map((file) => resolve(cwd, file)).filter(existsSync)
  const text = [command, ...files.map((file) => readFileSync(file, 'utf8'))].join('\n')
  return AI_CREDIT.test(text) ? 'the message holds an AI credit, which no commit or pull request carries' : null
}

// a shell segment changes a file that the pattern names: by a redirect, or by a program that writes its arguments
const isWriteTo = (segment, isTarget) => {
  for (const match of segment.matchAll(REDIRECT)) if (isTarget(match[2])) return true
  const { name, args } = findProgram(splitWords(segment))
  const files = args.filter((arg) => !arg.startsWith('-'))
  const git = name === 'git' ? findGitCall([name, ...args]) : null
  if (git) return ['rm', 'mv', 'checkout', 'restore'].includes(git.subcommand) && git.args.some(isTarget)
  if (['rm', 'mv', 'tee', 'truncate', 'unlink', 'shred'].includes(name)) return files.some(isTarget)
  if (['cp', 'ln', 'install', 'rsync'].includes(name)) return isTarget(files.at(-1) ?? '')
  const inPlace = args.some((arg) => /^-[a-zA-Z]*i/.test(arg) || arg.startsWith('--in-place'))
  return ['sed', 'perl'].includes(name) && inPlace && files.some(isTarget)
}

// a script changes a file that the pattern names: a shell script by its commands, another script by its calls
const isScriptWriteTo = ({ program, body }, isTarget, pattern) =>
  isShell(program) ? splitSegments(splitHeredocs(body).outside).some((segment) => isWriteTo(segment, isTarget)) : isCodeWriteTo(body, pattern)

const isShellWriteTo = (shell, pattern, { home, cwd }) => {
  const isTargetIn = (dir) => (word) => pattern.test(word) || pattern.test(expandPath(word, home, dir))
  const spans = trackFolders(shell.segments.map((text) => ({ text })), { home, cwd })
  return spans.some(({ text, dir }) => isWriteTo(text, isTargetIn(dir))) || shell.scripts.some((script) => isScriptWriteTo(script, isTargetIn(cwd), pattern))
}

const isEditOf = (call, shell, pattern) => {
  if (EDIT_TOOLS.includes(call.toolName)) return pattern.test(findFilePath(call.toolInput) ?? '')
  return Boolean(shell) && isShellWriteTo(shell, pattern, call)
}

const checkSettings = (call, shell) => (isEditOf(call, shell, SETTINGS_FILE) ? 'only the owner edits the Claude settings' : null)

// a shell tool call split into the segments of its command and the scripts that it feeds to interpreters;
// a heredoc that feeds another program, such as `cat > notes.md <<EOF`, is data, and its redirect is in the segments
const toShell = (command, place) => {
  const { outside, scripts } = splitHeredocs(command.replace(/\\\n/g, ' '))
  const segments = splitSegments(outside)
  const fed = scripts.filter((script) => isInterpreter(script.program))
  const fedSegments = fed.filter(({ program }) => isShell(program)).flatMap(({ body }) => splitSegments(body))
  const gitCalls = [...findGitCalls(segments, place), ...findGitCalls(fedSegments, place)]
  return { outside, canEdit: isPlainCommand(command), segments, scripts: [...fed, ...findInlineScripts(segments)], gitCalls }
}

const readShellCommand = ({ toolName, toolInput }) => (SHELL_TOOLS.includes(toolName) ? String(toolInput.command ?? '') : '')

export const checkToolCall = (call) => {
  const command = readShellCommand(call)
  const shell = command ? toShell(command, call) : null
  const reason =
    checkSecrets(call, shell) ||
    (shell && checkPushes(shell, call)) ||
    (shell && checkAiCredit(command, shell, call.cwd)) ||
    checkSettings(call, shell)
  return reason || null
}

// what the owner must confirm before an allowed call runs, or null
export const findQuestion = (call) => {
  const command = readShellCommand(call)
  const shell = command ? toShell(command, call) : null
  return isEditOf(call, shell, GUARD_FILE) ? 'This changes the guard or its list of secrets. Go on?' : null
}

// the tool input of an allowed shell call whose recursive searches leave each secret out, or null with no such search
export const rewriteToolCall = (call) => {
  const command = readShellCommand(call)
  if (!command || !isPlainCommand(command)) return null
  const searches = findSearches(splitSegmentSpans(command), call).filter(({ segment, words, program }) => isEditableSearch(segment, words, program))
  if (searches.length === 0) return null
  const edit = addExcludes(command, searches, toExcludes(toSearchRoots(call)))
  return { toolInput: { ...call.toolInput, command: edit.command }, note: `The guard left secret files out of this search: ${edit.names.join(', ')}.` }
}

// the answer of the hook: a question, a new tool input, or both. With no question, the permission rules still apply.
const toHookAnswer = (question, edit) =>
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      ...(question && { permissionDecision: 'ask', permissionDecisionReason: question }),
      ...(edit && { updatedInput: edit.toolInput, additionalContext: edit.note }),
    },
  })

const readCurrentBranch = (dir) => {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

const main = () => {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'))
    const home = homedir()
    const cwd = input.cwd ?? process.cwd()
    const projectDir = process.env.CLAUDE_PROJECT_DIR ?? cwd
    const call = {
      toolName: input.tool_name,
      toolInput: input.tool_input ?? {},
      currentBranch: (dir) => readCurrentBranch(dir),
      secretPaths: readGuardList(projectDir, home),
      denyRules: () => readDenyRules(home, projectDir),
      projectDir,
      home,
      cwd,
    }
    const reason = checkToolCall(call)
    if (!reason) {
      const question = findQuestion(call)
      const edit = rewriteToolCall(call)
      if (question || edit) console.log(toHookAnswer(question, edit))
      return 0
    }
    console.error(`Blocked by the harness guard: ${reason}. Ask the owner, or let the owner run it with "!".`)
    return 2
  } catch (error) {
    console.error(`Blocked: the harness guard failed (${error instanceof Error ? error.message : error}). Tell the owner.`)
    return 2
  }
}

// realpath on both sides, so a call through a symlink still runs the guard; when the check fails, the guard runs
const isMain = () => {
  try {
    return Boolean(process.argv[1]) && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return true
  }
}

if (isMain()) process.exitCode = main()
