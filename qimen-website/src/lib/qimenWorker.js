const PYODIDE_CDN_BASES = [
  'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/',
  'https://fastly.jsdelivr.net/pyodide/v0.27.7/full/',
  'https://gcore.jsdelivr.net/pyodide/v0.27.7/full/',
]

async function bootPyodide() {
  let lastError
  for (const indexURL of PYODIDE_CDN_BASES) {
    try {
      const { loadPyodide } = await import(/* @vite-ignore */ `${indexURL}pyodide.mjs`)
      const py = await loadPyodide({ indexURL })
      await py.loadPackage('sqlite3')
      return py
    } catch (error) {
      lastError = error
    }
  }
  throw lastError || new Error('Pyodide CDN 不可达')
}

function reportProgress(stage, percent) {
  self.postMessage({ type: 'progress', stage, percent })
}

let ready
async function start() {
  const basePath = import.meta.env?.BASE_URL || '/'
  const root = new URL(basePath, self.location.origin)
  reportProgress('runtime', 32)
  const py = await bootPyodide()
  reportProgress('engine', 68)
  py.FS.mkdirTree('/project/qimen_engine')
  py.FS.mkdirTree('/project/api')
  const names = ['analyze.py','pan_engine.py','calendar_util.py','workflow.py','event_scope.py','prediction_conclusion.py','verdict_narrative.py','chart_review.py','original_cases.py','shenqi_cases.sqlite']
  await Promise.all(names.map(async (name) => {
    const response = await fetch(new URL('qimen_engine/' + name, root))
    if (!response.ok) throw new Error('计算资料加载失败，请刷新重试。')
    py.FS.writeFile('/project/qimen_engine/' + name, new Uint8Array(await response.arrayBuffer()))
  }))
  const response = await fetch(new URL('qimen_api/qimen.py', root))
  if (!response.ok) throw new Error('计算程序加载失败，请刷新重试。')
  py.FS.writeFile('/project/api/qimen.py', new Uint8Array(await response.arrayBuffer()))
  await py.runPythonAsync("import sys,json\nsys.path.insert(0,'/project/api')\nfrom qimen import run_analysis")
  return py
}
let queue = Promise.resolve()
self.onmessage = ({ data }) => {
  const { id } = data
  queue = queue.then(async () => {
    let py
    try {
      if (!ready) ready = start().catch(error => { ready = undefined; throw error })
      py = await ready
    } catch {
      self.postMessage({ id, restart: true, error: '计算组件没能加载。请检查网络是否能访问 jsDelivr，恢复后再重试。' })
      return
    }
    try {
      reportProgress('compute', 92)
      py.globals.set('_qimen_input', JSON.stringify(data.input))
      const result = JSON.parse(await py.runPythonAsync('json.dumps(run_analysis(json.loads(_qimen_input)),ensure_ascii=False)'))
      self.postMessage({ id, result })
    } catch (error) {
      const detail = (error?.message || '').match(/ValueError: ([^\n]+)/)?.[1]
      self.postMessage({ id, error: detail && detail.length <= 200 ? detail : '计算失败，请检查输入后重试。' })
    }
  })
}
