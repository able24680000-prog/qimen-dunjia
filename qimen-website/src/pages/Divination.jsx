import { useState, useCallback, useRef, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import JiuGongGrid from '../components/JiuGongGrid'
import ChartActions from '../components/ChartActions'
import PalaceInspectionCard from '../components/divination/PalaceInspectionCard'
import TimeSelectorForm from '../components/divination/TimeSelectorForm'
import VerdictAnalysisSection from '../components/divination/VerdictAnalysisSection'
import EngineLoadingCard from '../components/divination/EngineLoadingCard'
import {
  CATEGORY_MAP,
  DEFAULT_QUESTION_BY_PURPOSE,
  DEFAULT_OUTCOME_BY_PURPOSE,
  PURPOSE_OPTIONS,
  inferPurposeFromQuestion,
  beijingClock,
  formatStamp,
} from '../components/divination/divinationUtils'
import { appendCasebookRecord } from '../lib/casebookStorage'
import { safeId } from '../lib/lunar'
import { runQimen, subscribeEngineProgress } from '../lib/browserEngine'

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
  const [engineProgress, setEngineProgress] = useState({ stage: 'runtime', percent: 32 })
  const [selectedCell, setSelectedCell] = useState(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => subscribeEngineProgress(setEngineProgress), [])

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
      const v = result.verdict
      const summaryText = v
        ? `【${v.tag} · ${v.tendencyLabel}】${v.conclusion}\n\n建议：\n${(v.actions || []).join('\n')}`
        : result.report
      appendCasebookRecord({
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
      setSaved(true)
      return true
    } catch {
      return false
    }
  }, [result])

  const handleFocusPalace = useCallback(
    (palaceNum) => {
      const target = result?.cells?.find((c) => Number(c.palace) === Number(palaceNum))
      if (!target) return
      setSelectedCell(target)
      const el = document.getElementById(`palace-cell-${target.palace}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    [result]
  )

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

          {loading && !result && <EngineLoadingCard progress={engineProgress} />}

          {result && (
            <article className="qm-card overflow-hidden">
              {/* 1. 盘头总览 + 右上角轻巧快捷工具 */}
              <section
                className="border-b border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-4 py-4 sm:px-6"
                aria-label="盘头信息"
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="qm-serif text-base font-bold text-[var(--qm-primary)] sm:text-lg">
                      {result.header.ju_name}
                      {result.header.term ? ` · ${result.header.term}` : '（手工定局）'}
                    </h2>
                    <span className="qm-serif border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5 text-xs font-medium text-[var(--qm-ink)]">
                      {result.header.ganzhi}
                    </span>
                    {loading && (
                      <span className="text-xs text-[var(--qm-secondary)] animate-pulse">推演更新中…</span>
                    )}
                  </div>
                  <ChartActions
                    compact
                    result={result}
                    gridRef={gridRef}
                    saved={saved}
                    onSave={handleSaveToCasebook}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--qm-muted)]">
                  <span>
                    值符：<b className="font-semibold text-[var(--qm-ink)]">{result.header.值符.join('·')}</b>
                  </span>
                  <span>
                    值使：<b className="font-semibold text-[var(--qm-ink)]">{result.header.值使.join('·')}</b>
                  </span>
                  <span>
                    旬首：<b className="font-semibold text-[var(--qm-ink)]">{result.header.旬首}旬（空 {result.header.旬空地支}）</b>
                  </span>
                  <span className="sm:ml-auto">{result.timeConvention}</span>
                </div>
              </section>

              {/* 2. 九宫格盘面与交互宫位拆解（同卡内，位置不变） */}
              <section ref={gridRef} className="px-4 pt-5 pb-4 sm:px-6" aria-label="九宫四层盘面">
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

              {/* 3. 无缝承接：紧贴定调条 + 预测结论 + 分条依据 + 行动建议 + 年命重断/追问 */}
              <VerdictAnalysisSection
                key={`${result.time}-${result.question}`}
                embedded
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
                onFocusPalace={handleFocusPalace}
              />

              {/* 4. 自然收尾：读完断语后的完整导出与存入复盘册操作栏 */}
              <footer className="border-t border-[var(--qm-border)] bg-[var(--qm-surface-2)]/70 px-4 py-4 sm:px-6">
                <ChartActions
                  result={result}
                  gridRef={gridRef}
                  saved={saved}
                  onSave={handleSaveToCasebook}
                />
                {saved && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-3.5 py-2 text-xs text-[var(--qm-ink-soft)]">
                    <span>已存入本地复盘册，可随时前往补充现实反馈或使用终身局 / 截图核盘。</span>
                    <Link
                      to="/tools?tab=cases"
                      className="font-semibold text-[var(--qm-primary)] underline-offset-4 hover:underline"
                    >
                      前往复盘工具查看 →
                    </Link>
                  </div>
                )}
              </footer>
            </article>
          )}
        </div>
      </div>
    </div>
  )
}
