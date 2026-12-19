import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addedRules, mergeSettings } from './merge-settings.mjs'

const recommended = {
  attribution: { commit: '', pr: '' },
  env: { DEPTH: '1' },
  permissions: { allow: ['Bash(git status *)'], deny: ['Read(**/.env)'] },
}

test('keeps each value and each rule that the owner set, and adds only the missing ones', () => {
  const current = {
    model: 'opus',
    env: { DEPTH: '3' },
    permissions: { allow: ['Bash(ls *)', 'Bash(git status *)'], ask: ['Bash(docker *)'] },
  }
  assert.deepEqual(mergeSettings(current, recommended), {
    model: 'opus',
    attribution: { commit: '', pr: '' },
    env: { DEPTH: '3' },
    permissions: { allow: ['Bash(ls *)', 'Bash(git status *)'], ask: ['Bash(docker *)'], deny: ['Read(**/.env)'] },
  })
})

test('never adds a rule that the owner already has in another list', () => {
  const current = { permissions: { ask: ['Read(**/.env)'] } }
  assert.deepEqual(mergeSettings(current, recommended).permissions, { ask: ['Read(**/.env)'], allow: ['Bash(git status *)'], deny: [] })
})

test('lists each permission rule that the merge adds, so the owner sees what can now ask or deny', () => {
  const current = { permissions: { allow: ['Bash(git push origin *)'] } }
  const added = { permissions: { allow: ['Bash(git status *)'], ask: ['Bash(git push *)'] } }
  assert.deepEqual(addedRules(current, mergeSettings(current, added)), ['allow: Bash(git status *)', 'ask: Bash(git push *)'])
})
