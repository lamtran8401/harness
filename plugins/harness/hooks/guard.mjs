// PreToolUse guard: blocks a tool call that reads a secret, destroys git work, credits an AI tool, edits the
// Claude settings or the guard, or runs the yolo skill without the owner's word. Exit 2 blocks the call.
// It guards against mistakes, not against a hostile model: a shell can always hide a path from a text check.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SECRET_DIRS_IN_HOME = ['.ssh/', '.aws/', '.config/gh/']
const SECRET_NAMES = ['.npmrc']
const PROTECTED_BRANCHES = ['main', 'master', 'develop']
const AI_CREDIT = /(^|["'\n])\s*(co-authored-by:|generated with\b|🤖)|claude\.ai\/code/im
const SETTINGS_FILE = /\.claude\/settings(\.local)?\.json/
const GUARD_FILE = /(\.claude\/guard\.yml|plugins\/harness\/hooks\/[^/\s"']+)$/
// the same files anywhere in a script body, which names a path inside quotes or a call
const GUARD_FILE_IN_SCRIPT = /\.claude\/guard\.yml|plugins\/harness\/hooks\//
// a script body that can change a file; a script that only reads or runs the guard stays allowed
const WRITES_IN_SCRIPT = /writeFile|appendFile|\.write\(|\bopen\([^)]*['"][wa+]|\bunlink|\brename|\b(rm|mv|cp|tee)\b|\bsed\s+-i|>/
const SKIPPED_FOLDERS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage'])
const SEARCH_TOOLS = /^(grep|egrep|rg|ag|ack)$/
const VALUE_OPTIONS = new Set(['-A', '-B', '-C', '-e', '-f', '-m', '-t', '-T', '-g', '-M', '-j', '-d', '--type', '--type-not', '--glob', '--max-depth'])
const INTERPRETERS = /^(python3?|node|bun|ruby|perl|sh|bash|zsh)$/

const valueOf = (input) => (typeof input === 'function' ? input() : input)

const expandPath = (path, home, cwd) => {
  const expanded = path.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, home)
  return isAbsolute(expanded) ? resolve(expanded) : resolve(cwd, expanded)
}

const isEnvFile = (name) => /^\.env(\..+)?$/.test(name) && name !== '.env.example'

const builtInRoots = (home) => SECRET_DIRS_IN_HOME.map((dir) => join(home, dir))

const secretRoots = (secretPaths, home) => [...builtInRoots(home), ...secretPaths]

// a root is a path, a folder that ends with /, a file name that counts in any folder, or a pattern (RegExp)
const isInside = (path, root) => {
  if (root instanceof RegExp) return root.test(path)
  if (!root.includes('/')) return basename(path) === root
  return root.endsWith('/') ? `${path}/`.startsWith(root) : path === root
}

const isSecretPath = (path, roots) => isEnvFile(basename(path)) || SECRET_NAMES.includes(basename(path)) || roots.some((root) => isInside(path, root))

const holdsListedSecret = (folder, roots) =>
  roots.some((root) => typeof root === 'string' && root.includes('/') && root.startsWith(`${folder.replace(/\/$/, '')}/`))

const hasFileWhere = (folder, matches, depth = 4) => {
  if (depth < 0 || !existsSync(folder)) return false
  try {
    return readdirSync(folder, { withFileTypes: true }).some((entry) =>
      entry.isDirectory() ? !SKIPPED_FOLDERS.has(entry.name) && hasFileWhere(join(folder, entry.name), matches, depth - 1) : matches(join(folder, entry.name), entry.name),
    )
  } catch {
    return false
  }
}

const hasEnvFile = (folder) => hasFileWhere(folder, (_path, name) => isEnvFile(name))

// a pattern can match a file below the folder, so look at the files that the folder holds
const holdsPatternSecret = (folder, roots) => {
  const patterns = roots.filter((root) => root instanceof RegExp)
  return patterns.length > 0 && hasFileWhere(folder, (path) => patterns.some((pattern) => pattern.test(path)))
}

const escapeRegExp = (text) => text.replace(/[.+^${}()|[\]\\]/g, '\\$&')

// * matches inside one folder name, ** matches across folders, ? matches one character
const globSource = (glob) => {
  let source = ''
  for (let index = 0; index < glob.length; index += 1) {
    if (glob.startsWith('**/', index)) {
      source += '(?:.*/)?'
      index += 2
    } else if (glob.startsWith('**', index)) {
      source += '.*'
      index += 1
    } else if (glob[index] === '*') source += '[^/]*'
    else if (glob[index] === '?') source += '[^/]'
    else source += escapeRegExp(glob[index])
  }
  return source
}

// one entry of guard.yml, as in .gitignore: a name with no / counts in any folder, an entry with a / counts from the
// workspace root or from ~/, and *, ** and ? are globs. Each entry also covers what lies below it.
const toRoot = (entry, projectDir, home) => {
  const bare = entry.replace(/\/+$/, '')
  if (!bare.includes('/')) return new RegExp(`(?:^|/)${globSource(bare)}(?:/.*)?$`)
  const path = expandPath(bare, home, projectDir)
  return /[*?]/.test(bare) ? new RegExp(`^${globSource(path)}(?:/.*)?$`) : `${path}/`
}

// guard.yml is a list of entries; an empty file or a file of comments blocks nothing more
export const parseGuardList = (list, projectDir, home) => {
  if (list === null) return []
  if (!Array.isArray(list)) throw new Error('guard.yml: the file must be a list, one entry on each line that starts with "- "')
  return list.map((entry, index) => {
    if (typeof entry !== 'string' || !entry.trim()) throw new Error(`guard.yml: entry ${index + 1} must be a text that is not empty`)
    return toRoot(entry.trim(), projectDir, home)
  })
}

// cuts the body of each heredoc out of the command, so a script that only mentions a path does not count as a use of it
const splitHeredocs = (command) => {
  const bodies = []
  const outside = command.replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*)\n([\s\S]*?)\n\3(?=\n|$)/g, (_, head, _quote, _tag, body) => {
    bodies.push(body)
    return head
  })
  return { outside, bodies }
}

// splits on ; & | and new lines that sit outside quotes
const segmentsOf = (command) => {
  const segments = ['']
  let quote = ''
  for (const char of command) {
    if (quote) quote = char === quote ? '' : quote
    else if (char === '"' || char === "'") quote = char
    else if (';&|\n'.includes(char)) {
      segments.push('')
      continue
    }
    segments[segments.length - 1] += char
  }
  return segments.map((segment) => segment.trim()).filter(Boolean)
}

const wordsOf = (segment) => segment.match(/"[^"]*"|'[^']*'|[^\s<>()]+/g)?.map((word) => word.replace(/^["']|["']$/g, '')) ?? []

const pathWords = (words) => words.filter((word) => !word.startsWith('-') && /[./~]|^\$/.test(word))

const searchedFolders = (words, home, cwd) => {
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

const isRecursiveSearch = (words) =>
  /^(rg|ag|ack)$/.test(words[0]) || words.slice(1).some((word) => /^-[a-zA-Z]*[rR]/.test(word) || word === '--recursive')

const readsHiddenFiles = (words) => words[0] !== 'rg' || words.some((word) => word === '--hidden' || /^-u{2,}/.test(word))

const filePathOf = (toolInput) => toolInput.file_path ?? toolInput.notebook_path

const subfolderReason = (folder) => `it searches ${folder}, which holds a secret; search a subfolder that holds none`

const checkSecrets = ({ toolName, toolInput, secretPaths, home, cwd }, segments) => {
  const roots = secretRoots(secretPaths, home)
  const isSecret = (path) => isSecretPath(path, roots)
  if (['Read', 'Edit', 'Write', 'NotebookEdit'].includes(toolName) && filePathOf(toolInput)) {
    return isSecret(expandPath(filePathOf(toolInput), home, cwd)) ? 'it reads or writes a secret file' : null
  }
  if (toolName === 'Grep') {
    const folder = expandPath(toolInput.path ?? cwd, home, cwd)
    if (isSecret(folder)) return 'it searches a secret file'
    return holdsListedSecret(folder, roots) || holdsPatternSecret(folder, roots) ? subfolderReason(folder) : null
  }
  if (toolName !== 'Bash') return null
  for (const words of segments.map(wordsOf)) {
    if (pathWords(words).some((word) => isSecret(expandPath(word, home, cwd)))) return 'the command names a secret file'
    const start = words.findIndex((word) => SEARCH_TOOLS.test(word))
    if (start < 0 || !isRecursiveSearch(words.slice(start))) continue
    const search = words.slice(start)
    const folder = searchedFolders(search, home, cwd).find(
      (path) => holdsListedSecret(path, roots) || holdsPatternSecret(path, roots) || (readsHiddenFiles(search) && hasEnvFile(path)),
    )
    if (folder) return subfolderReason(folder)
  }
  return null
}

const gitCall = (words) => {
  const start = words.indexOf('git')
  if (start < 0) return null
  let index = start + 1
  while (['-C', '-c'].includes(words[index])) index += 2
  return { subcommand: words[index], args: words.slice(index + 1) }
}

const targetBranch = (refspec) => (refspec.includes(':') ? refspec.split(':').pop() : refspec).replace(/^\+/, '').replace(/^refs\/heads\//, '')

const checkPush = (args, currentBranch) => {
  if (args.some((arg) => arg === '-f' || arg.startsWith('--force') || arg.startsWith('+'))) return 'a force push is for the owner only'
  const refspecs = args.filter((arg) => !arg.startsWith('-')).slice(1)
  const branches = refspecs.length > 0 ? refspecs.map(targetBranch) : [valueOf(currentBranch)]
  return branches.some((branch) => PROTECTED_BRANCHES.includes(branch)) ? 'a push to a main branch is for the owner only' : null
}

const checkGit = (segments, currentBranch) => {
  for (const call of segments.map(wordsOf).map(gitCall).filter(Boolean)) {
    const { subcommand, args } = call
    const has = (...flags) => args.some((arg) => flags.includes(arg))
    if (subcommand === 'push') {
      const reason = checkPush(args, currentBranch)
      if (reason) return reason
    }
    if (subcommand === 'reset' && has('--hard')) return 'a hard reset destroys work'
    if (subcommand === 'clean' && args.some((arg) => arg === '--force' || /^-[a-zA-Z]*f/.test(arg))) return 'a git clean destroys work'
    if (subcommand === 'branch' && (has('-D') || (has('-d', '--delete') && has('-f', '--force')))) return 'a forced branch delete destroys work'
  }
  return null
}

const isMessageCommand = (words) => {
  const git = gitCall(words)
  if (git?.subcommand === 'commit') return true
  const gh = words.indexOf('gh')
  return gh >= 0 && (words[gh + 1] === 'api' || (['pr', 'issue'].includes(words[gh + 1]) && ['create', 'edit', 'comment'].includes(words[gh + 2])))
}

const messageFiles = (command) => [...command.matchAll(/(?:\s-F|--file|--body-file)[\s=]+(\S+)/g)].map((match) => match[1])

const checkAiCredit = (command, segments, cwd) => {
  if (!segments.map(wordsOf).some(isMessageCommand)) return null
  const files = messageFiles(command).map((file) => resolve(cwd, file)).filter(existsSync)
  const text = [command, ...files.map((file) => readFileSync(file, 'utf8'))].join('\n')
  return AI_CREDIT.test(text) ? 'the message holds an AI credit, which no commit or pull request carries' : null
}

const writesTo = (outside, target) => {
  const path = `["']?[^\\s"']*${target.source}`
  return new RegExp(`(>{1,2}|\\btee\\b(\\s+-a)?)\\s*${path}|\\bsed\\s+-i[^\\n;&|]*${path}|\\b(mv|cp|rm)\\b[^\\n;&|]*${path}`).test(outside)
}

const runsScriptOn = (outside, bodies, matches) =>
  bodies.some(matches) && segmentsOf(outside).some((segment) => INTERPRETERS.test(wordsOf(segment)[0] ?? '') && segment.includes('<<'))

const checkSettings = ({ toolName, toolInput }, outside, bodies) => {
  const reason = 'only the owner edits the Claude settings'
  if (['Edit', 'Write', 'NotebookEdit'].includes(toolName)) return SETTINGS_FILE.test(filePathOf(toolInput) ?? '') ? reason : null
  if (toolName !== 'Bash') return null
  return writesTo(outside, SETTINGS_FILE) || runsScriptOn(outside, bodies, (body) => SETTINGS_FILE.test(body)) ? reason : null
}

const checkGuardFiles = ({ toolName, toolInput, lastUserText }, outside, bodies) => {
  const editsGuard = ['Edit', 'Write', 'NotebookEdit'].includes(toolName)
    ? GUARD_FILE.test(filePathOf(toolInput) ?? '')
    : toolName === 'Bash' && (writesTo(outside, GUARD_FILE) || runsScriptOn(outside, bodies, (body) => GUARD_FILE_IN_SCRIPT.test(body) && WRITES_IN_SCRIPT.test(body)))
  if (!editsGuard) return null
  return /\bguard\b/i.test(valueOf(lastUserText)) ? null : 'an edit of the guard or of the secret list needs the word "guard" in the last owner message'
}

const checkYolo = ({ toolInput, lastUserText }) => {
  const skill = String(toolInput.skill ?? toolInput.command ?? '')
  if (!/(^|[:/])yolo$/.test(skill)) return null
  return /\byolo\b/i.test(valueOf(lastUserText)) ? null : 'the yolo skill runs only when the last owner message holds the word yolo'
}

export const checkToolCall = (call) => {
  const command = call.toolName === 'Bash' ? String(call.toolInput.command ?? '') : ''
  const { outside, bodies } = splitHeredocs(command)
  const segments = segmentsOf(outside)
  const reason =
    checkSecrets(call, segments) ||
    (command && checkGit(segments, call.currentBranch)) ||
    (command && checkAiCredit(command, segmentsOf(command), call.cwd)) ||
    checkSettings(call, outside, bodies) ||
    checkGuardFiles(call, outside, bodies) ||
    (call.toolName === 'Skill' && checkYolo(call))
  return reason || null
}

// guard.yml needs the YAML parser of bun; with no parser the guard throws, and main blocks the call
const readGuardList = (projectDir, home) => {
  const file = join(projectDir, '.claude', 'guard.yml')
  if (!existsSync(file)) return []
  const yaml = globalThis.Bun?.YAML
  if (!yaml) throw new Error('.claude/guard.yml needs bun 1.5 or later (Bun.YAML) to read it')
  const text = readFileSync(file, 'utf8')
  let list
  try {
    list = yaml.parse(text)
  } catch (error) {
    throw new Error(`guard.yml: not valid YAML (${error instanceof Error ? error.message : error})`, { cause: error })
  }
  return parseGuardList(list, projectDir, home)
}

const parseLine = (line) => {
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}

const textOf = (content) =>
  typeof content === 'string' ? content : Array.isArray(content) ? content.filter((block) => block.type === 'text').map((block) => block.text).join('\n') : ''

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
      .map((entry) => textOf(entry.message.content))
      .filter((text) => text && !isSystemText(text))
      .at(-1) ?? ''
  )
}

const readCurrentBranch = (cwd) => {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return ''
  }
}

const main = (stdin) => {
  try {
    const input = JSON.parse(stdin)
    const home = homedir()
    const cwd = input.cwd ?? process.cwd()
    const guardList = readGuardList(process.env.CLAUDE_PROJECT_DIR ?? cwd, home)
    const reason = checkToolCall({
      toolName: input.tool_name,
      toolInput: input.tool_input ?? {},
      lastUserText: () => readLastUserText(input.transcript_path),
      currentBranch: () => readCurrentBranch(cwd),
      secretPaths: guardList,
      home,
      cwd,
    })
    if (!reason) return 0
    console.error(`Blocked by the harness guard: ${reason}. Ask the owner, or let the owner run it with "!".`)
    return 2
  } catch (error) {
    console.error(`Blocked: the harness guard failed (${error instanceof Error ? error.message : error}). Tell the owner.`)
    return 2
  }
}

// realpath on both sides, so a call through a symlink still runs the guard and never skips it
if (process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))) process.exitCode = main(readFileSync(0, 'utf8'))
