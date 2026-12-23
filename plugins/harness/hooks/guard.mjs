// PreToolUse guard: blocks a tool call that reads a secret, destroys git work, credits an AI tool, edits the
// Claude settings or the guard, or runs the yolo skill without the owner's word. Exit 2 blocks the call.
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
const AI_CREDIT = /(^|["'\n])\s*(co-authored-by:|generated with\b|🤖|https?:\/\/claude\.ai\/code)/im
const SETTINGS_FILE = /\.claude\/settings(\.local)?\.json/
const GUARD_FILE = /\.claude\/guard\.yml|plugins\/harness\/hooks(\/|$)/
const SHELL_TOOLS = ['Bash', 'Monitor']
const EDIT_TOOLS = ['Edit', 'Write', 'NotebookEdit']
const SEARCH_TOOLS = /^(grep|egrep|fgrep|rg|ag|ack)$/
const VALUE_OPTIONS = new Set(['-A', '-B', '-C', '-e', '-f', '-m', '-t', '-T', '-g', '-M', '-j', '-d', '--type', '--type-not', '--glob', '--iglob', '--include', '--exclude', '--exclude-dir', '--max-depth'])
const REDIRECT = />{1,2}\s*(["']?)([^\s"';&|<>]+)\1/g
const QUOTED = /["'`]([^"'`\n]+)["'`]/g

const resolveLazy = (input, ...args) => (typeof input === 'function' ? input(...args) : input)

const toPathWords = (words) => words.filter((word) => !word.startsWith('-') && /[./~]|^\$/.test(word))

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

// the recursive searches of the segments, each with the folders that it searches, after each `cd`
const findSearches = (spans, { home, cwd }) => {
  let dir = cwd
  return spans.flatMap(({ text, end }) => {
    const words = splitWords(text)
    if (words[0] === 'cd' && words[1]) dir = expandPath(words[1], home, dir)
    const start = words.findIndex((word) => SEARCH_TOOLS.test(basename(word.replace(/^\\/, ''))))
    if (start < 0) return []
    const search = [basename(words[start].replace(/^\\/, '')), ...words.slice(start + 1)]
    if (!isRecursiveSearch(search)) return []
    return [{ segment: text, end, words, search, program: search[0], folders: [...new Set([cwd, dir].flatMap((from) => findSearchedFolders(search, home, from)))] }]
  })
}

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
const checkShellSecrets = (spans, context, canEdit) => {
  const { roots, home, cwd } = context
  const isNamed = spans.some(({ text }) => toPathWords(splitWords(text)).some((word) => isSecretPath(expandPath(word, home, cwd), roots)))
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
  const start = words.indexOf('git')
  if (start < 0) return null
  let index = start + 1
  let dir = null
  while (['-C', '-c'].includes(words[index])) {
    if (words[index] === '-C') dir = words[index + 1]
    index += 2
  }
  return { subcommand: words[index], args: words.slice(index + 1), dir }
}

const toTargetBranch = (refspec, current) => {
  const target = (refspec.includes(':') ? refspec.split(':').pop() : refspec).replace(/^\+/, '').replace(/^refs\/heads\//, '')
  return target === 'HEAD' || target === '@' ? current : target
}

const checkPush = (args, readBranch) => {
  if (args.some((arg) => arg === '-f' || arg.startsWith('--force') || arg.startsWith('+'))) return 'a force push is for the owner only'
  const refspecs = args.filter((arg) => !arg.startsWith('-')).slice(1)
  const needsBranch = refspecs.length === 0 || refspecs.some((refspec) => /^(HEAD|@)$/.test(refspec.split(':').pop()))
  const current = needsBranch ? readBranch() : ''
  const branches = refspecs.length > 0 ? refspecs.map((refspec) => toTargetBranch(refspec, current)) : [current]
  if (branches.some((branch) => !branch)) return 'the guard cannot read the branch of this push; name the branch, such as git push origin feature/x'
  return branches.some((branch) => PROTECTED_BRANCHES.includes(branch)) ? 'a push to a main branch is for the owner only' : null
}

const isForcedBranchDelete = (args) =>
  args.some((arg) => arg === '-D' || /^-[a-zA-Z]*d[a-zA-Z]*f|^-[a-zA-Z]*f[a-zA-Z]*d/.test(arg)) ||
  (args.some((arg) => arg === '-d' || arg === '--delete') && args.some((arg) => arg === '-f' || arg === '--force'))

// git commands that destroy work; a push reads the branch of the repo that it runs in, after `cd` or `git -C`
const checkGit = (segments, { currentBranch, home, cwd }) => {
  let dir = cwd
  for (const words of segments.map(splitWords)) {
    if (words[0] === 'cd' && words[1]) {
      dir = expandPath(words[1], home, dir)
      continue
    }
    const call = findGitCall(words)
    if (!call) continue
    const { subcommand, args } = call
    const repo = call.dir ? expandPath(call.dir, home, dir) : dir
    const pushReason = subcommand === 'push' ? checkPush(args, () => resolveLazy(currentBranch, repo)) : null
    if (pushReason) return pushReason
    if (subcommand === 'reset' && args.includes('--hard')) return 'a hard reset destroys work'
    if (subcommand === 'clean' && args.some((arg) => arg === '--force' || /^-[a-zA-Z]*f/.test(arg))) return 'a git clean destroys work'
    if (subcommand === 'branch' && isForcedBranchDelete(args)) return 'a forced branch delete destroys work'
  }
  return null
}

const isMessageCommand = (words) => {
  if (findGitCall(words)?.subcommand === 'commit') return true
  const gh = words.indexOf('gh')
  return gh >= 0 && (words[gh + 1] === 'api' || (['pr', 'issue'].includes(words[gh + 1]) && ['create', 'edit', 'comment'].includes(words[gh + 2])))
}

const findMessageFiles = (command) => [...command.matchAll(/(?:\s-F|--file|--body-file)[\s=]+(\S+)/g)].map((match) => match[1])

const checkAiCredit = (command, cwd) => {
  if (!splitSegments(command).map(splitWords).some(isMessageCommand)) return null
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
  const isTarget = (word) => pattern.test(word) || pattern.test(expandPath(word, home, cwd))
  return shell.segments.some((segment) => isWriteTo(segment, isTarget)) || shell.scripts.some((script) => isScriptWriteTo(script, isTarget, pattern))
}

const isEditOf = (call, shell, pattern) => {
  if (EDIT_TOOLS.includes(call.toolName)) return pattern.test(findFilePath(call.toolInput) ?? '')
  return Boolean(shell) && isShellWriteTo(shell, pattern, call)
}

const checkSettings = (call, shell) => (isEditOf(call, shell, SETTINGS_FILE) ? 'only the owner edits the Claude settings' : null)

const checkGuardFiles = (call, shell) => {
  if (!isEditOf(call, shell, GUARD_FILE)) return null
  return /\bguard\b/i.test(resolveLazy(call.lastUserText)) ? null : 'an edit of the guard or of the secret list needs the word "guard" in the last owner message'
}

const checkYolo = ({ toolInput, lastUserText }) => {
  const skill = String(toolInput.skill ?? toolInput.command ?? '')
  if (!/(^|[:/])yolo$/.test(skill)) return null
  return /\byolo\b/i.test(resolveLazy(lastUserText)) ? null : 'the yolo skill runs only when the last owner message holds the word yolo'
}

// a shell tool call split into the segments of its command and the scripts that it feeds to interpreters;
// a heredoc that feeds another program, such as `cat > notes.md <<EOF`, is data, and its redirect is in the segments
const toShell = (command) => {
  const { outside, scripts } = splitHeredocs(command)
  const segments = splitSegments(outside)
  return { outside, canEdit: isPlainCommand(command), segments, scripts: [...scripts.filter((script) => isInterpreter(script.program)), ...findInlineScripts(segments)] }
}

const readShellCommand = ({ toolName, toolInput }) => (SHELL_TOOLS.includes(toolName) ? String(toolInput.command ?? '') : '')

export const checkToolCall = (call) => {
  const command = readShellCommand(call)
  const shell = command ? toShell(command) : null
  const reason =
    checkSecrets(call, shell) ||
    (shell && checkGit(shell.segments, call)) ||
    (command && checkAiCredit(command, call.cwd)) ||
    checkSettings(call, shell) ||
    checkGuardFiles(call, shell) ||
    (call.toolName === 'Skill' && checkYolo(call))
  return reason || null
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

// the answer of the hook that replaces the tool input; with no permission decision, the permission rules still apply
const toHookAnswer = ({ toolInput, note }) =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: toolInput, additionalContext: note } })

const parseLine = (line) => {
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}

const joinText = (content) => {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content.filter((block) => block.type === 'text').map((block) => block.text).join('\n')
}

const isOwnerText = (entry) => entry?.type === 'user' && entry.message?.role === 'user' && !entry.isMeta

// the output of a ! command is no message of the owner
const isSystemText = (text) => /^\s*<(task-notification|system-reminder|local-command|bash-input|bash-stdout|bash-stderr)/.test(text)

const readLastUserText = (transcriptPath) => {
  if (!transcriptPath || !existsSync(transcriptPath)) return ''
  return (
    readFileSync(transcriptPath, 'utf8')
      .split('\n')
      .map(parseLine)
      .filter(isOwnerText)
      .map((entry) => joinText(entry.message.content))
      .filter((text) => text && !isSystemText(text))
      .at(-1) ?? ''
  )
}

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
      lastUserText: () => readLastUserText(input.transcript_path),
      currentBranch: (dir) => readCurrentBranch(dir),
      secretPaths: readGuardList(projectDir, home),
      denyRules: () => readDenyRules(home, projectDir),
      projectDir,
      home,
      cwd,
    }
    const reason = checkToolCall(call)
    if (!reason) {
      const edit = rewriteToolCall(call)
      if (edit) console.log(toHookAnswer(edit))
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
