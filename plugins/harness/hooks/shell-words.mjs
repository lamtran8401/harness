// Text parsing of a shell command for the guard: segments, words, heredocs and inline scripts.
// It reads text only, so a shell can always hide a path from it: the guard catches mistakes, not a hostile model.
import { basename } from 'node:path'

const INTERPRETERS = /^(python3?|node|bun|deno|ruby|perl|sh|bash|zsh|dash)$/
const SHELLS = /^(sh|bash|zsh|dash)$/
// words before the program: shell keywords, and wrappers that run the program after them
const PREFIXES = new Set(['then', 'do', 'else', 'elif', '{', '!', 'env', 'sudo', 'command', 'exec', 'nohup', 'time', 'timeout', 'nice', 'xargs'])
// the head of a heredoc, its body, and its end tag, which `<<-` lets start with tabs
const HEREDOC = /(<<-?\s*(['"]?)([\w.-]+)\2[^\n]*)\n([\s\S]*?)\n[ \t]*\3(?=\n|$)/g
const INLINE_FLAG = /^(-[a-zA-Z]*[ce]|--eval|eval)$/

export const isInterpreter = (name) => INTERPRETERS.test(name)

export const isShell = (name) => SHELLS.test(name)

// a comment, or quoted text that reads in one way: no escaped quote, and no command substitution. One pass from
// the left, so a quote in a comment opens nothing, and a # in quotes opens no comment.
const PLAIN_TEXT = /(?<![^\s;&|])#[^\n]*|'[^']*'|"(?:[^"\\`$]|\\[^"\\]|\\\\|\$(?!\())*"/g
// an escape, a quote with no end, a subshell, a substitution, a heredoc or $'...'
const UNCERTAIN_TEXT = /['"\\`()]|<<|\$ Q /

// whether the segments and words of the command are certain, so that the guard can edit it
export const isPlainCommand = (command) => !UNCERTAIN_TEXT.test(command.replace(PLAIN_TEXT, (text) => (text.startsWith('#') ? '' : ' Q ')))

// splits on ; & | and new lines that sit outside quotes; a # that starts a word outside quotes opens a comment,
// which ends with the line. Each segment comes with the index in the command where its text ends.
export const splitSegmentSpans = (command) => {
  const spans = [{ text: '', end: 0 }]
  let quote = ''
  let isComment = false
  let previous = '\n'
  let position = 0
  for (const char of command) {
    position += char.length
    if (isComment) isComment = char !== '\n'
    else if (quote) quote = char === quote ? '' : quote
    else if (char === '#' && /[\s;&|]/.test(previous)) isComment = true
    else if (char === '"' || char === "'") quote = char
    previous = char
    if (isComment) continue
    if (!quote && ';&|\n'.includes(char)) {
      spans.push({ text: '', end: position })
      continue
    }
    const span = spans.at(-1)
    span.text += char
    if (!/\s/.test(char)) span.end = position
  }
  return spans.map(({ text, end }) => ({ text: text.trim(), end })).filter(({ text }) => text)
}

export const splitSegments = (command) => splitSegmentSpans(command).map(({ text }) => text)

export const splitWords = (segment) => segment.match(/"[^"]*"|'[^']*'|[^\s<>()]+/g)?.map((word) => word.replace(/^["']|["']$/g, '')) ?? []

// the program of a segment past keywords, wrappers, their options and variable assignments, by its name with no folder
export const findProgram = (words) => {
  let index = 0
  const isPrefix = (word) => /^\w+=/.test(word) || PREFIXES.has(basename(word)) || /^-/.test(word) || /^\d+(\.\d+)?[smhd]?$/.test(word)
  while (index < words.length && isPrefix(words[index])) index += 1
  return { name: basename(words[index] ?? ''), args: words.slice(index + 1) }
}

// cuts each heredoc body out of the command, and keeps it with the program that reads it
export const splitHeredocs = (command) => {
  const scripts = []
  const outside = command.replace(HEREDOC, (_match, head, _quote, _tag, body, offset) => {
    const lineStart = command.lastIndexOf('\n', offset - 1) + 1
    const feeder = splitSegments(command.slice(lineStart, offset) + head).at(-1) ?? ''
    scripts.push({ program: findProgram(splitWords(feeder)).name, body })
    return head
  })
  return { outside, scripts }
}

// the code of `python3 -c`, `node -e`, `perl -pi -e` and the like, with the program that runs it
export const findInlineScripts = (segments) =>
  segments.flatMap((segment) => {
    const { name, args } = findProgram(splitWords(segment))
    if (name === 'eval') return [{ program: 'sh', body: args.join(' ') }]
    if (!isInterpreter(name)) return []
    const index = args.findIndex((arg) => INLINE_FLAG.test(arg))
    return index >= 0 && args[index + 1] ? [{ program: name, body: args[index + 1] }] : []
  })
