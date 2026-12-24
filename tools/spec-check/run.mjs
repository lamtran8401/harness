// Compares the acceptance criteria of a spec with the test reports: each criterion must name a test, and each named test must pass.
// Usage: node run.mjs <spec.md> <report.json>...   A report comes from `vitest run --reporter=json --outputFile=<file>` or `jest --json --outputFile=<file>`.
import { readFileSync } from 'node:fs'

const stop = (reason) => {
  console.error(reason)
  process.exit(2)
}

// the names stand in backticks after "Test:", so that code in the text of a criterion is no test
const readTestNames = (criterion) => [...criterion.matchAll(/^\s+Tests?: (.+)$/gm)].flatMap(([, names]) => [...names.matchAll(/`([^`]+)`/g)].map((match) => match[1]))

const readCriteria = (specPath) => {
  const part = readFileSync(specPath, 'utf8').split(/^## /m).find((text) => text.startsWith('Acceptance criteria'))
  const criteria = part?.split(/^(?=\d+\. )/m).slice(1) ?? []
  if (criteria.length === 0) stop(`No numbered line under "## Acceptance criteria" in ${specPath}.`)
  return criteria.map((text) => ({ title: text.split('\n')[0], tests: readTestNames(text), proof: text.match(/^\s+Proof: (.+)$/m)?.[1] }))
}

const readResults = (reportPath) => JSON.parse(readFileSync(reportPath, 'utf8')).testResults.flatMap((file) => file.assertionResults)

// two tests can have one title, so a title is green only when all of them pass
const isGreen = (results, name) => {
  const named = results.filter((result) => result.title === name)
  return named.length > 0 && named.every((result) => result.status === 'passed')
}

const [specPath, ...reportPaths] = process.argv.slice(2)
if (reportPaths.length === 0) stop('Usage: node run.mjs <spec.md> <report.json>...')
const results = reportPaths.flatMap(readResults)
const counts = { proved: 0, 'by hand': 0, 'NOT GREEN': 0, 'NO TEST': 0 }
for (const { title, tests, proof } of readCriteria(specPath)) {
  const missing = tests.filter((name) => !isGreen(results, name))
  const state = missing.length > 0 ? 'NOT GREEN' : tests.length > 0 ? 'proved' : proof ? 'by hand' : 'NO TEST'
  counts[state] += 1
  console.log([`${state.padEnd(10)} ${title}`, ...missing, ...(state === 'by hand' ? [proof] : [])].join('\n           '))
}
console.log(Object.entries(counts).filter(([, count]) => count > 0).map(([state, count]) => `${count} ${state}`).join(', '))
process.exitCode = counts['NOT GREEN'] + counts['NO TEST'] === 0 ? 0 : 1
