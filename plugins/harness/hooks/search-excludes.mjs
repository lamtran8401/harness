// The secrets that a recursive search leaves out: their names, from the built-in list, guard.yml and the Read
// deny rules of the settings, and the edit that adds them to a grep or rg command.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandPath, toGlobSource, toSecretName } from './secret-paths.mjs'
import { findProgram } from './shell-words.mjs'

const BUILT_IN_NAMES = ['.env*', '.npmrc']
const EDITABLE_PROGRAMS = /^(grep|egrep|fgrep|rg)$/
const QUOTED_TEXT = /'[^']*'|"[^"]*"/g
const REDIRECT_START = /\s\d*[<>]|[<>]/

const isUnder = (path, folder) => `${path}/`.startsWith(`${folder.replace(/\/$/, '')}/`)

// a root of the guard list: a path, a file name, or a pattern that carries the name it can be left out by
const toExclude = (root) => {
  if (root instanceof RegExp) return { name: root.secretName, anchor: root.anchor ?? null }
  const path = root.replace(/\/$/, '')
  return { name: toSecretName(path), anchor: path.includes('/') ? path : null }
}

export const toExcludes = (roots) => [...BUILT_IN_NAMES.map((name) => ({ name, anchor: null })), ...roots.map(toExclude)].filter(({ name }) => name)

// {a,b} as one path for each choice, because neither grep nor the guard list reads braces
const expandBraces = (path) => {
  const braces = /\{([^{}]*)\}/.exec(path)
  if (!braces) return [path]
  return braces[1].split(',').flatMap((choice) => expandBraces(path.replace(braces[0], choice)))
}

// the guard list entries of a Read(...) deny rule, where // starts at the disk root and / at the project
export const toDenyEntries = (rule) => {
  const path = /^Read\((.+)\)$/.exec(rule)?.[1]
  if (!path) return []
  // a list entry covers what lies below it, so a last /** adds nothing and would leave the folder itself out
  const covered = path.replace(/(\/\*\*)+$/, '').replace(/^\//, (slash) => (path.startsWith('//') ? slash : './')).replace(/^\/\//, '/')
  // the guard list reads no [class], so each one counts as any one character; a rule for everything stays **
  return expandBraces(covered.replace(/\[[^\]/]*\]/g, '?') || '**')
}

const readDenyList = (file) => {
  if (!existsSync(file)) return []
  try {
    return JSON.parse(readFileSync(file, 'utf8')).permissions?.deny ?? []
  } catch (error) {
    throw new Error(`${file}: the guard cannot read its deny rules (${error instanceof Error ? error.message : error})`, { cause: error })
  }
}

export const readDenyRules = (home, projectDir) =>
  [join(home, '.claude', 'settings.json'), join(projectDir, '.claude', 'settings.json'), join(projectDir, '.claude', 'settings.local.json')].flatMap(readDenyList)

// a grep or rg segment of a plain command where an option at the end still counts as an option, and wins over the ones before it
export const isEditableSearch = (segment, words, program) => {
  if (!EDITABLE_PROGRAMS.test(program) || findProgram(words).name !== program) return false
  if (words[0] === 'command' && words[1]?.startsWith('-')) return false
  if (words.some((word) => word === '--' || word.startsWith('--iglob'))) return false
  return !/[<>].*\s-/.test(segment.replace(QUOTED_TEXT, 'q'))
}

// whether the one glob of a Grep call skips a file; a glob with braces, a path or a list counts as no filter
export const isSkippedByGlob = (name, glob) => {
  const body = glob?.replace(/^!/, '')
  if (!body || /[{}[\]\\/$\s,]/.test(body)) return false
  return new RegExp(`^${toGlobSource(body)}$`).test(name) === glob.startsWith('!')
}

const quote = (text) => `'${text.replaceAll("'", `'\\''`)}'`

// guard.yml reads * and ? as globs, and each other character as itself
const escapeGlob = (name) => name.replace(/[[\]{}\\]/g, '\\$&')

const toFlags = (program, names) =>
  program === 'rg' ? names.map((name) => `-g ${quote(`!${name}`)}`) : names.flatMap((name) => [`--exclude=${quote(name)}`, `--exclude-dir=${quote(name)}`])

// the names to leave out of a search of these folders
const findNames = (folders, excludes) => [
  ...new Set(excludes.filter(({ anchor }) => !anchor || folders.some((folder) => isUnder(anchor, folder))).map(({ name }) => name)),
]

// the command with the flags in each search, before its redirects, and the names that the flags leave out
export const addExcludes = (command, searches, excludes) => {
  const names = new Set()
  const edited = [...searches].reverse().reduce((text, { segment, end, program, folders }) => {
    const found = findNames(folders, excludes)
    for (const name of found) names.add(name)
    const globs = found.map((name) => (BUILT_IN_NAMES.includes(name) ? name : escapeGlob(name)))
    const redirect = segment.replace(QUOTED_TEXT, (quoted) => 'q'.repeat(quoted.length)).search(REDIRECT_START)
    const at = redirect < 0 ? end : end - segment.length + redirect
    return `${text.slice(0, at)} ${toFlags(program, globs).join(' ')}${text.slice(at)}`
  }, command)
  return { command: edited, names: [...names] }
}
