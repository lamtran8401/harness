import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { checkMarkdown } from './ste-check.ts'

const words = (count: number) => Array.from({ length: count }, (_, i) => `word${i}`).join(' ')
const preview = 'word0 word1 word2 word3 word4 …'

const runCli = (content: string, ...options: string[]) => {
  const dir = mkdtempSync(join(tmpdir(), 'ste-check-'))
  const file = join(dir, 'doc.md')
  writeFileSync(file, content)
  const run = spawnSync(process.execPath, [join(import.meta.dirname, 'ste-check.ts'), ...options, file], { encoding: 'utf8' })
  rmSync(dir, { recursive: true })
  return { file, ...run }
}

test('reports a sentence of 26 words on its line, and checks each sentence of a line on its own', () => {
  assert.deepEqual(checkMarkdown(`# Title\n\n${words(26)}.`), [{ line: 3, message: `26 words: "${preview}"` }])
  assert.deepEqual(checkMarkdown(`${words(25)}. ${words(26)}.`), [{ line: 1, message: `26 words: "${preview}"` }])
})

test('counts a code span as one word', () => {
  const [finding] = checkMarkdown(`${words(25)} \`yarn jest src/a.spec.ts --runInBand\`.`)
  assert.match(finding.message, /^26 words/)
})

test('skips front matter and fenced code, and keeps the line numbers', () => {
  const text = ['---', `id: ${words(30)}`, '---', '````', '```', `${words(30)}.`, '````', `${words(26)}.`].join('\n')
  assert.deepEqual(checkMarkdown(text).map((finding) => finding.line), [8])
})

test('checks each table cell as its own sentence', () => {
  const text = ['| Name | Note |', '|---|---|', `| ${words(15)} | ${words(15)} |`, `| a | ${words(26)} |`].join('\n')
  assert.deepEqual(checkMarkdown(text).map((finding) => finding.line), [4])
})

test('flags a banned word and a banned phrase, and allows a banned word in quotes, in code or as a month', () => {
  assert.deepEqual(checkMarkdown('You _should_ run it.\nIt is important to note the cost.'), [
    { line: 1, message: 'banned: "should"' },
    { line: 2, message: 'banned: "it is important to note"' },
  ])
  assert.deepEqual(checkMarkdown('Never use "should" or `may` after 3 May 2026, but this might pass.'), [{ line: 1, message: 'banned: "might"' }])
})

test('prints each finding and the score, exits 1 below the pass mark and 0 at it, and exits 2 for a missing file', () => {
  const failing = runCli('# Doc\n\nThe check might fail.\n')
  assert.equal(failing.stdout, `${failing.file}:3: banned: "might"\n${failing.file}: 50% of 2 sentences pass. Pass mark: 80%.\n`)
  assert.equal(failing.status, 1)
  assert.equal(runCli('One.\nTwo.\nThree.\nFour.\nIt might fail.\n').status, 0)
  assert.equal(runCli('One.\nTwo.\nThree.\nFour.\nIt might fail.\n', '--min', '90').status, 1)
  const missing = spawnSync(process.execPath, [join(import.meta.dirname, 'ste-check.ts'), 'missing.md'], { encoding: 'utf8' })
  assert.equal(missing.status, 2)
})
