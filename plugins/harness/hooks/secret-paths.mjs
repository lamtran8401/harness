// The secret paths of the guard: the built-in secrets, and the entries of .claude/guard.yml of the workspace.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, isAbsolute, join, resolve } from 'node:path'

const SECRET_DIRS_IN_HOME = ['.ssh/', '.aws/', '.config/gh/']
const SECRET_NAMES = ['.npmrc']
const SKIPPED_FOLDERS = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'coverage'])

export const expandPath = (path, home, cwd) => {
  const expanded = path.replace(/^(~|\$HOME|\$\{HOME\})(?=\/|$)/, home)
  return isAbsolute(expanded) ? resolve(expanded) : resolve(cwd, expanded)
}

export const isEnvFile = (name) => /^\.env(\..+)?$/.test(name) && name !== '.env.example'

export const toSecretRoots = (secretPaths, home) => [...SECRET_DIRS_IN_HOME.map((dir) => join(home, dir)), ...secretPaths]

// a root is a path, a folder that ends with /, a file name that counts in any folder, or a pattern (RegExp)
const isInside = (path, root) => {
  if (root instanceof RegExp) return root.test(path)
  if (!root.includes('/')) return basename(path) === root
  return root.endsWith('/') ? `${path}/`.startsWith(root) : path === root
}

export const isSecretPath = (path, roots) => isEnvFile(basename(path)) || SECRET_NAMES.includes(basename(path)) || roots.some((root) => isInside(path, root))

export const hasListedSecret = (folder, roots) =>
  roots.some((root) => typeof root === 'string' && root.includes('/') && root.startsWith(`${folder.replace(/\/$/, '')}/`))

// isDeep looks in each folder; without it, the walk stops after 4 folders and skips build output
const findFile = (folder, matches, isDeep, depth = 4) => {
  if ((!isDeep && depth < 0) || !existsSync(folder)) return undefined
  try {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name)
      if (!entry.isDirectory()) {
        if (matches(path, entry.name)) return path
        continue
      }
      const found = !isDeep && SKIPPED_FOLDERS.has(entry.name) ? undefined : findFile(path, matches, isDeep, depth - 1)
      if (found) return found
    }
  } catch {
    return undefined
  }
  return undefined
}

// the first secret file below the folder that a search reads: a file of a pattern, or an env file
export const findReadSecret = (folder, roots, { readsEnv, isSkipped, isDeep }) => {
  const patterns = roots.filter((root) => root instanceof RegExp)
  if (!readsEnv && patterns.length === 0) return undefined
  return findFile(folder, (path, name) => !isSkipped(name) && ((readsEnv && isEnvFile(name)) || patterns.some((pattern) => pattern.test(path))), isDeep)
}

const escapeRegExp = (text) => text.replace(/[.+^${}()|[\]\\]/g, '\\$&')

// * matches inside one folder name, ** matches across folders, ? matches one character
export const toGlobSource = (glob) => {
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
  if (!bare.includes('/')) return toPatternRoot(`(?:^|/)${toGlobSource(bare)}(?:/.*)?$`, bare, null)
  const path = expandPath(bare, home, projectDir)
  if (!/[*?]/.test(bare)) return `${path}/`
  // a pattern from ~/ or / reaches only the folders above its first glob
  const anchor = /^[~/]/.test(bare) ? path.split(/\/[^/]*[*?]/)[0] : null
  return toPatternRoot(`^${toGlobSource(path)}(?:/.*)?$`, bare, anchor)
}

const toPatternRoot = (source, entry, anchor) => Object.assign(new RegExp(source), { secretName: toSecretName(entry), anchor })

// the file or folder name by which a search can leave an entry out; null when only "any name" remains
export const toSecretName = (path) => {
  const segments = path.split('/').filter(Boolean)
  while (segments.at(-1) === '**') segments.pop()
  const name = segments.at(-1)
  return name && !/^(\*|\.|~)$/.test(name) ? name : null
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

// guard.yml needs the YAML parser of bun; with no parser the guard throws, and main blocks the call
export const readGuardList = (projectDir, home) => {
  const file = join(projectDir, '.claude', 'guard.yml')
  if (!existsSync(file)) return []
  const yaml = globalThis.Bun?.YAML
  if (!yaml) throw new Error('.claude/guard.yml needs bun 1.2.21 or later (Bun.YAML) to read it')
  let list
  try {
    list = yaml.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw new Error(`guard.yml: not valid YAML (${error instanceof Error ? error.message : error})`, { cause: error })
  }
  return parseGuardList(list, projectDir, home)
}
