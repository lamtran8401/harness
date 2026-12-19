// Adds the recommended user settings to ~/.claude/settings.json. It never removes or rewrites a value of the owner,
// but an added ask or deny rule can cover an allow rule of the owner, so it lists each rule that it adds.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PERMISSION_LISTS = ['allow', 'ask', 'deny']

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

const main = () => {
  const target = join(homedir(), '.claude', 'settings.json')
  const recommended = JSON.parse(readFileSync(new URL('./user-settings.json', import.meta.url), 'utf8'))
  const current = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {}
  if (existsSync(target)) {
    const backup = `${target}.backup-${new Date().toISOString().replace(/[:.]/g, '-')}`
    copyFileSync(target, backup)
    console.log(`backup: ${backup}`)
  }
  const merged = mergeSettings(current, recommended)
  writeFileSync(target, `${JSON.stringify(merged, null, 2)}\n`)
  addedRules(current, merged).forEach((rule) => console.log(`added ${rule}`))
  console.log(`merged the recommended settings into ${target}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
