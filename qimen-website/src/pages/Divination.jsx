import { useState, useCallback, useRef, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import AdvancedShijia from '../components/AdvancedShijia'
import JiuGongGrid from '../components/JiuGongGrid'
import ChartActions from '../components/ChartActions'
import PalaceInspectionCard from '../components/divination/PalaceInspectionCard'
import TimeSelectorForm from '../components/divination/TimeSelectorForm'
import VerdictAnalysisSection from '../components/divination/VerdictAnalysisSection'
import {
  CATEGORY_MAP,
  DEFAULT_QUESTION_BY_PURPOSE,
  DEFAULT_OUTCOME_BY_PURPOSE,
  PURPOSE_OPTIONS,
  CASEBOOK_KEY,
  inferPurposeFromQuestion,
  beijingClock,
  formatStamp,
  loadLegacyRecords,
  exportLegacyCsv,
} from '../components/divination/divinationUtils'
import { safeId } from '../lib/lunar'
import { runQimen } from '../lib/browserEngine'

export default function Divination() {
  const [params] = useSearchParams()
  const initialQuestion = (params.get('question') || '').slice(0, 120)
  const rawPurpose = params.get('purpose') || ''
  const initialPurpose = PURPOSE_OPTIONS.some((o) => o.value === rawPurpose)
    ? rawPurpose
    : inferPurposeFromQuestion(initialQuestion)
  const initialOutcome = (params.get('outcome') || '').slice(0, 200)

  const [birthYear, setBirthYear] = useState('')
  const [targetBirthYear, setTargetBirthYear] = useState('')
  const [gender, setGender] = useState('')
  const [yearChangeBanner, setYearChangeBanner] = useState('')

  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [hint, setHint] = useState('')
  const [loading, setLoading] = useState(true)
  const [selectedCell, setSelectedCell] = useState(null)
  const [extraMode, setExtraMode] = useState('cases')
  const [saved, setSaved] = useState(false)
  const [casebookVersion, setCasebookVersion] = useState(0)
  const [legacyRecords] = useState(loadLegacyRecords)

  const lastQueryRef = useRef({ date: null, options: {} })
  const gridRef = useRef(null)
  const requestSeq = useRef(0)

  const runDivination = useCallback(async (date, options = {}, { keepYearBanner = false } = {}) => {
    const seq = ++requestSeq.current
    lastQueryRef.current = { date, options }

    const rawQuestion = (options.question || '').trim()
    const rawPurposeVal = options.purpose || '综合'
    const effectivePurpose =
      rawPurposeVal === '综合' && rawQuestion
        ? inferPurposeFromQuestion(rawQuestion)
        : rawPurposeVal

    let category = CATEGORY_MAP[effectivePurpose]
    // 若用户填写了具体问题但未命中特定分类，归入通用择吉/行事推演，确保针对问句生成结论
    if (!category && rawQuestion) {
      category = '择吉'
    }

    if (options.manual && !options.manualJu) {
      setLoading(false)
      setHint('手工四柱起局请同时填写手工局式（例如：阴遁九局）。')
      return false
    }
    if (options.manual && !category) {
      category = '择吉'
    }

    const effectiveQuestion =
      rawQuestion || (category ? DEFAULT_QUESTION_BY_PURPOSE[effectivePurpose] || '当前所测事项走势如何？' : '')
    const effectiveOutcome =
      (options.outcome || '').trim() ||
      (category ? DEFAULT_OUTCOME_BY_PURPOSE[effectivePurpose] || '获得明确推进结果与现实反馈' : '')

    const mode = category ? (options.manual ? 'manual' : 'event') : 'chart'

    setHint('')
    if (!keepYearBanner) setYearChangeBanner('')
    setLoading(true)
    setError('')
    setSelectedCell(null)
    setSaved(false)

    const payload = {
      ...options,
      mode,
      category,
      question: mode === 'chart' ? '' : effectiveQuestion,
      outcome: mode === 'chart' ? '' : effectiveOutcome,
      time: formatStamp(date),
      longitude:
        options.trueSolar && options.longitude !== '' && options.longitude !== null
          ? Number(options.longitude)
          : null,
    }

    try {
      const data = await runQimen(payload)
      if (seq === requestSeq.current) {
        setResult({
          ...data,
          question: rawQuestion || (mode === 'chart' ? '' : effectiveQuestion),
          outcome: mode === 'chart' ? '' : effectiveOutcome,
          time: payload.time,
          category,
          gender: options.gender || '',
        })
      }
      return true
    } catch (e) {
      if (seq === requestSeq.current) {
        setError(e.message || '计算组件加载失败，请检查网络连接后重试。')
      }
      return false
    } finally {
      if (seq === requestSeq.current) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const seq = ++requestSeq.current
    const now = beijingClock()
    const q = initialQuestion.trim()
    const cat = CATEGORY_MAP[initialPurpose] || (q ? '择吉' : undefined)
    const mode = cat ? 'event' : 'chart'
    const effQuestion = q || (cat ? DEFAULT_QUESTION_BY_PURPOSE[initialPurpose] || '当前所测事项走势如何？' : '')
    const effOutcome =
      initialOutcome.trim() || (cat ? DEFAULT_OUTCOME_BY_PURPOSE[initialPurpose] || '获得明确现实反馈' : '')
    const time = formatStamp(now)

    lastQueryRef.current = {
      date: now,
      options: {
        purpose: initialPurpose,
        question: q,
        outcome: initialOutcome.trim(),
      },
    }

    const payload = {
      mode,
      category: cat,
      question: mode === 'event' ? effQuestion : '',
      outcome: mode === 'event' ? effOutcome : '',
      time,
      longitude: null,
    }

    runQimen(payload)
      .then((data) => {
        if (seq === requestSeq.current) {
          setResult({
            ...data,
            question: q || (mode === 'event' ? effQuestion : ''),
            outcome: payload.outcome,
            time,
            category: cat,
            gender: '',
          })
          setError('')
        }
      })
      .catch((e) => {
        if (seq === requestSeq.current) {
          setError(e.message || '计算组件加载失败，请检查网络连接后重试。')
        }
      })
      .finally(() => {
        if (seq === requestSeq.current) {
          setLoading(false)
        }
      })
  }, [initialQuestion, initialPurpose, initialOutcome])

  const handleUpdateYearLifeFromReport = useCallback(
    async ({ yearLife, targetYearLife, gender: nextGender }) => {
      setBirthYear(yearLife)
      setTargetBirthYear(targetYearLife)
      setGender(nextGender)
      const baseDate = lastQueryRef.current.date || beijingClock()
      const baseOpts = lastQueryRef.current.options || {}
      return runDivination(
        baseDate,
        {
          ...baseOpts,
          yearLife,
          targetYearLife,
          gender: nextGender,
        },
        { keepYearBanner: true }
      )
    },
    [runDivination]
  )

  const handleSaveToCasebook = useCallback(() => {
    if (!result?.verdict && !result?.report) return false
    try {
      const existing = JSON.parse(localStorage.getItem(CASEBOOK_KEY) || '[]')
      const list = Array.isArray(existing) ? existing : []
      const v = result.verdict
      const summaryText = v
        ? `【${v.tag} · ${v.tendencyLabel}】${v.conclusion}\n\n建议：\n${(v.actions || []).join('\n')}`
        : result.report
      list.unshift({
        id: safeId(),
        kind: '事前判断',
        source: '在线预测',
        chart: `${result.time} ${result.header.ganzhi} ${result.header.ju_name}`,
        question: result.question || '综合时局推演',
        prediction: summaryText,
        observation: result.outcome || '结合现实节点复盘验证',
        window: result.scope?.观察期限 || '未设定',
        invalid: '待观察期满核对',
        createdAt: new Date().toISOString(),
      })
      localStorage.setItem(CASEBOOK_KEY, JSON.stringify(list.slice(0, 200)))
      setSaved(true)
      setCasebookVersion((ver) => ver + 1)
      return true
    } catch {
      return false
    }
  }, [result])

  const mainSymbolName = result?.scope?.主用神
  const mainSymbolPalace =
    mainSymbolName && result?.structured?.locate ? result.structured.locate[mainSymbolName] : null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-11 animate-fadeIn">
      {/* 页头 */}
      <header className="mb-8 border-b border-[var(--qm-border)] pb-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <div className="text-xs font-semibold tracking-[0.2em] text-[var(--qm-secondary)]">
              SHIJIA QIMEN · 时家阳盘转盘拆补
            </div>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-[0.06em] text-[var(--qm-primary)] md:text-4xl">
              在线排盘与智能断局
            </h1>
          </div>
          <p className="max-w-md text-xs leading-6 text-[var(--qm-muted)]">
            输入时间点击「立即预测」，即可排定九宫盘并在下方直接生成预测结论、分条依据与行动建议。
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* 左栏：参数表单 */}
        <aside className="order-2 lg:order-1 lg:col-span-4">
          <div className="qm-card p-5 lg:sticky lg:top-20">
            <h2 className="mb-4 text-base font-semibold text-[var(--qm-primary)]">预测时间与问项</h2>
            <TimeSelectorForm
              onSubmit={runDivination}
              loading={loading}
              initialQuestion={initialQuestion}
              initialPurpose={initialPurpose}
              initialOutcome={initialOutcome}
              birthYear={birthYear}
              setBirthYear={setBirthYear}
              targetBirthYear={targetBirthYear}
              setTargetBirthYear={setTargetBirthYear}
              gender={gender}
              setGender={setGender}
              onValidationHint={(msg) => setHint(msg)}
            />
          </div>
        </aside>

        {/* 右栏：上方九宫排盘（位置保持不变） + 下方预测结论/依据/建议 */}
        <div className="order-1 space-y-5 lg:order-2 lg:col-span-8">
          {error && (
            <div role="alert" className="qm-badge-danger p-4 text-sm leading-6">
              {error}
            </div>
          )}

          {hint && (
            <div role="status" className="qm-badge-warn p-4 text-xs leading-6 sm:text-sm">
              {hint}
            </div>
          )}

          {loading && !result && (
            <div className="qm-card flex min-h-72 flex-col items-center justify-center p-8 text-center">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--qm-primary)] border-t-transparent" />
              <p className="mt-4 text-sm font-medium text-[var(--qm-ink)]">正在初始化排盘引擎并推演预测结论…</p>
              <p className="mt-1 text-xs text-[var(--qm-muted)]">首次加载本地 Python 引擎约需数秒，随后预测瞬时响应</p>
            </div>
          )}

          {result && (
            <>
              {/* 1. 盘头信息卡（位置不变） */}
              <section className="qm-card p-5" aria-label="盘头信息">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-[var(--qm-primary)]">盘头总览</h2>
                    {loading && (
                      <span className="text-xs text-[var(--qm-secondary)] animate-pulse">推演更新中…</span>
                    )}
                  </div>
                  <span className="text-xs text-[var(--qm-muted)]">{result.timeConvention}</span>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
                  <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-3 py-2">
                    <div className="text-[11px] text-[var(--qm-muted)]">四柱干支</div>
                    <div className="qm-serif mt-0.5 text-sm font-semibold text-[var(--qm-ink)]">
                      {result.header.ganzhi}
                    </div>
                  </div>
                  <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-3 py-2">
                    <div className="text-[11px] text-[var(--qm-muted)]">局式与节气</div>
                    <div className="qm-serif mt-0.5 text-sm font-semibold text-[var(--qm-primary)]">
                      {result.header.ju_name}
                      {result.header.term ? ` · ${result.header.term}` : '（手工定局）'}
                    </div>
                  </div>
                  <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-3 py-2">
                    <div className="text-[11px] text-[var(--qm-muted)]">值符 / 值使</div>
                    <div className="mt-0.5 text-sm font-semibold text-[var(--qm-ink)]">
                      {result.header.值符.join('·')} / {result.header.值使.join('·')}
                    </div>
                  </div>
                  <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-3 py-2">
                    <div className="text-[11px] text-[var(--qm-muted)]">旬首与旬空</div>
                    <div className="mt-0.5 text-sm font-semibold text-[var(--qm-ink)]">
                      {result.header.旬首}旬（空 {result.header.旬空地支}）
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. 九宫格盘面与交互宫位拆解（位置不变） */}
              <section ref={gridRef} className="qm-card p-4 sm:p-6" aria-label="九宫四层盘面">
                <JiuGongGrid
                  cells={result.cells}
                  selectedPalace={selectedCell?.palace}
                  mainSymbolPalace={mainSymbolPalace}
                  onPalaceClick={(cell) =>
                    setSelectedCell((prev) => (prev?.palace === cell.palace ? null : cell))
                  }
                />

                {selectedCell && (
                  <PalaceInspectionCard
                    key={selectedCell.palace}
                    cell={selectedCell}
                    isMainSymbol={
                      Boolean(mainSymbolPalace) && Number(mainSymbolPalace) === selectedCell.palace
                    }
                    onClose={() => setSelectedCell(null)}
                  />
                )}
              </section>

              {/* 3. 盘面导出与存入复盘册操作条 */}
              <div className="qm-card px-4 py-3">
                <ChartActions
                  result={result}
                  gridRef={gridRef}
                  saved={saved}
                  onSave={handleSaveToCasebook}
                />
              </div>

              {/* 4. 排盘下方直接展示：预测结论 + 分条分析依据 + 行动建议 + 年命重断/追问 */}
              <VerdictAnalysisSection
                key={`${result.time}-${result.question}`}
                result={result}
                loading={loading}
                birthYear={birthYear}
                setBirthYear={setBirthYear}
                targetBirthYear={targetBirthYear}
                setTargetBirthYear={setTargetBirthYear}
                gender={gender}
                setGender={setGender}
                yearChangeBanner={yearChangeBanner}
                setYearChangeBanner={setYearChangeBanner}
                onUpdateYearLife={handleUpdateYearLifeFromReport}
              />
            </>
          )}

          {/* 进阶工具台：本地复盘册 + 终身局 + 截图核盘 + 转宫比较（默认折叠） */}
          <details className="qm-card p-5" open={saved || undefined}>
            <summary className="cursor-pointer text-sm font-semibold text-[var(--qm-primary)]">
              进阶工具与本地预测复盘册（终身局 · 转宫对照 · 外部截图核盘 · 复盘存档）
            </summary>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                ['cases', '本地复盘册'],
                ['lifetime', '终身局候选'],
                ['compare', '转宫条件比较'],
                ['review', '外部截图核盘'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setExtraMode(id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    extraMode === id ? 'qm-btn-primary' : 'qm-btn-outline'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <AdvancedShijia
              key={extraMode}
              mode={extraMode}
              casebookVersion={casebookVersion}
              initialTime={(result?.time || formatStamp(beijingClock())).replace(' ', 'T')}
            />
          </details>

          {/* 兼容旧版浏览器历史样本导出 */}
          {legacyRecords.length > 0 && (
            <details className="qm-card p-5">
              <summary className="cursor-pointer text-xs font-semibold text-[var(--qm-muted)]">
                早期版本浏览器复盘存档（{legacyRecords.length} 条 · 独立保留不混算）
              </summary>
              <div className="mt-3 space-y-2 text-xs text-[var(--qm-ink-soft)]">
                {legacyRecords.map((item, i) => (
                  <div key={item.id || i} className="border-t border-[var(--qm-border-soft)] pt-2">
                    {item.question || '未填写问题'} · {item.date || item.createdAt || ''}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => exportLegacyCsv(legacyRecords)}
                className="qm-btn-outline mt-3 px-3 py-1.5 text-xs font-medium"
              >
                导出早期样本 CSV
              </button>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
