// Adds settings from templates to a settings file, and removes them again.
// Usage: bun merge-settings.mjs [--dry-run | --revert | --status]                  (user-settings.json into the user file in ~/.claude)
//        bun merge-settings.mjs --file <settings.json> --with <template.json>...   (only the given templates into any file)
//        bun merge-settings.mjs --revert-since <backup.json> [--with <template.json>]...  (removes what a merge added to the user file, with no record)
// A merge never removes or rewrites a value of the owner. A merge into the user file records what it added in
// ~/.claude/harness-state/settings-added.json, so that --revert removes only that, and only if the value is unchanged.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PERMISSION_LISTS = ['allow', 'ask', 'deny']

const sameValue = (left, right) => JSON.stringify(left) === JSON.stringify(right)

const mergePermissions = (current = {}, recommended = {}) => {
  const owned = new Set(PERMISSION_LISTS.flatMap((list) => current[list] ?? []))
  const merged = { ...current }
  for (const list of PERMISSION_LISTS.filter((name) => recommended[name])) {
    merged[list] = [...(current[list] ?? []), ...recommended[list].filter((rule) => !owned.has(rule))]
  }
  return merged
}

export const mergeSettings = (current, recommended) => {
  const merged = { ...current }
  for (const [key, value] of Object.entries(recommended)) {
    if (key === 'permissions') merged.permissions = mergePermissions(current.permissions, value)
    else if (key === 'env') merged.env = { ...value, ...current.env }
    else if (!(key in current)) merged[key] = value
  }
  return merged
}

export const addedRules = (current, merged) =>
  PERMISSION_LISTS.flatMap((list) => {
    const before = new Set(current.permissions?.[list] ?? [])
    return (merged.permissions?.[list] ?? []).filter((rule) => !before.has(rule)).map((rule) => `${list}: ${rule}`)
  })

// what a merge added: top-level keys, env keys and permission rules
export const describeAdded = (current, merged) => ({
  keys: Object.keys(merged).filter((key) => !['permissions', 'env'].includes(key) && !(key in current)),
  env: Object.keys(merged.env ?? {}).filter((key) => !(key in (current.env ?? {}))),
  permissions: Object.fromEntries(
    PERMISSION_LISTS.map((list) => [list, (merged.permissions?.[list] ?? []).filter((rule) => !(current.permissions?.[list] ?? []).includes(rule))]),
  ),
})

const withoutEmpty = (object) => (Object.keys(object).length > 0 ? object : undefined)

// removes what a merge added, and keeps a value that the owner changed since
export const revertSettings = (current, added, recommended) => {
  const reverted = { ...current }
  for (const key of added.keys ?? []) if (sameValue(reverted[key], recommended[key])) delete reverted[key]
  if (reverted.env) {
    const env = { ...reverted.env }
    for (const key of added.env ?? []) if (env[key] === recommended.env?.[key]) delete env[key]
    reverted.env = withoutEmpty(env)
  }
  if (reverted.permissions) {
    const permissions = { ...reverted.permissions }
    for (const list of PERMISSION_LISTS) {
      if (!permissions[list]) continue
      const drop = new Set(added.permissions?.[list] ?? [])
      permissions[list] = permissions[list].filter((rule) => !drop.has(rule))
      if (permissions[list].length === 0) delete permissions[list]
    }
    reverted.permissions = withoutEmpty(permissions)
  }
  return JSON.parse(JSON.stringify(reverted))
}

const paths = (home) => ({
  target: join(home, '.claude', 'settings.json'),
  record: join(home, '.claude', 'harness-state', 'settings-added.json'),
})

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback)

const writeJson = (file, value) => {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

const backup = (target) => {
  if (!existsSync(target)) return
  const copy = `${target}.backup-${new Date().toISOString().replace(/[:.]/g, '-')}`
  copyFileSync(target, copy)
  console.log(`backup: ${copy}`)
}

const loadRecommended = () => JSON.parse(readFileSync(new URL('./user-settings.json', import.meta.url), 'utf8'))

// a template must exist: a missing one would merge nothing and still report success
const readTemplate = (file) => {
  if (!existsSync(file)) throw new Error(`template not found: ${file}`)
  return JSON.parse(readFileSync(file, 'utf8'))
}

// the given templates, or the user template when none is given
const loadTemplate = (extras = []) => (extras.length > 0 ? extras.reduce((template, file) => mergeSettings(template, readTemplate(resolve(file))), {}) : loadRecommended())

const total = (added) => (added.keys?.length ?? 0) + (added.env?.length ?? 0) + PERMISSION_LISTS.reduce((sum, list) => sum + (added.permissions?.[list]?.length ?? 0), 0)

const merge = ({ home, dryRun, file, extras }) => {
  const { target, record } = file ? { target: resolve(file), record: null } : paths(home)
  const current = readJson(target, {})
  const merged = mergeSettings(current, loadTemplate(extras))
  const added = describeAdded(current, merged)
  addedRules(current, merged).forEach((rule) => console.log(`${dryRun ? 'would add' : 'added'} ${rule}`))
  added.keys.forEach((key) => console.log(`${dryRun ? 'would add' : 'added'} setting: ${key}`))
  added.env.forEach((key) => console.log(`${dryRun ? 'would add' : 'added'} env: ${key}`))
  if (dryRun) return console.log(`dry run: ${total(added)} changes, nothing written`)
  if (total(added) === 0) return console.log('settings: already merged, nothing to add')
  backup(target)
  writeJson(target, merged)
  if (record) {
    const earlier = readJson(record, { keys: [], env: [], permissions: {} })
    writeJson(record, {
      keys: [...new Set([...(earlier.keys ?? []), ...added.keys])],
      env: [...new Set([...(earlier.env ?? []), ...added.env])],
      permissions: Object.fromEntries(PERMISSION_LISTS.map((list) => [list, [...new Set([...(earlier.permissions?.[list] ?? []), ...added.permissions[list]])]])),
      mergedAt: new Date().toISOString(),
    })
  }
  console.log(`merged the recommended settings into ${target}`)
}

// removes what a merge added to the user file when there is no record: the entries of the recommended settings
// that the file did not hold before the merge, read from the backup that the merge saved
const revertSince = ({ home, dryRun, backupFile, extras }) => {
  const { target } = paths(home)
  if (!existsSync(backupFile)) return console.log(`settings: ${backupFile} not found, nothing removed`)
  const before = readJson(backupFile, {})
  const recommended = loadTemplate(extras)
  const added = describeAdded(before, mergeSettings(before, recommended))
  const current = readJson(target, {})
  console.log(`${dryRun ? 'would remove' : 'removing'} up to ${total(added)} entries that the backup did not hold`)
  if (dryRun) return
  backup(target)
  writeJson(target, revertSettings(current, added, recommended))
  console.log(`reverted ${target}`)
}

const revert = ({ home, dryRun }) => {
  const { target, record } = paths(home)
  if (!existsSync(record)) return console.log('settings: no record of a merge, nothing to remove')
  const added = readJson(record, {})
  const current = readJson(target, {})
  const reverted = revertSettings(current, added, loadRecommended())
  console.log(`${dryRun ? 'would remove' : 'removing'} ${total(added)} entries that the merge added`)
  if (dryRun) return
  backup(target)
  writeJson(target, reverted)
  rmSync(record)
  console.log(`reverted ${target}`)
}

const status = ({ home }) => {
  const { target, record } = paths(home)
  const current = readJson(target, {})
  const merged = mergeSettings(current, loadRecommended())
  const missing = total(describeAdded(current, merged))
  console.log(missing === 0 ? 'settings: all recommended settings present' : `settings: ${missing} recommended entries missing`)
  console.log(existsSync(record) ? `record: ${record}` : 'record: none (nothing to revert)')
  process.exitCode = missing === 0 ? 0 : 1
}

const valuesOf = (args, flag) => args.flatMap((arg, index) => (arg === flag && args[index + 1] ? [args[index + 1]] : []))

const FLAGS = ['--dry-run', '--revert', '--status', '--file', '--with', '--revert-since']

const main = () => {
  const args = process.argv.slice(2)
  const unknown = args.find((arg) => arg.startsWith('-') && !FLAGS.includes(arg))
  if (unknown) throw new Error(`unknown option ${unknown}; the options are ${FLAGS.join(', ')}`)
  if (args.includes('--file') && (args.includes('--revert') || args.includes('--status'))) throw new Error('--revert and --status work on the user file only, so leave out --file')
  const options = { home: homedir(), dryRun: args.includes('--dry-run'), file: valuesOf(args, '--file')[0], extras: valuesOf(args, '--with') }
  if (args.includes('--revert-since')) return revertSince({ ...options, backupFile: resolve(valuesOf(args, '--revert-since')[0] ?? '') })
  if (args.includes('--revert')) return revert(options)
  if (args.includes('--status')) return status(options)
  return merge(options)
}

// realpath on both sides, so a call through a symlink such as ~/.claude/harness still runs
const isMain = process.argv[1] && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url))
if (isMain) {
  try {
    main()
  } catch (error) {
    console.error(`settings: ${error instanceof Error ? error.message : error}`)
    process.exitCode = 1
  }
}
