import { useEffect, useState } from 'react'
import CalendarBoundaryNotice from './CalendarBoundaryNotice'
import { calendarBoundaryNotes } from '../lib/calendarBoundary'
import { runQimen } from '../lib/browserEngine'
import { safeId } from '../lib/lunar'

const PALACE_NAMES = {
  1: '坎1',
  2: '坤2',
  3: '震3',
  4: '巽4',
  5: '中5',
  6: '乾6',
  7: '兑7',
  8: '艮8',
  9: '离9',
}

const CATEGORY_LIST = [
  '事业官运',
  '求财',
  '婚姻',
  '健康',
  '官司',
  '考试',
  '出行',
  '走失',
  '择吉',
  '天气',
  '风水阳宅',
  '风水阴宅',
]

const CASEBOOK_KEY = 'shijia-v26-casebook'

const DISCLAIMER =
  '以上内容属于传统文化与时空决策模型的分析参考，不构成绝对预测；涉及健康、法律、投资和重大人生决定时，请结合现实信息与专业意见。'

const inputCls =
  'mt-1 w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-muted)]'

function PlaceOptions({ form, update }) {
  return (
    <details className="border-t border-[var(--qm-border-soft)] pt-3">
      <summary className="cursor-pointer text-xs font-semibold text-[var(--qm-secondary)]">
        真太阳时、子时换日与手工局式（可选）
      </summary>
      <div className="mt-3 grid gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="trueSolar" checked={form.trueSolar} onChange={update} />
          <span>启用真太阳时校正</span>
        </label>
        {form.trueSolar && (
          <label className="block text-xs text-[var(--qm-ink-soft)]">
            所在地经度（东经为正，如上海 121.47）
            <input
              required
              type="number"
              step="any"
              min="-180"
              max="180"
              name="longitude"
              className={inputCls}
              value={form.longitude}
              onChange={update}
            />
          </label>
        )}
        <label className="block text-xs text-[var(--qm-ink-soft)]">
          子时换日口径
          <select name="ziMode" className={inputCls} value={form.ziMode} onChange={update}>
            <option value="change">23:00 换日（主流拆补口径）</option>
            <option value="keep">00:00 换日（晚子不换日）</option>
          </select>
        </label>
        <label className="block text-xs text-[var(--qm-ink-soft)]">
          手工指定局式（可选，如 阴遁二局）
          <input
            className={inputCls}
            name="manualJu"
            value={form.manualJu}
            onChange={update}
            placeholder="留空则按节气拆补自动定局"
          />
        </label>
      </div>
    </details>
  )
}

function TranscriptEditor({ data, setData }) {
  const updateHeader = (key, value) =>
    setData((prev) => ({ ...prev, 盘头: { ...prev.盘头, [key]: value } }))
  const updateCell = (palace, key, value) =>
    setData((prev) => ({
      ...prev,
      九宫: { ...prev.九宫, [palace]: { ...prev.九宫[palace], [key]: value } },
    }))

  return (
    <div className="grid gap-3">
      <p className="text-xs leading-6 text-[var(--qm-muted)]">
        请人工对照外部排盘截图填写可辨认字段；留空代表“未读/未知”，引擎将逐项核对差异，不会把未核字段冒充为一致。
      </p>
      <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
        四柱（以空格分隔）
        <input
          className={inputCls}
          value={data.盘头.四柱 || ''}
          onChange={(e) => updateHeader('四柱', e.target.value)}
          placeholder="丙午 甲午 丁卯 丙午"
        />
      </label>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {[
          ['局式', '阴遁九局'],
          ['旬首', '甲寅'],
          ['旬空地支', '子丑'],
          ['值符', '天禽 坤2'],
          ['值使', '死门 震3'],
        ].map(([key, hint]) => (
          <label key={key} className="text-xs font-medium text-[var(--qm-ink-soft)]">
            {key}
            <input
              className={inputCls}
              value={data.盘头[key] || ''}
              onChange={(e) => updateHeader(key, e.target.value)}
              placeholder={hint}
            />
          </label>
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {Object.entries(PALACE_NAMES).map(([, name]) => (
          <details
            key={name}
            className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-2.5"
          >
            <summary className="cursor-pointer text-xs font-semibold text-[var(--qm-primary)]">
              {name}
            </summary>
            <div className="mt-2 grid gap-2">
              {['天盘', '地盘', '星', '门', '神'].map((key) => (
                <label key={key} className="text-[11px] text-[var(--qm-ink-soft)]">
                  {key}
                  <input
                    className={inputCls}
                    value={data.九宫[name]?.[key] || ''}
                    onChange={(e) => updateCell(name, key, e.target.value)}
                    placeholder="留空未知；∅为空"
                  />
                </label>
              ))}
              {['空', '马'].map((key) => (
                <label key={key} className="text-[11px] text-[var(--qm-ink-soft)]">
                  {key}
                  <select
                    className={inputCls}
                    value={data.九宫[name]?.[key] || ''}
                    onChange={(e) => updateCell(name, key, e.target.value)}
                  >
                    <option value="">未知</option>
                    <option value="yes">是</option>
                    <option value="no">否</option>
                  </select>
                </label>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}

function encodeTranscript(data) {
  const headers = {}
  const listHeaders = ['四柱', '值符', '值使']
  for (const [key, value] of Object.entries(data.盘头)) {
    if (value.trim()) {
      headers[key] =
        key === '旬空地支'
          ? [...value.trim().replace(/[,，\s]/g, '')]
          : listHeaders.includes(key)
            ? value.trim().split(/[\s,，、]+/)
            : value.trim()
    }
  }
  const cells = {}
  for (const [name, fields] of Object.entries(data.九宫)) {
    const row = {}
    for (const [key, value] of Object.entries(fields)) {
      if (!value.trim()) continue
      row[key] =
        value.trim() === '∅'
          ? ['天盘', '地盘'].includes(key)
            ? []
            : ''
          : ['空', '马'].includes(key)
            ? value === 'yes'
            : ['天盘', '地盘'].includes(key)
              ? value.trim().split(/[\s,，、]+/)
              : value.trim()
    }
    if (Object.keys(row).length) cells[name] = row
  }
  return { 盘头: headers, 九宫: cells }
}

function readRecords() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CASEBOOK_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function Casebook() {
  const [records, setRecords] = useState(readRecords)
  const [notice, setNotice] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [form, setForm] = useState({
    kind: '事前判断',
    source: '',
    chart: '',
    question: '',
    prediction: '',
    observation: '',
    window: '',
    invalid: '',
    note: '',
    date: '',
    status: '结果未知',
  })

  const showNotice = (msg) => {
    setNotice(msg)
    setTimeout(() => setNotice(''), 2800)
  }

  const change = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }))

  const save = (e) => {
    e.preventDefault()
    if (
      !form.source.trim() ||
      !form.chart.trim() ||
      (form.kind === '事前判断' &&
        (!form.question.trim() ||
          !form.prediction.trim() ||
          !form.observation.trim() ||
          !form.window.trim() ||
          !form.invalid.trim()))
    ) {
      showNotice('请补齐必填字段后再保存')
      return
    }
    const next = [{ id: safeId(), ...form, createdAt: new Date().toISOString() }, ...records].slice(0, 200)
    try {
      localStorage.setItem(CASEBOOK_KEY, JSON.stringify(next))
      setRecords(next)
      showNotice('已新增复盘样本记录')
    } catch {
      showNotice('浏览器存储空间不足，无法保存')
    }
  }

  const appendFeedback = (id) => {
    if (!form.note.trim() || !form.date) {
      showNotice('请先在上方填写反馈日期与观察到的事实，再点“追加反馈”')
      return
    }
    const next = records.map((item) =>
      item.id === id
        ? {
            ...item,
            feedback: [
              ...(item.feedback || []),
              {
                date: form.date,
                note: form.note.trim(),
                status: item.kind === '事前判断' ? form.status : '无从评价',
              },
            ],
          }
        : item
    )
    try {
      localStorage.setItem(CASEBOOK_KEY, JSON.stringify(next))
      setRecords(next)
      showNotice('已记录事后验证反馈')
    } catch {
      showNotice('反馈保存失败')
    }
  }

  const deleteRecord = (id) => {
    const next = records.filter((item) => item.id !== id)
    localStorage.setItem(CASEBOOK_KEY, JSON.stringify(next))
    setRecords(next)
    showNotice('已删除该条记录')
  }

  const clearAllRecords = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      setTimeout(() => setConfirmClear(false), 4000)
      return
    }
    localStorage.removeItem(CASEBOOK_KEY)
    setRecords([])
    setConfirmClear(false)
    showNotice('已清空全部本地复盘样本')
  }

  const exportJson = () => {
    if (!records.length) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(records, null, 2)], { type: 'application/json;charset=utf-8' })
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `shijia-casebook-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="qm-card mt-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[var(--qm-primary)]">
          本地案例复盘册（{records.length} 条）
        </h3>
        {notice && (
          <span role="status" className="qm-badge-accent px-3 py-1 text-xs font-medium">
            {notice}
          </span>
        )}
      </div>

      <p className="mt-2 text-xs leading-6 text-[var(--qm-muted)]">
        记录仅保存在当前浏览器本地（`shijia-v26-casebook`）。事前判断须完整保留原断、观察窗口与失效条件；事后转录样本不计入事前命中统计。
      </p>

      <details className="mt-4 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4">
        <summary className="cursor-pointer text-xs font-semibold text-[var(--qm-primary)]">
          + 手工登记新复盘记录
        </summary>
        <form className="mt-3 grid gap-2.5 sm:grid-cols-2" onSubmit={save}>
          <label className="text-xs text-[var(--qm-ink-soft)]">
            记录类别
            <select className={inputCls} name="kind" value={form.kind} onChange={change}>
              <option>事前判断</option>
              <option>核盘样本</option>
              <option>事后转录</option>
            </select>
          </label>
          <label className="text-xs text-[var(--qm-ink-soft)]">
            样本来源
            <input required className={inputCls} name="source" value={form.source} onChange={change} placeholder="如：自测 / 朋友代问" />
          </label>
          <label className="text-xs text-[var(--qm-ink-soft)] sm:col-span-2">
            盘面摘要
            <input required className={inputCls} name="chart" value={form.chart} onChange={change} placeholder="如：2026-06-22 12:00 阴遁九局" />
          </label>
          {form.kind === '事前判断' &&
            [
              ['question', '所问事项'],
              ['observation', '可观察结果'],
              ['window', '观察窗口'],
              ['invalid', '失效条件'],
              ['prediction', '事前原断摘要'],
            ].map(([name, label], idx) => (
              <label
                key={name}
                className={`text-xs text-[var(--qm-ink-soft)] ${idx === 4 ? 'sm:col-span-2' : ''}`}
              >
                {label}
                <input required className={inputCls} name={name} value={form[name]} onChange={change} />
              </label>
            ))}
          <div className="sm:col-span-2">
            <button type="submit" className="qm-btn-primary px-4 py-2 text-xs font-semibold">
              保存新样本
            </button>
          </div>
        </form>
      </details>

      <div className="mt-5 border-t border-[var(--qm-border-soft)] pt-4">
        <div className="text-xs font-semibold text-[var(--qm-secondary)]">
          追加事后现实反馈（填写下方三项后，点击对应记录的“追加反馈”）
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <input className={inputCls} type="date" name="date" value={form.date} onChange={change} aria-label="观察日期" />
          <input
            className={inputCls}
            name="note"
            value={form.note}
            onChange={change}
            placeholder="实际发生的客观事实"
            aria-label="观察到的事实"
          />
          <select className={inputCls} name="status" value={form.status} onChange={change} aria-label="验证状态">
            {['结果未知', '命中', '部分符合', '未命中', '无从评价'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!records.length}
            onClick={exportJson}
            className="qm-btn-outline px-3 py-1.5 text-xs font-medium disabled:opacity-40"
          >
            导出 JSON 备份
          </button>
          {records.length > 0 && (
            <button
              type="button"
              onClick={clearAllRecords}
              className={`px-3 py-1.5 text-xs font-medium ${
                confirmClear ? 'qm-badge-danger' : 'qm-btn-outline'
              }`}
            >
              {confirmClear ? '确认清空全部记录？再点一次执行' : '清空样本'}
            </button>
          )}
        </div>

        {records.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--qm-muted)]">
            暂无本地复盘记录。完成事件排盘后点击“存入本地复盘册”，或在上方手工登记。
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {records.map((record) => (
              <div
                key={record.id}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="qm-badge-accent mr-2 px-2 py-0.5 text-[11px] font-semibold">
                      {record.kind}
                    </span>
                    <strong className="font-semibold text-[var(--qm-ink)]">
                      {record.question || record.source}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteRecord(record.id)}
                    className="text-xs text-[var(--qm-muted)] hover:text-[var(--qm-danger-ink)]"
                  >
                    删除
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[var(--qm-muted)]">{record.chart}</p>
                {record.observation && (
                  <p className="mt-1 text-xs text-[var(--qm-ink-soft)]">
                    事前观察指标：{record.observation}（期限：{record.window || '未设'}）
                  </p>
                )}
                {record.feedback?.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-[var(--qm-border-soft)] pt-2">
                    {record.feedback.map((f, i) => (
                      <p key={i} className="text-xs text-[var(--qm-secondary)]">
                        [{f.date} · {f.status}] {f.note}
                      </p>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => appendFeedback(record.id)}
                  className="qm-btn-outline mt-2.5 px-2.5 py-1 text-xs"
                >
                  追加反馈
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdvancedShijia({ mode, initialTime, casebookVersion = 0 }) {
  const [form, setForm] = useState({
    time: initialTime,
    birth: '',
    category: '求财',
    technique: '',
    symbols: '',
    focus: '',
    order: '九宫数序',
    compareOrder: false,
    gender: '',
    trueSolar: false,
    longitude: '',
    ziMode: 'change',
    manualJu: '',
    sourcePalace: '4',
    targetPalaces: ['1', '6'],
  })
  const [transcript, setTranscript] = useState({ 盘头: {}, 九宫: {} })
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const update = (e) =>
    setForm((p) => ({
      ...p,
      [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)
    try {
      const body = {
        ...form,
        mode,
        time: form.time.replace('T', ' '),
        birth: form.birth.replace('T', ' '),
        longitude: form.trueSolar && form.longitude !== '' ? Number(form.longitude) : null,
        symbols: form.symbols.split(/[\s,，、]+/).filter(Boolean),
        sourcePalace: Number(form.sourcePalace),
        targetPalaces: form.targetPalaces.map(Number),
        transcription: encodeTranscript(transcript),
      }
      const d = await runQimen(body)
      setResult(d)
    } catch (err) {
      setError(err.message || '本地分析组件执行失败，请检查输入。')
    } finally {
      setLoading(false)
    }
  }

  const chartSummary = (c) =>
    `${c.god || '—'} · ${c.star === '芮禽' ? '天芮·天禽' : c.star || '—'} · ${c.gate || '—'} · 天盘 ${
      c.heaven.join('、') || '—'
    } / 地盘 ${c.earth.join('、') || '—'}（${c.summary || ''}）`

  return (
    <div className="mt-4">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form className="qm-card grid gap-3.5 p-5" onSubmit={submit}>
          {mode === 'lifetime' && (
            <>
              <h3 className="text-base font-semibold text-[var(--qm-primary)]">终身局与大运阶段候选</h3>
              <p className="text-xs leading-6 text-[var(--qm-muted)]">
                输入北京时间；若仅知出生日期而不知时辰，引擎会自动止步并提示待核项，绝不强排时柱。
              </p>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                精确出生日期与时刻
                <input className={inputCls} type="datetime-local" name="birth" value={form.birth} onChange={update} />
              </label>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                或：仅知出生公历日期（无时辰）
                <input
                  className={inputCls}
                  type="date"
                  value={form.birth.length === 10 ? form.birth : ''}
                  onChange={(e) => setForm((p) => ({ ...p, birth: e.target.value }))}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                  大运宫序口径
                  <select className={inputCls} name="order" value={form.order} onChange={update}>
                    <option>九宫数序</option>
                    <option>地理顺时针</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                  性别（可选）
                  <select className={inputCls} name="gender" value={form.gender} onChange={update}>
                    <option value="">未提供</option>
                    <option>男</option>
                    <option>女</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--qm-ink-soft)]">
                <input type="checkbox" name="compareOrder" checked={form.compareOrder} onChange={update} />
                <span>同时对照另一宫序的阶段差异</span>
              </label>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                专项视角补充（可选）
                <select className={inputCls} name="focus" value={form.focus} onChange={update}>
                  <option value="">不选择</option>
                  {['事业官运', '求财', '婚姻', '健康'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </>
          )}

          {mode === 'review' && (
            <>
              <h3 className="text-base font-semibold text-[var(--qm-primary)]">外部截图人工转录核盘</h3>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                截图所载起局时间（北京时间）
                <input required className={inputCls} type="datetime-local" name="time" value={form.time} onChange={update} />
              </label>
              <TranscriptEditor data={transcript} setData={setTranscript} />
            </>
          )}

          {mode === 'cases' && (
            <>
              <h3 className="text-base font-semibold text-[var(--qm-primary)]">《神奇之门》原著书例检索</h3>
              <p className="text-xs leading-6 text-[var(--qm-muted)]">
                检索张志春原著 30 局结构化书例摘要，仅供对照取用神与断法思路，切勿将历史结局直接套用于当前问题。
              </p>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                事项类别
                <select className={inputCls} name="category" value={form.category} onChange={update}>
                  {CATEGORY_LIST.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                断法标签（可选，如 空亡、伏吟、主客）
                <input className={inputCls} name="technique" value={form.technique} onChange={update} placeholder="例如：空亡" />
              </label>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                用神或符号筛选（空格分隔，可选）
                <input className={inputCls} name="symbols" value={form.symbols} onChange={update} placeholder="例如：生门 戊 值使" />
              </label>
            </>
          )}

          {mode === 'compare' && (
            <>
              <h3 className="text-base font-semibold text-[var(--qm-primary)]">转宫条件并列比较</h3>
              <p className="text-xs leading-6 text-[var(--qm-muted)]">
                选定用神原宫与现实方位/人物对应的目标宫，并列对照星、门、神、干与克应，供人工复核。
              </p>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                起局时间（北京时间）
                <input required className={inputCls} type="datetime-local" name="time" value={form.time} onChange={update} />
              </label>
              <label className="text-xs font-medium text-[var(--qm-ink-soft)]">
                用神原宫
                <select className={inputCls} name="sourcePalace" value={form.sourcePalace} onChange={update}>
                  {Object.entries(PALACE_NAMES)
                    .filter(([x]) => x !== '5')
                    .map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                </select>
              </label>
              <fieldset>
                <legend className="text-xs font-medium text-[var(--qm-ink-soft)]">目标宫（可多选）</legend>
                <div className="mt-2 flex flex-wrap gap-3">
                  {Object.entries(PALACE_NAMES)
                    .filter(([x]) => x !== '5')
                    .map(([id, name]) => (
                      <label key={id} className="flex items-center gap-1.5 text-xs text-[var(--qm-ink)]">
                        <input
                          type="checkbox"
                          checked={form.targetPalaces.includes(id)}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              targetPalaces: e.target.checked
                                ? [...p.targetPalaces, id]
                                : p.targetPalaces.filter((x) => x !== id),
                            }))
                          }
                        />
                        <span>{name}</span>
                      </label>
                    ))}
                </div>
              </fieldset>
            </>
          )}

          {mode !== 'cases' && <PlaceOptions form={form} update={update} />}

          <button
            type="submit"
            disabled={loading}
            className="qm-btn-primary py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {loading
              ? '本地推演中…'
              : mode === 'cases'
                ? '检索同类原著书例'
                : mode === 'review'
                  ? '逐项核对盘面'
                  : mode === 'compare'
                    ? '生成转宫对照'
                    : '生成候选命局'}
          </button>

          {error && (
            <p role="alert" className="qm-badge-danger p-3 text-xs leading-6">
              {error}
            </p>
          )}
        </form>

        <div className="qm-card p-5 text-sm leading-7">
          {!result && (
            <div className="text-xs leading-6 text-[var(--qm-muted)]">
              填写左侧参数后查看结果。所有检索、核盘、转宫与终身局计算均在当前浏览器本地执行，不会上传服务器。
            </div>
          )}

          {result?.mode === 'review' && (
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-[var(--qm-primary)]">
                核对状态：{result.review.状态}
              </h4>
              <p className="text-xs text-[var(--qm-ink-soft)]">
                一致 {result.review.一致.length} 项 ｜ 未提供待核 {result.review.未读或未提供.length} 项 ｜ 差异{' '}
                {result.review.差异.length} 项
              </p>
              {result.review.差异.map((row, i) => (
                <div key={i} className="qm-badge-warn p-2.5 text-xs">
                  <strong>
                    {row.位置}/{row.字段}：
                  </strong>
                  转录为 {JSON.stringify(row.截图)}；本引擎为 {JSON.stringify(row.引擎)}
                </div>
              ))}
              <details className="text-xs text-[var(--qm-muted)]">
                <summary className="cursor-pointer font-medium text-[var(--qm-secondary)]">
                  展开未读或未提供字段列表
                </summary>
                <p className="mt-2 leading-6">{result.review.未读或未提供.join('、')}</p>
              </details>
            </div>
          )}

          {result?.mode === 'cases' && (
            <div>
              <h4 className="text-base font-semibold text-[var(--qm-primary)]">
                检索结果：{result.status}
              </h4>
              <p className="mt-1 text-xs text-[var(--qm-muted)]">{result.basis}</p>
              {result.items.length === 0 && (
                <p className="mt-3 text-xs text-[var(--qm-ink-soft)]">未匹配到对应标签书例，可放宽筛选条件重试。</p>
              )}
              <div className="mt-3 space-y-3">
                {result.items.map((item) => (
                  <div key={item.id} className="border-t border-[var(--qm-border-soft)] pt-3">
                    <div className="font-semibold text-[var(--qm-primary)]">
                      S4-{item.id} · {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-6 text-[var(--qm-ink)]">{item.point}</p>
                    <p className="mt-1 text-[11px] text-[var(--qm-muted)]">
                      {item.basis} {item.note ? `｜ ${item.note}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result?.mode === 'compare' && (
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-[var(--qm-primary)]">
                {result.header.ganzhi} · {result.header.ju_name}
              </h4>
              <div className="qm-badge-accent p-3 text-xs">
                <strong>用神原宫 {PALACE_NAMES[result.source.palace]}：</strong>
                {chartSummary(result.source)}
              </div>
              {result.targets.map((cell) => (
                <div
                  key={cell.palace}
                  className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-3 text-xs"
                >
                  <strong className="text-[var(--qm-primary)]">
                    目标宫 {PALACE_NAMES[cell.palace]}：
                  </strong>
                  <span className="ml-1 text-[var(--qm-ink)]">{chartSummary(cell)}</span>
                </div>
              ))}
              <p className="text-xs text-[var(--qm-muted)]">{result.note}</p>
            </div>
          )}

          {result?.mode === 'lifetime' && typeof result.status === 'object' && (
            <div className="qm-badge-warn p-4 text-xs leading-6">
              <strong className="block text-sm">{result.status.状态}</strong>
              <p className="mt-1">{result.status.待核.join('；')}</p>
            </div>
          )}

          {result?.mode === 'lifetime' && typeof result.status === 'string' && (
            <div className="space-y-3">
              <h4 className="text-base font-semibold text-[var(--qm-primary)]">
                {result.status} · 年命 {result.yearLife}
              </h4>
              <p className="text-xs text-[var(--qm-ink-soft)]">
                {result.header.ganzhi} · {result.header.ju_name}（{result.timeConvention}）
              </p>
              <p className="text-xs text-[var(--qm-muted)]">
                {result.order} · {result.ageNote}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {result.cells.map((cell) => (
                  <div
                    key={cell.palace}
                    className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-2 text-[11px] leading-5"
                  >
                    <div className="flex justify-between font-semibold text-[var(--qm-primary)]">
                      <span>{PALACE_NAMES[cell.palace]}</span>
                      <span>
                        {cell.void ? '空' : ''}
                        {cell.horse ? ' 马' : ''}
                      </span>
                    </div>
                    <div className="text-[var(--qm-muted)]">{cell.god || '—'}</div>
                    <div className="text-[var(--qm-ink)]">
                      {cell.star === '芮禽' ? '天芮·天禽' : cell.star || '—'}
                    </div>
                    <div className="flex justify-between text-[var(--qm-secondary)]">
                      <span>{cell.gate || '—'}</span>
                      <span className="font-semibold text-[var(--qm-primary)]">{cell.heaven.join('')}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-[var(--qm-muted)]">
                      <span>{cell.summary}</span>
                      <span>地{cell.earth.join('')}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {result.stages.map((item) => (
                  <div
                    key={item.年龄段[0]}
                    className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2.5 py-1.5 text-xs"
                  >
                    <span className="text-[var(--qm-muted)]">{item.年龄段.join('–')}岁</span>
                    <strong className="ml-1.5 text-[var(--qm-primary)]">{item.宫}</strong>
                  </div>
                ))}
              </div>
              {result.orderComparison && (
                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-[var(--qm-secondary)]">
                    查看另一宫序阶段差异
                  </summary>
                  <div className="mt-2 space-y-1 text-[var(--qm-ink-soft)]">
                    {result.orderComparison.差异阶段.map((x, i) => (
                      <p key={i}>
                        {x.年龄段.join('–')}岁：默认 {x.默认宫} / 备选 {x.备选宫}
                      </p>
                    ))}
                  </div>
                </details>
              )}
              <details className="text-xs">
                <summary className="cursor-pointer font-semibold text-[var(--qm-secondary)]">
                  展开命局数据包原文
                </summary>
                <pre className="mt-2 whitespace-pre-wrap break-words bg-[var(--qm-surface-2)] p-3 font-sans leading-6 text-[var(--qm-ink)]">
                  {result.report}
                </pre>
              </details>
              {result.focusReport && (
                <details className="text-xs">
                  <summary className="cursor-pointer font-semibold text-[var(--qm-secondary)]">
                    展开{result.focus}专项依据
                  </summary>
                  <pre className="mt-2 whitespace-pre-wrap break-words bg-[var(--qm-surface-2)] p-3 font-sans leading-6 text-[var(--qm-ink)]">
                    {result.focusReport}
                  </pre>
                </details>
              )}
              <p className="border-t border-[var(--qm-border-soft)] pt-2 text-[11px] text-[var(--qm-muted)]">
                {DISCLAIMER}
              </p>
            </div>
          )}
        </div>
      </div>

      {mode === 'cases' && <Casebook key={casebookVersion} />}
    </div>
  )
}
