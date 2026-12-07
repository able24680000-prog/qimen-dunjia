import { ESLint } from 'eslint'
import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'

const baseline = JSON.parse(await readFile(new URL('./lint-baseline.json', import.meta.url), 'utf8'))
const signature = ({ file, rule, severity, message }) => JSON.stringify([file, rule, severity, message])
const allowance = new Map(baseline.map(item => [signature(item), item.count]))
const results = await new ESLint().lintFiles(['.'])
let total = 0
let failures = 0
for (const result of results) {
  const file = relative(process.cwd(), result.filePath).replaceAll('\\', '/')
  for (const issue of result.messages) {
    total += 1
    const key = signature({
      file, rule: issue.ruleId || '<parse>', severity: issue.severity, message: issue.message.split('\n')[0],
    })
    const left = allowance.get(key) || 0
    if (!issue.fatal && left) allowance.set(key, left - 1)
    else {
      failures += 1
      console.error(`${file}:${issue.line}:${issue.column} ${issue.ruleId || 'parse'} ${issue.message.split('\n')[0]}`)
    }
  }
}
console.log(`ESLint: ${total} issues, ${failures} outside the tracked baseline. Use npm run lint for the full report.`)
if (failures) process.exitCode = 1
