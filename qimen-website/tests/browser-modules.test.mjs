import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runQimen, subscribeEngineProgress } from '../src/lib/browserEngine.js'
import { calendarBoundaryNotes } from '../src/lib/calendarBoundary.js'
import {
  appendCasebookRecord,
  writeCasebook,
  readCasebook,
  clearCasebook,
  CASEBOOK_KEY,
  CASEBOOK_CHANGED,
  MAX_CASEBOOK_RECORDS,
} from '../src/lib/casebookStorage.js'
import { clearAiKey, loadAiConfig, saveAiConfig } from '../src/lib/aiFollowUp.js'
import { fromLunarDateAsync } from '../src/lib/lunar.js'

test('worker startup failures reject pending requests and the next request starts a fresh worker', async (t) => {
  const instances = []
  const stages = []
  const unsubscribe = subscribeEngineProgress((p) => stages.push(p.stage))
  t.mock.method(globalThis, 'setTimeout', () => 0)
  const original = globalThis.Worker
  globalThis.Worker = class FakeWorker {
    constructor() { instances.push(this) }
    postMessage(data) { this.input = data }
    terminate() { this.terminated = true }
  }
  try {
    const first = runQimen({ mode: 'chart', time: '2024-02-04 16:26' })
    const second = runQimen({ mode: 'chart', time: '2024-02-04 17:00' })
    instances[0].onmessage({ data: { type: 'progress', stage: 'engine', percent: 68 } })
    const failure = Promise.allSettled([first, second])
    instances[0].onmessage({ data: { id: 1, restart: true, error: '计算组件没能加载' } })
    assert.deepEqual((await failure).map(row => row.reason.message), ['计算组件没能加载', '计算组件没能加载'])
    assert.equal(instances[0].terminated, true)
    const retry = runQimen({ mode: 'chart', time: '2024-02-04 16:26' })
    assert.equal(instances[1].input.input.time, '2024-02-04 16:26')
    const id = instances[1].input.id
    instances[1].onmessage({ data: { type: 'progress', stage: 'compute', percent: 92 } })
    instances[0].onmessage({data:{id, result:'stale'}})
    instances[1].onmessage({data:{id, result:{mode:'chart'}}})
    assert.deepEqual(await retry, {mode:'chart'})
    assert.equal(stages.includes('engine'), true)
    assert.equal(stages.includes('compute'), true)
    assert.equal(stages.at(-1), 'ready')
  } finally {
    unsubscribe()
    instances[1]?.onerror?.()
    if (original) globalThis.Worker = original
    else delete globalThis.Worker
  }
})

test('casebook appends latest records, caps at MAX_CASEBOOK_RECORDS, signals changes and clears only the current store', () => {
  const storage = new Map([['qimen-review-records-v1', 'legacy']])
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const previousWindow = globalThis.window
  const events = new EventTarget()
  let changes = 0
  events.addEventListener(CASEBOOK_CHANGED, () => { changes += 1 })
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    getItem: key => storage.get(key) ?? null,
    setItem: (key,value) => storage.set(key,value),
    removeItem: key => storage.delete(key),
  } })
  globalThis.window = events
  try {
    appendCasebookRecord({id:'a'})
    appendCasebookRecord({id:'b'})
    assert.deepEqual(readCasebook().map(row => row.id), ['b', 'a'])
    writeCasebook(Array.from({ length: MAX_CASEBOOK_RECORDS + 5 }, (_, i) => ({ id: `rec-${i}` })))
    assert.equal(readCasebook().length, MAX_CASEBOOK_RECORDS)
    clearCasebook()
    assert.equal(changes, 4)
    assert.equal(storage.has(CASEBOOK_KEY), false)
    assert.equal(storage.get('qimen-review-records-v1'), 'legacy')
    storage.set(CASEBOOK_KEY, '{"broken":true}')
    assert.throws(() => appendCasebookRecord({id:'c'}), /Invalid casebook/)
    assert.equal(storage.get(CASEBOOK_KEY), '{"broken":true}')
  } finally {
    if (original) Object.defineProperty(globalThis,'localStorage',original)
    else delete globalThis.localStorage
    if (previousWindow) globalThis.window = previousWindow
    else delete globalThis.window
  }
})

test('loadAiConfig disables remote LLM by default and stores API keys strictly in sessionStorage', () => {
  const localMap = new Map()
  const sessionMap = new Map()
  const previousWindow = globalThis.window
  globalThis.window = {
    localStorage: {
      getItem: key => localMap.get(key) ?? null,
      setItem: (key, value) => localMap.set(key, value),
      removeItem: key => localMap.delete(key),
    },
    sessionStorage: {
      getItem: key => sessionMap.get(key) ?? null,
      setItem: (key, value) => sessionMap.set(key, value),
      removeItem: key => sessionMap.delete(key),
    },
  }
  try {
    const empty = loadAiConfig()
    assert.equal(empty.apiKey, '')
    assert.equal(empty.enabled, false)

    saveAiConfig({ apiUrl: 'https://example.com/v1/chat/completions', apiKey: '  ', model: 'm1', enabled: true })
    assert.equal(loadAiConfig().enabled, false)

    saveAiConfig({ apiUrl: 'https://example.com/v1/chat/completions', apiKey: 'sk-local', model: 'm1', enabled: true })
    const configured = loadAiConfig()
    assert.equal(configured.apiKey, 'sk-local')
    assert.equal(configured.enabled, true)
    // API key must not be persisted in localStorage
    assert.equal(localMap.get('qimen-ai-config-v1').includes('sk-local'), false)

    clearAiKey()
    assert.equal(loadAiConfig().apiKey, '')
    assert.equal(loadAiConfig().enabled, false)
  } finally {
    if (previousWindow) globalThis.window = previousWindow
    else delete globalThis.window
  }
})

test('calendar warnings only copy applicable, distinct notes and tolerate old payloads', () => {
  const solar = '接近立春交节（约15分钟内）；须核实交节时刻并对照两侧候选盘。'
  const hour = '距时辰边界约五分钟以内；时刻来源不精确时须对照两侧候选盘。'
  assert.deepEqual(calendarBoundaryNotes({ input_notes: [solar, 123, null, hour, solar, '城市未匹配'] }), [solar, hour])
  assert.deepEqual(calendarBoundaryNotes(undefined), [])
  assert.deepEqual(calendarBoundaryNotes({ input_notes: solar }), [])
})

test('fromLunarDateAsync converts regular and leap months accurately and rejects non-existent leap months', async () => {
  const regular = await fromLunarDateAsync(2025, 6, 1, 10, 30, false)
  const leap = await fromLunarDateAsync(2025, 6, 1, 10, 30, true)
  assert.equal(`${regular.getFullYear()}-${regular.getMonth() + 1}-${regular.getDate()}`, '2025-6-25')
  assert.equal(`${leap.getFullYear()}-${leap.getMonth() + 1}-${leap.getDate()}`, '2025-7-25')
  await assert.rejects(() => fromLunarDateAsync(2025, 5, 1, 10, 30, true))
})
