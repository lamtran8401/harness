// The git commands that throw away work that no commit holds. The code below a frame is not committed during a build.
import { statSync } from 'node:fs'
import { resolve } from 'node:path'

const hasFlag = (args, letters, ...names) => args.some((arg) => names.includes(arg) || new RegExp(`^-[a-zA-Z]*[${letters}]`).test(arg))

const readStat = (path, dir) => statSync(resolve(dir, path), { throwIfNoEntry: false })

const isWholeFolder = (path, dir) => /^:|[*?[{]|(^|\/)\.{0,2}$/.test(path) || Boolean(readStat(path, dir)?.isDirectory())

// the paths whose uncommitted changes the call throws away; a call that gets its paths from a pipe or a file counts as '.'
const findLostPaths = ({ subcommand, args, dir }) => {
  const end = args.indexOf('--')
  const options = end < 0 ? args : args.slice(0, end)
  const afterDashes = end < 0 ? [] : args.slice(end + 1)
  const plain = options.filter((arg, index) => !arg.startsWith('-') && !/^(-s|--source)$/.test(options[index - 1] ?? ''))
  const orAll = (paths) => (paths.length > 0 ? paths : ['.'])
  if (options.some((arg) => arg.startsWith('--pathspec-from-file'))) return ['.']
  if (subcommand === 'restore') {
    const isStagedOnly = hasFlag(options, 'S', '--staged') && !hasFlag(options, 'W', '--worktree')
    return isStagedOnly ? [] : orAll([...plain, ...afterDashes])
  }
  if (subcommand === 'rm') return hasFlag(options, 'f', '--force') && !options.includes('--cached') ? orAll([...plain, ...afterDashes]) : []
  if (subcommand !== 'checkout' || hasFlag(options, 'bB', '--orphan')) return []
  if (end >= 0) return orAll(afterDashes)
  // with no `--`, the first word is a branch or a commit, unless a file has that name
  return plain.filter((word, index) => index > 0 || readStat(word, dir))
}

// why the call loses work in bulk, or null
export const findLossReason = (call) => {
  const { subcommand, args, dir } = call
  if (subcommand === 'reset' && args.some((arg) => arg === '--hard' || arg === '--merge')) return 'a hard reset destroys work'
  if (subcommand === 'clean' && hasFlag(args, 'f', '--force')) return 'a git clean destroys work'
  if (subcommand === 'branch' && (hasFlag(args, 'D') || (hasFlag(args, 'd', '--delete') && hasFlag(args, 'f', '--force')))) return 'a forced branch delete destroys work'
  if (subcommand === 'stash' && ['drop', 'clear'].includes(args[0])) return 'a deleted stash is lost'
  if (subcommand === 'worktree' && args[0] === 'remove' && hasFlag(args, 'f', '--force')) return 'a forced worktree remove destroys work'
  if (['checkout', 'switch'].includes(subcommand) && hasFlag(args, 'f', '--force', '--discard-changes')) return 'a forced switch throws away uncommitted work'
  const folder = findLostPaths(call).find((path) => isWholeFolder(path, dir))
  return folder === undefined ? null : `it throws away each uncommitted change in ${folder}; undo your own change with an edit`
}

export const findLostFiles = (call) => findLostPaths(call).filter((path) => !isWholeFolder(path, call.dir))
