// Whether a script that is not a shell script, such as Python or JavaScript, writes a file that a pattern names.
// It reads text only: a path built at run time passes; the guard catches mistakes, not a hostile model.

// a call that can change a file
const WRITE_CALL = /writeFile|appendFile|(?<!std(out|err))\.write\(|write_text|write_bytes|\bopen\([^)]*,\s*['"][wax+]|unlink|rmSync|rename|os\.remove|shutil\.|truncate|Bun\.write/
// a call whose first argument is the path that it changes
const PATH_CALL = 'open|Path|writeFile\\w*|appendFile\\w*|unlink\\w*|rmSync|rename\\w*|remove|truncate\\w*|copy\\w*|move|Bun\\.write'

// the variables that a line assigns a text that names the file, such as `p = '.claude/guard.yml'`
const findPathHolders = (lines, pattern) =>
  lines.flatMap((line) => {
    const assignment = line.match(/^\s*(?:const|let|var)?\s*(\w+)\s*=(.*)$/)
    return assignment && pattern.test(assignment[2]) ? [assignment[1]] : []
  })

// a line writes the file when it holds a write call and names the file, or passes a holder as the path of a call
export const isCodeWriteTo = (body, pattern) => {
  const lines = body.split('\n')
  const holders = findPathHolders(lines, pattern).map((name) => new RegExp(`(${PATH_CALL})\\(\\s*${name}\\b`))
  return lines.some((line) => WRITE_CALL.test(line) && (pattern.test(line) || holders.some((holder) => holder.test(line))))
}
