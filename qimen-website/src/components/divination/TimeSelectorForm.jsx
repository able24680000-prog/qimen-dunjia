import { useState, useCallback } from 'react'
import { fromLunarDateAsync } from '../../lib/lunar'
import { yearToGanzhiPreview } from '../../lib/aiFollowUp'
import {
  SHI_CHEN,
  PURPOSE_OPTIONS,
  QUICK_PURPOSES,
  QUESTION_TEMPLATES,
  beijingClock,
  formatSolarDate,
  formatStamp,
  getShiChenIndex,
  inferPurposeFromQuestion,
} from './divinationUtils'

export default function TimeSelectorForm({
  onSubmit,
  loading,
  initialQuestion = '',
  initialPurpose = '综合',
  initialOutcome = '',
  birthYear,
  setBirthYear,
  targetBirthYear,
  setTargetBirthYear,
  gender,
  setGender,
  onValidationHint,
}) {
  const [calendarType, setCalendarType] = useState('solar')
  const [purpose, setPurpose] = useState(() => initialPurpose)
  const [question, setQuestion] = useState(() => initialQuestion)
  const [outcome, setOutcome] = useState(() => initialOutcome)
  const [horizon, setHorizon] = useState('')
  const [urgency, setUrgency] = useState('待核')
  const [firstMover, setFirstMover] = useState('待核')

  const [solarDate, setSolarDate] = useState(() => formatSolarDate(beijingClock()))
  const [shiChenIndex, setShiChenIndex] = useState(() => getShiChenIndex(beijingClock()))
  const [ziHour, setZiHour] = useState(() => (beijingClock().getHours() === 23 ? 23 : 0))
  const [exactTime, setExactTime] = useState(() => formatStamp(beijingClock()).slice(11))

  const [lunarYear, setLunarYear] = useState('')
  const [lunarMonth, setLunarMonth] = useState('')
  const [lunarDay, setLunarDay] = useState('')
  const [isLeapMonth, setIsLeapMonth] = useState(false)

  const [manual, setManual] = useState(false)
  const [manualGanzhi, setManualGanzhi] = useState('')
  const [manualJu, setManualJu] = useState('')
  const [trueSolar, setTrueSolar] = useState(false)
  const [longitude, setLongitude] = useState('')
  const [ziMode, setZiMode] = useState('change')
  const [juMethod, setJuMethod] = useState('chaibu')
  const [topic, setTopic] = useState('')
  const [primary, setPrimary] = useState('')
  const [stage, setStage] = useState('')
  const [asker, setAsker] = useState('')
  const [subject, setSubject] = useState('')

  const buildPayloadOptions = useCallback(
    (overrides = {}) => ({
      manual,
      manualGanzhi,
      purpose,
      question: question.trim(),
      yearLife: birthYear.trim(),
      targetYearLife: targetBirthYear.trim(),
      outcome: outcome.trim(),
      horizon: horizon.trim(),
      urgency,
      firstMover,
      trueSolar,
      longitude,
      ziMode,
      juMethod,
      manualJu: manualJu.trim(),
      gender,
      topic: topic.trim(),
      primary: primary.trim(),
      stage: stage.trim(),
      asker: asker.trim(),
      subject: subject.trim(),
      ...overrides,
    }),
    [
      manual,
      manualGanzhi,
      purpose,
      question,
      birthYear,
      targetBirthYear,
      outcome,
      horizon,
      urgency,
      firstMover,
      trueSolar,
      longitude,
      ziMode,
      juMethod,
      manualJu,
      gender,
      topic,
      primary,
      stage,
      asker,
      subject,
    ]
  )

  const handleUseCurrentTime = useCallback(() => {
    const now = beijingClock()
    setCalendarType('solar')
    setSolarDate(formatSolarDate(now))
    setShiChenIndex(getShiChenIndex(now))
    setZiHour(now.getHours() === 23 ? 23 : 0)
    setExactTime(formatStamp(now).slice(11))
    onSubmit(now, buildPayloadOptions())
  }, [buildPayloadOptions, onSubmit])

  const handleSubmit = useCallback(async () => {
    if (!exactTime || !/^\d{2}:\d{2}$/.test(exactTime)) {
      onValidationHint?.('请选择有效的起局时刻（HH:MM）。')
      return
    }
    const [hour, minute] = exactTime.split(':').map(Number)
    let date

    if (calendarType === 'solar') {
      if (!solarDate) {
        onValidationHint?.('请选择公历预测日期。')
        return
      }
      const [year, month, day] = solarDate.split('-').map(Number)
      date = new Date(year, month - 1, day, hour, minute, 0)
    } else {
      if (!lunarYear || !lunarMonth || !lunarDay) {
        onValidationHint?.('请完整填写农历年、月、日。')
        return
      }
      try {
        date = await fromLunarDateAsync(
          parseInt(lunarYear, 10),
          parseInt(lunarMonth, 10),
          parseInt(lunarDay, 10),
          hour,
          minute,
          isLeapMonth
        )
      } catch {
        onValidationHint?.('农历日期转换失败，请核对年月日及闰月选项。')
        return
      }
    }

    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      onValidationHint?.('所选日期无效，请检查后重试。')
      return
    }

    onSubmit(date, buildPayloadOptions())
  }, [
    exactTime,
    calendarType,
    solarDate,
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeapMonth,
    buildPayloadOptions,
    onSubmit,
    onValidationHint,
  ])

  const inputCls =
    'w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3.5 py-2.5 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-muted)] transition-colors'
  const labelCls = 'mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[var(--qm-primary)]'

  const selfGzPreview = yearToGanzhiPreview(birthYear)
  const targetGzPreview = yearToGanzhiPreview(targetBirthYear)

  return (
    <div className="space-y-4">
      {/* 历法切换 */}
      <div>
        <span className={labelCls}>1. 选择预测时间</span>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['solar', '公历日期'],
            ['lunar', '农历转换'],
          ].map(([val, text]) => (
            <button
              key={val}
              type="button"
              onClick={() => setCalendarType(val)}
              className={`py-2 text-xs font-semibold transition-colors ${
                calendarType === val ? 'qm-btn-primary' : 'qm-btn-outline'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {/* 公历或农历日期 */}
      {calendarType === 'solar' ? (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="div-solar-date" className="mb-1 block text-[11px] text-[var(--qm-muted)]">
              日期
            </label>
            <input
              id="div-solar-date"
              type="date"
              value={solarDate}
              onChange={(e) => setSolarDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="div-exact-time" className="mb-1 block text-[11px] text-[var(--qm-muted)]">
              北京时间（精确到分）
            </label>
            <input
              id="div-exact-time"
              type="time"
              aria-label="精确北京时间"
              className={inputCls}
              value={exactTime}
              onChange={(e) => {
                setExactTime(e.target.value)
                const [h, m] = e.target.value.split(':').map(Number)
                if (Number.isFinite(h) && Number.isFinite(m)) {
                  setShiChenIndex(getShiChenIndex(new Date(2000, 0, 1, h, m)))
                  setZiHour(h === 23 ? 23 : 0)
                }
              }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>农历年</label>
              <input
                type="number"
                placeholder="2026"
                min="1901"
                max="2099"
                value={lunarYear}
                onChange={(e) => setLunarYear(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>农历月</label>
              <input
                type="number"
                placeholder="1-12"
                min="1"
                max="12"
                value={lunarMonth}
                onChange={(e) => setLunarMonth(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>农历日</label>
              <input
                type="number"
                placeholder="1-30"
                min="1"
                max="30"
                value={lunarDay}
                onChange={(e) => setLunarDay(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-xs text-[var(--qm-ink-soft)]">
              <input
                type="checkbox"
                checked={isLeapMonth}
                onChange={(e) => setIsLeapMonth(e.target.checked)}
              />
              <span>闰月</span>
            </label>
            <input
              type="time"
              aria-label="农历起局时间"
              className={`${inputCls} max-w-36`}
              value={exactTime}
              onChange={(e) => setExactTime(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* 时辰快捷选择 */}
      <div>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
          {SHI_CHEN.map((sc, idx) => (
            <button
              key={sc.label}
              type="button"
              title={sc.range}
              onClick={() => {
                setShiChenIndex(idx)
                const h = idx === 0 ? ziHour : sc.value
                setExactTime(`${String(h).padStart(2, '0')}:00`)
              }}
              className={`py-1.5 text-xs transition-colors ${
                shiChenIndex === idx ? 'qm-btn-primary font-semibold' : 'qm-btn-outline'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        {shiChenIndex === 0 && (
          <label className="mt-2 block text-xs text-[var(--qm-ink-soft)]">
            早晚子时区分
            <select
              className={`${inputCls} mt-1`}
              value={ziHour}
              onChange={(e) => {
                const h = Number(e.target.value)
                setZiHour(h)
                setExactTime(`${String(h).padStart(2, '0')}:00`)
              }}
            >
              <option value={0}>早子时（当日 00:00–00:59）</option>
              <option value={23}>晚子时（当日 23:00–23:59）</option>
            </select>
          </label>
        )}
      </div>

      {/* 2. 预测分类与选填问题 */}
      <div className="border-t border-[var(--qm-border-soft)] pt-3.5">
        <label htmlFor="div-purpose" className={labelCls}>
          2. 预测方向（不填具体问题也可直接出结论）
        </label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_PURPOSES.map((val) => {
            const opt = PURPOSE_OPTIONS.find((o) => o.value === val)
            return (
              <button
                key={val}
                type="button"
                onClick={() => setPurpose(val)}
                className={`px-2.5 py-1 text-xs transition-colors ${
                  purpose === val ? 'qm-btn-primary font-semibold' : 'qm-btn-outline'
                }`}
              >
                {opt?.short || val}
              </button>
            )
          })}
        </div>
        <select
          id="div-purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          className={inputCls}
        >
          {PURPOSE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <label htmlFor="div-question" className={`${labelCls} mt-3`}>
          一句话描述想测的事（选填）
        </label>
        <textarea
          id="div-question"
          rows={2}
          maxLength={120}
          value={question}
          onChange={(e) => {
            const val = e.target.value
            setQuestion(val)
            if (val.trim().length >= 2) {
              const guessed = inferPurposeFromQuestion(val)
              if (guessed !== '综合') setPurpose(guessed)
            }
          }}
          placeholder="例如：这段感情怎么样？/ 近期换工作能否顺利？（留空也可直接点击下方预测）"
          className={`${inputCls} resize-none`}
        />

        {/* 年命与性别（直接支持填出生年份如 1997 / 1964） */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="div-self-year" className="mb-1 block text-[11px] font-medium text-[var(--qm-ink-soft)]">
              本人出生年{selfGzPreview ? `(${selfGzPreview})` : ''}
            </label>
            <input
              id="div-self-year"
              type="text"
              maxLength={12}
              placeholder="如 1997"
              value={birthYear}
              onChange={(e) => setBirthYear(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="div-target-year" className="mb-1 block text-[11px] font-medium text-[var(--qm-ink-soft)]">
              对方出生年{targetGzPreview ? `(${targetGzPreview})` : ''}
            </label>
            <input
              id="div-target-year"
              type="text"
              maxLength={12}
              placeholder="选填"
              value={targetBirthYear}
              onChange={(e) => setTargetBirthYear(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="div-gender" className="mb-1 block text-[11px] font-medium text-[var(--qm-ink-soft)]">
              本人性别
            </label>
            <select
              id="div-gender"
              className={inputCls}
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">不限</option>
              <option value="女">女</option>
              <option value="男">男</option>
            </select>
          </div>
        </div>

        {/* 快捷问题示范 */}
        <div className="mt-3">
          <span className="text-[11px] font-medium text-[var(--qm-muted)]">典型场景一键体验：</span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {QUESTION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setPurpose(tpl.purpose)
                  setQuestion(tpl.text)
                  if (tpl.birthYear) setBirthYear(tpl.birthYear)
                  if (tpl.gender) setGender(tpl.gender)
                }}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2 py-1 text-[11px] text-[var(--qm-ink-soft)] transition-colors hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)]"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 提交操作主按钮 */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          id="btn-current-time"
          type="button"
          disabled={loading}
          onClick={handleUseCurrentTime}
          className="qm-btn-outline py-2.5 text-xs font-semibold disabled:opacity-50 sm:text-sm"
        >
          此刻正时预测
        </button>
        <button
          id="btn-run-divination"
          type="button"
          disabled={loading}
          onClick={handleSubmit}
          className="qm-btn-primary py-2.5 text-xs font-semibold disabled:opacity-50 sm:text-sm"
        >
          {loading ? '正在推演…' : '立即预测'}
        </button>
      </div>

      {/* 高级设置折叠区（全部选填，不阻断预测） */}
      <details className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)]">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-[var(--qm-primary)]">
          <span>更多专业选填参数</span>
          <span className="font-normal text-[var(--qm-muted)]">期限 · 真太阳时 · 手工四柱</span>
        </summary>
        <div className="grid gap-3 border-t border-[var(--qm-border-soft)] p-3.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[var(--qm-ink-soft)]">
              观察期限（锚定应期）
              <input
                className={`${inputCls} mt-1`}
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
                placeholder="如：本月底前 / 1个月内"
                maxLength={80}
              />
            </label>
            <label className="text-[var(--qm-ink-soft)]">
              自定义复盘指标
              <input
                className={`${inputCls} mt-1`}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="选填，留空自动匹配"
                maxLength={200}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-[var(--qm-ink-soft)]">
              事项急缓
              <select
                className={`${inputCls} mt-1`}
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
              >
                {['待核', '急', '缓'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="text-[var(--qm-ink-soft)]">
              行动先后
              <select
                className={`${inputCls} mt-1`}
                value={firstMover}
                onChange={(e) => setFirstMover(e.target.value)}
              >
                {['待核', '本人', '对方', '双方未动', '同动'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 text-[var(--qm-ink)]">
            <input
              type="checkbox"
              checked={trueSolar}
              onChange={(e) => setTrueSolar(e.target.checked)}
            />
            <span>按起局地经度校正真太阳时</span>
          </label>
          {trueSolar && (
            <label className="text-[var(--qm-ink-soft)]">
              起局地经度（东经为正，如北京 116.41）
              <input
                type="number"
                min="-180"
                max="180"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className={`${inputCls} mt-1`}
              />
            </label>
          )}

          <label className="text-[var(--qm-ink-soft)]">
            晚子时换日口径
            <select
              className={`${inputCls} mt-1`}
              value={ziMode}
              onChange={(e) => setZiMode(e.target.value)}
            >
              <option value="change">23:00 换日（拆补主流口径）</option>
              <option value="keep">00:00 换日（晚子不换日）</option>
            </select>
          </label>

          <label className="text-[var(--qm-ink-soft)]">
            定局方法
            <select
              className={`${inputCls} mt-1`}
              value={juMethod}
              onChange={(e) => setJuMethod(e.target.value)}
            >
              <option value="chaibu">拆补法（默认 · 交节换局）</option>
              <option value="zhirun">置闰法（张志春《神奇之门》超神≥9天置闰）</option>
            </select>
          </label>

          <label className="text-[var(--qm-ink-soft)]">
            手工指定局式（可选，如 阴遁九局）
            <input
              className={`${inputCls} mt-1`}
              value={manualJu}
              onChange={(e) => setManualJu(e.target.value)}
              placeholder="留空则按所选定局法自动起局"
            />
          </label>

          <label className="flex items-center gap-2 text-[var(--qm-ink)]">
            <input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} />
            <span>手工输入四柱干支起局（须同时填手工局式）</span>
          </label>
          {manual && (
            <label className="text-[var(--qm-ink-soft)]">
              手工四柱
              <input
                className={`${inputCls} mt-1`}
                value={manualGanzhi}
                onChange={(e) => setManualGanzhi(e.target.value)}
                placeholder="丙午年 甲午月 丁卯日 丙午时"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            {[
              [topic, setTopic, '明确细分问项'],
              [primary, setPrimary, '指定主用神'],
              [asker, setAsker, '问者（代问时）'],
              [subject, setSubject, '所测人（代问时）'],
            ].map(([val, setter, lbl]) => (
              <label key={lbl} className="text-[var(--qm-ink-soft)]">
                {lbl}
                <input
                  className={`${inputCls} mt-1`}
                  value={val}
                  onChange={(e) => setter(e.target.value)}
                />
              </label>
            ))}
          </div>
          <label className="text-[var(--qm-ink-soft)]">
            当前事项阶段备注
            <input
              className={`${inputCls} mt-1`}
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              placeholder="如：已提交初稿等待终审"
            />
          </label>
        </div>
      </details>
    </div>
  )
}

