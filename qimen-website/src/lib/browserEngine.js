let worker
let sequence = 0
const pending = new Map()
const progressListeners = new Set()
let engineProgress = { stage: 'runtime', percent: 32 }
const LOAD_ERROR = '计算组件没能加载。请检查网络是否能访问 jsDelivr，恢复后再重试。'

function emitProgress(next) {
  engineProgress = next
  for (const listener of progressListeners) {
    try {
      listener(engineProgress)
    } catch {
      // ignore subscriber errors
    }
  }
}

export function subscribeEngineProgress(listener) {
  progressListeners.add(listener)
  listener(engineProgress)
  return () => {
    progressListeners.delete(listener)
  }
}

function settle(id, error, result) {
  const item = pending.get(id)
  if (!item) return
  pending.delete(id)
  clearTimeout(item.timer)
  if (error) item.reject(error)
  else {
    emitProgress({ stage: 'ready', percent: 100 })
    item.resolve(result)
  }
}

function reset(instance, message) {
  if (worker !== instance) return
  worker = undefined
  instance.terminate()
  emitProgress({ stage: 'runtime', percent: 32 })
  for (const id of pending.keys()) settle(id, new Error(message))
}

function engine() {
  if (worker) return worker
  const instance = new Worker(new URL('./qimenWorker.js', import.meta.url), { type: 'module' })
  worker = instance
  instance.onmessage = ({ data }) => {
    if (worker !== instance) return
    if (data?.type === 'progress') {
      emitProgress({ stage: data.stage || 'runtime', percent: Number(data.percent) || 32 })
      return
    }
    if (data.restart) {
      reset(instance, data.error || LOAD_ERROR)
      return
    }
    settle(data.id, data.error ? new Error(data.error) : null, data.result)
  }
  instance.onerror = () => reset(instance, LOAD_ERROR)
  instance.onmessageerror = () => reset(instance, '无法读取计算结果。请重试。')
  return instance
}

export function runQimen(input) {
  return new Promise((resolve, reject) => {
    const id = ++sequence
    let instance
    try {
      instance = engine()
    } catch {
      reject(new Error(LOAD_ERROR))
      return
    }
    const timer = setTimeout(() => reset(instance, '计算组件等待超时。请检查网络后重试。'), 45000)
    pending.set(id, { resolve, reject, timer })
    try {
      instance.postMessage({ id, input })
    } catch {
      settle(id, new Error('浏览器没能提交计算，请重试。'))
    }
  })
}
