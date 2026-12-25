import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

const SKILLS = join(import.meta.dirname, '../../plugins/harness/skills')

// `claude plugin validate` accepts a colon that breaks the YAML, and Claude Code then loads the skill with no description
test('the agent can read when to use each skill', () => {
  for (const name of readdirSync(SKILLS)) {
    const [, frontmatter] = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf8').split(/^---$/m)
    const { description } = Bun.YAML.parse(frontmatter)
    assert.match(description, /Use when .+ Not /s, name)
  }
})
