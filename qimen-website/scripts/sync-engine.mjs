import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const checkOnly = process.argv.includes('--check')

const engineFiles = [
  'analyze.py',
  'calendar_util.py',
  'chart_review.py',
  'event_scope.py',
  'original_cases.py',
  'pan_engine.py',
  'prediction_conclusion.py',
  'shenqi_cases.sqlite',
  'verdict_narrative.py',
  'workflow.py',
]

const pairs = [
  ...engineFiles.map((name) => [
    path.join(root, 'qimen_engine', name),
    path.join(root, 'public', 'qimen_engine', name),
  ]),
  [
    path.join(root, 'api', 'qimen.py'),
    path.join(root, 'public', 'qimen_api', 'qimen.py'),
  ],
]

const mismatched = []
let syncedCount = 0

for (const [src, dest] of pairs) {
  if (!fs.existsSync(src)) {
    console.error(`缺少引擎源文件: ${path.relative(root, src)}`)
    process.exit(1)
  }
  const srcBuf = fs.readFileSync(src)
  const destExists = fs.existsSync(dest)
  const destBuf = destExists ? fs.readFileSync(dest) : null

  if (!destExists || !srcBuf.equals(destBuf)) {
    if (checkOnly) {
      mismatched.push(path.relative(root, dest))
    } else {
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.writeFileSync(dest, srcBuf)
      syncedCount += 1
    }
  }
}

if (checkOnly) {
  if (mismatched.length > 0) {
    console.error('浏览器引擎资源未同步，请运行 npm run sync:engine：')
    for (const file of mismatched) console.error(`- ${file}`)
    process.exit(1)
  }
  console.log(`浏览器引擎资源同步校验通过：${pairs.length} 个文件一致。`)
} else {
  console.log(
    syncedCount > 0
      ? `已同步 ${syncedCount} 个 Python 引擎文件至 public/。`
      : `浏览器引擎资源已是最新（${pairs.length} 个文件）。`
  )
}
