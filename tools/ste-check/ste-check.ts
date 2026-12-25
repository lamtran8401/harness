import { readFileSync } from 'node:fs'

export type Finding = { line: number; message: string }
type Sentence = { line: number; findings: Finding[] }

const MAX_WORDS = 25
const DEFAULT_PASS_MARK = 80
const WORD_EDGE = '(?<![\\p{L}\\p{N}])'
const WORD_END = '(?![\\p{L}\\p{N}])'
const BANNED = [
  'it is important to note',
  'etc\\.',
  '(?:should|might|very|really|extremely|robust|seamless|seamlessly)',
  // "may" as a verb, not the month in a date such as "3 May 2026"
  '(?<!\\d\\s)may(?!\\s\\d)',
].map((word) => new RegExp(`${WORD_EDGE}${word}${word.endsWith('.') ? '' : WORD_END}`, 'giu'))

// a code span becomes one token with no space, so it counts as one word and comes back as written in a preview
const stripMarkdown = (text: string) => {
  const spans: string[] = []
  const stripped = text
    .replace(/<!--.*?-->/g, ' ')
    .replace(/`[^`]*`/g, (span) => `\u0001${spans.push(span) - 1}\u0001`)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+)/, '')
    .replace(/\*\*|__/g, '')
    .replace(/\b(e\.g|i\.e)\./gi, '$1')
  const restore = (part: string) => part.replace(/\u0001(\d+)\u0001/g, (_, index) => spans[Number(index)])
  return { stripped, restore }
}

const withoutQuotes = (text: string) => text.replace(/"[^"]*"|“[^”]*”/g, 'QUOTE')

const wordsOf = (sentence: string) => sentence.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word))

const checkSentence = (sentence: string, line: number, restore: (part: string) => string): Sentence => {
  const words = wordsOf(sentence)
  const long = words.length > MAX_WORDS ? [{ line, message: `${words.length} words: "${restore(words.slice(0, 5).join(' '))} …"` }] : []
  const banned = BANNED.flatMap((pattern) => withoutQuotes(sentence).match(pattern) ?? []).map((word) => ({
    line,
    message: `banned: "${word.toLowerCase()}"`,
  }))
  return { line, findings: [...long, ...banned] }
}

const checkUnit = (unit: string, line: number): Sentence[] => {
  const { stripped, restore } = stripMarkdown(unit)
  return stripped
    .split(/(?<=[.!?]["”')\]]?)\s+/)
    .filter((sentence) => wordsOf(sentence).length > 0)
    .map((sentence) => checkSentence(sentence, line, restore))
}

const tableCells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)

// of the front matter only the description is prose; a fence closes only on its own marker or a longer one
const checkSentences = (markdown: string): Sentence[] => {
  const lines = markdown.split(/\r?\n/)
  const frontMatterEnd = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  let fence = ''
  return lines.flatMap((text, index) => {
    if (index <= frontMatterEnd) {
      const description = text.match(/^description:\s*(.+)$/)?.[1]
      return description ? checkUnit(description, index + 1) : []
    }
    const marker = text.match(/^\s*(`{3,}|~{3,})/)?.[1]
    if (marker && !fence) {
      fence = marker
      return []
    }
    if (fence) {
      if (marker?.startsWith(fence)) fence = ''
      return []
    }
    const line = index + 1
    if (text.trim().startsWith('|')) return tableCells(text).flatMap((cell) => checkUnit(cell, line))
    return checkUnit(text, line)
  })
}

export const checkMarkdown = (markdown: string): Finding[] => checkSentences(markdown).flatMap((sentence) => sentence.findings)

export const scoreMarkdown = (markdown: string) => {
  const sentences = checkSentences(markdown)
  return { sentences: sentences.length, passed: sentences.filter((sentence) => sentence.findings.length === 0).length }
}

const percentPassed = ({ sentences, passed }: { sentences: number; passed: number }) => Math.floor((passed * 100) / sentences)

const parseArgs = (args: string[]) => {
  const minIndex = args.indexOf('--min')
  if (minIndex < 0) return { passMark: DEFAULT_PASS_MARK, files: args }
  return { passMark: Number(args[minIndex + 1]), files: args.filter((_, index) => index !== minIndex && index !== minIndex + 1) }
}

const reportFile = (file: string, passMark: number) => {
  const markdown = readFileSync(file, 'utf8')
  checkMarkdown(markdown).forEach(({ line, message }) => console.log(`${file}:${line}: ${message}`))
  const score = scoreMarkdown(markdown)
  if (score.sentences === 0) {
    console.log(`${file}: no sentence found, so nothing was checked.`)
    return false
  }
  const percent = percentPassed(score)
  console.log(`${file}: ${percent}% of ${score.sentences} sentences pass. Pass mark: ${passMark}%.`)
  return percent >= passMark
}

const main = (args: string[]) => {
  const { passMark, files } = parseArgs(args)
  if (files.length === 0 || Number.isNaN(passMark)) {
    console.error('Usage: ste-check [--min <percent>] <file.md>...')
    return 2
  }
  try {
    const results = files.map((file) => reportFile(file, passMark))
    return results.every(Boolean) ? 0 : 1
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    return 2
  }
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2))
