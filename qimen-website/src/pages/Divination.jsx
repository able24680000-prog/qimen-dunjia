import { useState, useCallback, useRef, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdvancedShijia from '../components/AdvancedShijia'
import JiuGongGrid from '../components/JiuGongGrid'
import ChartActions from '../components/ChartActions'
import { runQimen } from '../lib/browserEngine'
import { JIU_GONG, GATE_NATURE, STAR_NATURE, GOD_NATURE } from '../lib/palace-meta'
import { fromLunarDateAsync, safeId } from '../lib/lunar'
import {
  askFollowUpQuestion,
  detectYearLifeChange,
  loadAiConfig,
  saveAiConfig,
  yearToGanzhiPreview,
} from '../lib/aiFollowUp'

const SHI_CHEN = [
  { label: '子时', value: 0, range: '23:00–01:00' },
  { label: '丑时', value: 1, range: '01:00–03:00' },
  { label: '寅时', value: 3, range: '03:00–05:00' },
  { label: '卯时', value: 5, range: '05:00–07:00' },
  { label: '辰时', value: 7, range: '07:00–09:00' },
  { label: '巳时', value: 9, range: '09:00–11:00' },
  { label: '午时', value: 11, range: '11:00–13:00' },
  { label: '未时', value: 13, range: '13:00–15:00' },
  { label: '申时', value: 15, range: '15:00–17:00' },
  { label: '酉时', value: 17, range: '17:00–19:00' },
  { label: '戌时', value: 19, range: '19:00–21:00' },
  { label: '亥时', value: 21, range: '21:00–23:00' },
]

const PURPOSE_OPTIONS = [
  { value: '综合', label: '综合时运（不限事项，输入时间直断）', short: '综合时运' },
  { value: '婚姻', label: '婚姻感情', short: '婚姻感情' },
  { value: '事业', label: '事业工作', short: '事业工作' },
  { value: '财运', label: '财运投资', short: '财运投资' },
  { value: '健康', label: '身心健康', short: '身心健康' },
  { value: '学业', label: '考试学业', short: '考试学业' },
  { value: '官司', label: '诉讼协商', short: '诉讼协商' },
  { value: '出行', label: '出行迁徙', short: '出行迁徙' },
  { value: '走失', label: '寻人寻物', short: '寻人寻物' },
  { value: '择吉', label: '择吉行事', short: '择吉行事' },
  { value: '天气', label: '晴雨气象', short: '晴雨气象' },
  { value: '风水阳宅', label: '阳宅环境', short: '阳宅环境' },
  { value: '风水阴宅', label: '阴宅堪舆', short: '阴宅堪舆' },
]

const QUICK_PURPOSES = ['综合', '婚姻', '事业', '财运', '健康', '学业']

const CATEGORY_MAP = {
  事业: '事业官运',
  财运: '求财',
  婚姻: '婚姻',
  健康: '健康',
  学业: '考试',
  官司: '官司',
  出行: '出行',
  走失: '走失',
  择吉: '择吉',
  天气: '天气',
  风水阳宅: '风水阳宅',
  风水阴宅: '风水阴宅',
}

const DEFAULT_QUESTION_BY_PURPOSE = {
  事业: '当前工作事业与所谋事项推进前景如何？',
  财运: '当前求财合作、投资或款项回收走势如何？',
  婚姻: '当前所问这段感情关系状态与后续发展如何？',
  健康: '当前所测人身心状态与恢复走势如何？',
  学业: '本次考试或评审发挥与通过前景如何？',
  官司: '当前纠纷博弈或协商诉讼的走势如何？',
  出行: '本次出行差旅或迁移行程是否顺畅？',
  走失: '所寻之人或失物目前方位线索与寻回前景如何？',
  择吉: '在所选时间推进该事项是否合宜顺遂？',
  天气: '所问时段晴雨气象趋势如何？',
  风水阳宅: '当前所测阳宅居住环境气场状态如何？',
  风水阴宅: '当前所测阴宅环境气场状态如何？',
}

const DEFAULT_OUTCOME_BY_PURPOSE = {
  事业: '获得明确推进反馈或落实岗位流程',
  财运: '实现稳健收益或款项顺利到账',
  婚姻: '双方正向沟通回应且关系实质升温',
  健康: '客观体征平稳改善并按医嘱恢复',
  学业: '临场发挥稳定并达到合格录取标准',
  官司: '争议达成合理裁决或书面和解方案',
  出行: '行程平安准点且顺利办妥目标事项',
  走失: '锁定目标方位线索并顺利寻回',
  择吉: '事项按计划平稳启动落地',
  天气: '以实际气象观测结果核验',
  风水阳宅: '结合实地采光动线与居住体验核验',
  风水阴宅: '结合实地专业勘定结果核验',
}

const QUESTION_TEMPLATES = [
  {
    purpose: '婚姻',
    label: '问感情走势',
    text: '目前未婚，在与异性交往但未确定关系，这段感情怎么样？',
    birthYear: '1997',
    gender: '女',
  },
  {
    purpose: '事业',
    label: '问工作去留',
    text: '现公司发展受限，近期主动争取新岗位或换工作是否顺利？',
    birthYear: '',
    gender: '',
  },
  {
    purpose: '财运',
    label: '问投资回款',
    text: '朋友推荐的短期项目能否投入，资金与回款有风险吗？',
    birthYear: '',
    gender: '',
  },
  {
    purpose: '健康',
    label: '问健康调养',
    text: '近期家里长辈病情状态怎么样，调理恢复需要注意什么？',
    birthYear: '',
    gender: '',
  },
]

const KNOWLEDGE_QUERY_BY_LABEL = {
  九星: '九星',
  八门: '八门',
  八神: '八神',
  天盘: '天盘地盘',
  地盘: '天盘地盘',
  宫性: '单宫九步断法',
  四害: '四害排查',
  主客: '主客关系',
  伏吟反吟: '伏吟反吟',
}

const KNOWLEDGE_QUERY_BY_GEJU_TYPE = {
  keying: '天盘地盘',
  fuyin: '伏吟',
  fanyin: '反吟',
  menpo: '八门',
  jixing: '格局',
  rumu: '格局',
  kongwang: '空亡',
  maxing: '驿马',
  yongshen: '取用神',
  zhifu: '值符值使',
  zhishi: '值符值使',
}

const LEGACY_REVIEW_KEY = 'qimen-review-records-v1'
const CASEBOOK_KEY = 'shijia-v26-casebook'

function inferPurposeFromQuestion(question) {
  const q = String(question || '').trim()
  if (!q) return '综合'
  if (/感情|恋爱|男朋友|女朋友|老公|老婆|复合|挽回|结婚|领证|婚姻|分手|暗恋|异性|相亲/.test(q)) return '婚姻'
  if (/身体|病情|生病|病人|手术|康复|治疗|症状|体检|医院|生命危险|癌症/.test(q)) return '健康'
  if (/尾款|回款|收款|欠款|讨债|赚钱|盈利|利润|投资|借款|贷款|买|交易|生意|财运/.test(q)) return '财运'
  if (/合同|客户|入职|面试|晋升|升职|岗位|工作|签约|公司|去留|跳槽|领导/.test(q)) return '事业'
  if (/考试|复习|录取|成绩|升学|考研|考公|书稿|出版|论文/.test(q)) return '学业'
  if (/出差|出行|旅行|搬家|迁徙|航班/.test(q)) return '出行'
  if (/官司|诉讼|起诉|调解|仲裁|纠纷|胜诉/.test(q)) return '官司'
  if (/丢了|走失|遗失|被盗|钥匙|钱包|手机|宠物|找不到/.test(q)) return '走失'
  if (/阳宅|房子|住宅|买房|入住/.test(q)) return '风水阳宅'
  if (/阴宅|祖坟|墓地/.test(q)) return '风水阴宅'
  if (/下雨|晴天|天气|台风/.test(q)) return '天气'
  if (/开业|择日|动土|开工/.test(q)) return '择吉'
  return '综合'
}

function beijingClock() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const get = (key) => parts.find((item) => item.type === key)?.value
  return new Date(
    Number(get('year')),
    Number(get('month')) - 1,
    Number(get('day')),
    Number(get('hour')),
    Number(get('minute'))
  )
}

function formatSolarDate(date) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function formatStamp(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

function getShiChenIndex(date) {
  const hour = date.getHours()
  if (hour === 23 || hour === 0) return 0
  return Math.floor((hour + 1) / 2)
}

function makeKnowledgeUrl(query) {
  return `/knowledge?q=${encodeURIComponent(query)}`
}

function buildKnowledgeLinks(cell) {
  if (!cell) return []
  const links = []
  const seen = new Set()
  const add = (label, query) => {
    if (!query || seen.has(query)) return
    seen.add(query)
    links.push({ label, query })
  }

  if (cell.star) add(cell.star === '芮禽' ? '天芮·天禽' : cell.star, KNOWLEDGE_QUERY_BY_LABEL.九星)
  if (cell.gate) add(cell.gate, KNOWLEDGE_QUERY_BY_LABEL.八门)
  if (cell.god) add(cell.god, KNOWLEDGE_QUERY_BY_LABEL.八神)
  if (cell.keying?.length) add('十干克应', KNOWLEDGE_QUERY_BY_GEJU_TYPE.keying)
  add('单宫九步', KNOWLEDGE_QUERY_BY_LABEL.宫性)
  add('主客关系', KNOWLEDGE_QUERY_BY_LABEL.主客)
  add('四害排查', KNOWLEDGE_QUERY_BY_LABEL.四害)
  if (cell.void) add('旬空', KNOWLEDGE_QUERY_BY_GEJU_TYPE.kongwang)
  if (cell.horse) add('驿马', KNOWLEDGE_QUERY_BY_GEJU_TYPE.maxing)
  if (cell.fuyin) add('伏吟', KNOWLEDGE_QUERY_BY_GEJU_TYPE.fuyin)
  if (cell.fanyin) add('反吟', KNOWLEDGE_QUERY_BY_GEJU_TYPE.fanyin)
  if (cell.roles?.includes('值符') || cell.roles?.includes('值使')) {
    add('值符值使', KNOWLEDGE_QUERY_BY_GEJU_TYPE.zhifu)
  }
  if (cell.roles?.some((r) => ['日干', '时干'].includes(r))) {
    add('取用神', KNOWLEDGE_QUERY_BY_GEJU_TYPE.yongshen)
  }
  return links.slice(0, 9)
}

function loadLegacyRecords() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(LEGACY_REVIEW_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function exportLegacyCsv(records) {
  if (!records.length) return
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const headers = ['记录时间', '问题', '目的', '局数', '参考置信度', '推测结论', '复盘结果']
  const rows = records.map((r) => [
    r.createdAt || r.date || '',
    r.question || '未填写',
    r.purpose || '',
    r.ju || '',
    r.confidence ? `${r.confidence}%` : '',
    r.decision || '',
    r.outcome || '',
  ])
  const csv = [headers.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n')
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `qimen-legacy-reviews-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

function PalaceInspectionCard({ cell, isMainSymbol, onClose }) {
  const [showExpert, setShowExpert] = useState(false)
  if (!cell) return null

  const gongKey = String(cell.palace)
  const gongInfo = JIU_GONG[gongKey] || {}
  const isCenter = cell.palace === 5
  const starDisplay = cell.star === '芮禽' ? '天芮 · 天禽' : cell.star || '—'
  const knowledgeLinks = buildKnowledgeLinks(cell)

  const harms = [
    cell.void && '旬空（事体虚悬或待冲填）',
    cell.jixing && '六仪击刑（防内耗与规则别扭）',
    cell.rumu && '墓库候选（结合月令辨入库收藏或入墓受困）',
    cell.menpo && '门迫（门克宫，推进阻力偏大）',
  ].filter(Boolean)

  const nineSteps = [
    ['1. 宫性打底', `${gongInfo.fullName || gongKey}（${gongInfo.direction} · 五行属${gongInfo.element}）：${gongInfo.nature}`],
    ['2. 神定性', cell.god ? `${cell.god}临宫：${GOD_NATURE[cell.god] || cell.godOrient || '参看外部助阻。'}` : '中宫无独立八神，随寄宫参看。'],
    ['3. 星定势', cell.star ? `${starDisplay}：${STAR_NATURE[cell.star] || cell.starOrient || '参看天时大势。'}` : '天禽寄宫，随天芮所在宫合参。'],
    ['4. 门定行', cell.gate ? `${cell.gate}（${cell.menRelation || '平'}）：${GATE_NATURE[cell.gate] || '参看人事通道。'}` : '中五无门，执行通道看值使门与寄宫。'],
    [
      '5. 干定事（主客关系）',
      cell.keying?.length
        ? cell.keying
            .map((r) => `${r.组合}「${r.格局} · ${r.吉凶}」（${r.位置}，天盘${r.天盘干}为客 / 地盘${r.地盘干}为主）`)
            .join('；')
        : `地盘原干 ${cell.earth?.join('、') || '—'}，随寄宫合参。`,
    ],
    ['6. 四害排查', harms.length ? harms.join('；') : '本宫未见旬空、击刑、入墓或门迫等显著四害减分项。'],
    [
      '7. 远近定速',
      isCenter
        ? '中枢之位，按寄宫内外盘判定远近快慢。'
        : `本宫属${cell.innerOuter}（内盘主近主快，外盘主远主慢）${
            cell.fuyin ? '；当前伴伏吟，节奏宜放缓。' : cell.fanyin ? '；当前伴反吟，防往复变动。' : '。'
          }`,
    ],
  ]

  return (
    <section className="mt-5 border-t border-[var(--qm-border)] pt-4 animate-fadeIn" aria-label="选中宫位解读">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="qm-serif text-lg font-bold text-[var(--qm-primary)]">
              {gongInfo.fullName || `${gongKey}宫`}
            </h3>
            <span className="text-xs text-[var(--qm-muted)]">
              {gongInfo.direction} · 五行{gongInfo.element}
              {cell.innerOuter ? ` · ${cell.innerOuter}` : ''}
            </span>
            {isMainSymbol && (
              <span className="bg-[var(--qm-primary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--qm-on-primary)]">
                本问主用神宫
              </span>
            )}
            {(cell.roles || []).map((role) => (
              <span
                key={role}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--qm-primary)]"
              >
                {role}
              </span>
            ))}
          </div>
          {cell.organ && (
            <p className="mt-1 text-xs text-[var(--qm-muted)]">传统脏腑部位对应参考：{cell.organ}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[var(--qm-muted)] hover:text-[var(--qm-primary)]"
        >
          收起详情 ✕
        </button>
      </div>

      {/* 四层速览条 */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ['八神', isCenter ? '中枢' : cell.god || '—'],
          ['九星', isCenter ? '天禽寄宫' : starDisplay],
          ['八门', isCenter ? '—' : `${cell.gate || '—'}${cell.menRelation ? ` · ${cell.menRelation}` : ''}`],
          ['天地盘干', `天 ${cell.heaven?.join('、') || '—'} / 地 ${cell.earth?.join('、') || '—'}`],
        ].map(([label, val]) => (
          <div
            key={label}
            className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-3 py-2 text-xs"
          >
            <span className="block text-[11px] text-[var(--qm-muted)]">{label}</span>
            <strong className="mt-0.5 block font-semibold text-[var(--qm-ink)]">{val}</strong>
          </div>
        ))}
      </div>

      {/* 十干克应与四害摘要 */}
      {!isCenter && cell.keying?.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {cell.keying.map((row, idx) => (
            <div
              key={`${row.组合}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-3 py-2 text-xs"
            >
              <div>
                <strong className="font-semibold text-[var(--qm-primary)]">
                  {row.组合} · {row.格局}
                </strong>
                <span className="ml-2 text-[var(--qm-muted)]">（{row.位置}）</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={
                    row.吉凶 === '大吉' || row.吉凶 === '吉'
                      ? 'qm-badge-accent px-2 py-0.5 font-semibold'
                      : row.吉凶 === '大凶' || row.吉凶 === '凶'
                        ? 'qm-badge-danger px-2 py-0.5 font-semibold'
                        : 'border border-[var(--qm-border-soft)] px-2 py-0.5 text-[var(--qm-muted)]'
                  }
                >
                  {row.吉凶}
                </span>
                {row.击刑 && <span className="qm-badge-danger px-1.5 py-0.5">六仪击刑</span>}
                {row.墓库候选 && (
                  <span className="qm-badge-warn px-1.5 py-0.5">
                    {row.墓库依据?.join('/') || '墓库候选'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 展开单宫九步断法 */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowExpert((v) => !v)}
          className="qm-btn-outline px-3.5 py-1.5 text-xs font-semibold"
        >
          {showExpert ? '收起专业断法拆解' : '展开九步专业断法'}
        </button>
        <span className="text-[11px] text-[var(--qm-muted)]">
          单宫象意须与本问主用神、月令旺衰合参，不可凭单宫独断吉凶
        </span>
      </div>

      {showExpert && (
        <div className="mt-3 space-y-2 border-t border-[var(--qm-border-soft)] pt-3">
          <div className="text-xs font-semibold text-[var(--qm-secondary)]">
            单宫九步断法拆解（宫性打底 → 神星门干 → 主客关系 → 四害排查 → 远近定速）
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {nineSteps.map(([stepTitle, text]) => (
              <div
                key={stepTitle}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-3 text-xs leading-6"
              >
                <div className="font-semibold text-[var(--qm-primary)]">{stepTitle}</div>
                <p className="mt-1 text-[var(--qm-ink-soft)]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 关联知识回链 */}
      {knowledgeLinks.length > 0 && (
        <div className="mt-3 border-t border-[var(--qm-border-soft)] pt-3">
          <div className="text-xs font-semibold text-[var(--qm-muted)]">关联知识回链</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {knowledgeLinks.map(({ label, query }) => (
              <Link
                key={`${query}-${label}`}
                to={makeKnowledgeUrl(query)}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2.5 py-1 text-xs font-medium text-[var(--qm-secondary)] transition-colors hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)]"
              >
                {label} ↗
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

function TimeSelectorForm({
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
            手工指定局式（可选，如 阴遁九局）
            <input
              className={`${inputCls} mt-1`}
              value={manualJu}
              onChange={(e) => setManualJu(e.target.value)}
              placeholder="留空则自动拆补定局"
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

function VerdictAnalysisSection({
  result,
  loading,
  birthYear,
  setBirthYear,
  targetBirthYear,
  setTargetBirthYear,
  gender,
  setGender,
  yearChangeBanner,
  setYearChangeBanner,
  onUpdateYearLife,
}) {
  const verdict = result?.verdict
  const st = result?.structured
  const scope = result?.scope

  const [followInput, setFollowInput] = useState('')
  const [followLoading, setFollowLoading] = useState(false)
  const [followHistory, setFollowHistory] = useState([])

  const [showAiModal, setShowAiModal] = useState(false)
  const [aiConfig, setAiConfig] = useState(loadAiConfig)

  if (!verdict) return null

  const badgeClass =
    verdict.tendencyLevel === 'good'
      ? 'qm-badge-accent'
      : verdict.tendencyLevel === 'caution'
        ? 'qm-badge-danger'
        : 'qm-badge-warn'

  const selfMeta = verdict.yearLifeInfo?.self
  const targetMeta = verdict.yearLifeInfo?.target

  const handleApplyYearLife = async (nextSelf, nextTarget, nextGender, customNote) => {
    const cleanSelf = String(nextSelf || '').trim()
    const cleanTarget = String(nextTarget || '').trim()
    const ok = await onUpdateYearLife?.({
      yearLife: cleanSelf,
      targetYearLife: cleanTarget,
      gender: nextGender,
    })
    if (ok) {
      const parts = []
      if (cleanSelf) {
        parts.push(
          `本人年命为 ${cleanSelf}${yearToGanzhiPreview(cleanSelf) ? `（${yearToGanzhiPreview(cleanSelf)}）` : ''}`
        )
      }
      if (cleanTarget) {
        parts.push(
          `对方年命为 ${cleanTarget}${yearToGanzhiPreview(cleanTarget) ? `（${yearToGanzhiPreview(cleanTarget)}）` : ''}`
        )
      }
      setYearChangeBanner?.(
        customNote ||
          (parts.length
            ? `已结合最新年命（${parts.join('，')}）重新推演下方预测结论与宫位生克。`
            : '已清除年命附加项，恢复按日干与时干基础盘面推演。')
      )
    }
  }

  const handleSendFollowUp = async (e) => {
    e?.preventDefault()
    const q = followInput.trim()
    if (!q || followLoading) return
    setFollowInput('')

    const ylIntent = detectYearLifeChange(q)
    if (ylIntent) {
      const nextSelf = ylIntent.selfYear || birthYear
      const nextTarget = ylIntent.targetYear || targetBirthYear
      setBirthYear(nextSelf)
      setTargetBirthYear(nextTarget)
      setFollowLoading(true)
      try {
        await handleApplyYearLife(
          nextSelf,
          nextTarget,
          gender,
          `已响应追问「${q}」，结合新的年命重新刷新整份断局结论与依据。`
        )
        setFollowHistory((prev) => [
          ...prev,
          { role: 'user', content: q },
          {
            role: 'assistant',
            source: 'local',
            content:
              '已为你切换新的出生年命并同步更新上方的【结论】【分析依据】与【行动建议】——请重点查看“结合出生年命核验根本气场与内在矛盾”一节的变化。',
          },
        ])
      } finally {
        setFollowLoading(false)
      }
      return
    }

    setFollowLoading(true)
    const nextHist = [...followHistory, { role: 'user', content: q }]
    setFollowHistory(nextHist)
    try {
      const res = await askFollowUpQuestion({
        question: q,
        result,
        history: followHistory,
        aiConfig,
      })
      setFollowHistory([...nextHist, { role: 'assistant', source: res.source, content: res.answer }])
    } catch (err) {
      const fallback = await askFollowUpQuestion({
        question: q,
        result,
        history: followHistory,
        aiConfig: { enabled: false },
      })
      setFollowHistory([
        ...nextHist,
        {
          role: 'assistant',
          source: 'local',
          content: `${err.message || '外部接口连接失败'}（已自动使用本地盘面引擎为你解答）：\n${fallback.answer}`,
        },
      ])
    } finally {
      setFollowLoading(false)
    }
  }

  const cleanReport = (result.report || '')
    .replace(/信心高/g, '信号较集中')
    .replace(/信心中/g, '信号有分歧')
    .replace(/信心低/g, '信号不足')
    .replace(/由 LLM 复核/g, '需结合现实条件人工复核')

  return (
    <section className="qm-card p-5 sm:p-7 animate-fadeIn" aria-label="奇门预测分析结果">
      {/* 顶部问项摘要条 */}
      <div className="mb-5 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-medium text-[var(--qm-ink)]">
            <span className="font-semibold text-[var(--qm-primary)]">【{verdict.tag}】</span>
            {result.question
              ? result.question
              : `按 ${result.time}（${result.header?.ju_name || ''}）起局推演当前时局走势`}
          </div>
          <span className={`px-3 py-1 text-xs font-semibold ${badgeClass}`}>
            {verdict.tendencyLabel}
          </span>
        </div>

        {(selfMeta || targetMeta || result.gender) && (
          <div className="mt-2 flex flex-wrap gap-2 border-t border-[var(--qm-border-soft)] pt-2 text-xs text-[var(--qm-ink-soft)]">
            {result.gender && <span>求测性别：{result.gender}</span>}
            {selfMeta && (
              <span className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5">
                本人年命：{selfMeta.label}（落{selfMeta.palace}）
              </span>
            )}
            {targetMeta && (
              <span className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5">
                对方年命：{targetMeta.label}（落{targetMeta.palace}）
              </span>
            )}
          </div>
        )}
      </div>

      {yearChangeBanner && (
        <div className="qm-badge-accent mb-5 px-4 py-2.5 text-xs leading-6">
          {yearChangeBanner}
        </div>
      )}

      {/* 标题栏 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--qm-primary)] pb-3">
        <div>
          <h2 className="qm-serif text-xl font-bold text-[var(--qm-primary)]">玄枢智能断盘分析结果</h2>
          <p className="mt-0.5 text-xs text-[var(--qm-muted)]">{verdict.headline}</p>
        </div>
        {loading && <span className="text-xs text-[var(--qm-secondary)] animate-pulse">正在重新推演…</span>}
      </div>

      {/* 一、核心预测结论 */}
      <div className="mt-5">
        <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">预测结论</h3>
        <p className="mt-2 text-sm leading-7 text-[var(--qm-ink)] sm:text-[15px] sm:leading-8">
          {verdict.conclusion}
        </p>
      </div>

      {/* 二、分条分析依据 */}
      <div className="mt-6 border-t border-[var(--qm-border-soft)] pt-5">
        <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">分析依据</h3>
        <div className="mt-3.5 space-y-5">
          {(verdict.grounds || []).map((group) => (
            <div key={group.title} className="space-y-2">
              <h4 className="text-sm font-semibold text-[var(--qm-ink)]">{group.title}</h4>
              <ul className="space-y-2 pl-4 text-xs leading-6 text-[var(--qm-ink-soft)] sm:text-sm sm:leading-7">
                {(group.bullets || []).map((bullet, idx) => (
                  <li key={idx} className="list-disc">
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* 三、行动建议与应期提示 */}
      <div className="mt-6 border-t border-[var(--qm-border-soft)] pt-5">
        <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">玄枢提示与行动建议</h3>
        {verdict.adviceIntro && (
          <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)] sm:text-sm sm:leading-7">
            {verdict.adviceIntro}
          </p>
        )}
        <div className="mt-3 space-y-2 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4 text-xs leading-6 text-[var(--qm-ink)] sm:text-sm sm:leading-7">
          {(verdict.actions || []).map((act, idx) => (
            <p key={idx}>{act}</p>
          ))}
        </div>
      </div>

      {/* 四、快捷切换年命重断条（参考图改年命体验） */}
      <div className="mt-6 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--qm-primary)]">
            结合出生年命微调重断（输入四位年份自动换算干支，如 1997 / 1999 / 1964）
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            type="text"
            maxLength={12}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            placeholder="本人出生年 如 1997"
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          />
          <input
            type="text"
            maxLength={12}
            value={targetBirthYear}
            onChange={(e) => setTargetBirthYear(e.target.value)}
            placeholder="对方出生年 如 1995（选填）"
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          >
            <option value="">本人性别（不限）</option>
            <option value="女">女</option>
            <option value="男">男</option>
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleApplyYearLife(birthYear, targetBirthYear, gender)}
            className="qm-btn-primary px-3 py-2 text-xs font-semibold disabled:opacity-50"
          >
            结合新年命重断
          </button>
        </div>
      </div>

      {/* 五、继续追问（默认本地即时盘面应答 + 预留 AI 大模型追问接口） */}
      <div className="mt-5 border-t border-[var(--qm-border-soft)] pt-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--qm-primary)]">
            针对本盘继续追问（支持问应期时间、有利方位、对方心态、资金风控，或输入“年命改为1999”）
          </span>
          <button
            type="button"
            onClick={() => setShowAiModal((v) => !v)}
            className="text-xs font-medium text-[var(--qm-secondary)] hover:text-[var(--qm-primary)]"
          >
            {aiConfig.enabled ? '● AI 大模型接口已启用（设置）' : '⚙ AI 追问接口设置（预留）'}
          </button>
        </div>

        {showAiModal && (
          <div className="mb-3 space-y-2.5 border border-[var(--qm-border)] bg-[var(--qm-surface-2)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--qm-primary)]">
              预留 AI 大模型深度追问接口（兼容 DeepSeek / 通义千问 / OpenAI 接口协议）
            </div>
            <p className="text-[var(--qm-muted)]">
              默认关闭时使用内置本地奇门引擎即时应答（免 Key、零延迟）。开启后将把本局权威排盘数据包发送至您配置的接口进行多轮自由对话（密钥仅保存在当前浏览器本地）。
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={aiConfig.apiUrl}
                onChange={(e) => setAiConfig((c) => ({ ...c, apiUrl: e.target.value }))}
                placeholder="https://api.deepseek.com/v1/chat/completions"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="password"
                value={aiConfig.apiKey}
                onChange={(e) => setAiConfig((c) => ({ ...c, apiKey: e.target.value }))}
                placeholder="输入 API Key (sk-...)"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={aiConfig.model}
                onChange={(e) => setAiConfig((c) => ({ ...c, model: e.target.value }))}
                placeholder="模型名 如 deepseek-chat"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[var(--qm-ink)]">
                <input
                  type="checkbox"
                  checked={aiConfig.enabled}
                  onChange={(e) => setAiConfig((c) => ({ ...c, enabled: e.target.checked }))}
                />
                <span>启用外部 AI 大模型回答追问</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  saveAiConfig(aiConfig)
                  setShowAiModal(false)
                }}
                className="qm-btn-primary px-3 py-1.5 text-xs font-semibold"
              >
                保存接口配置
              </button>
            </div>
          </div>
        )}

        {followHistory.length > 0 && (
          <div className="mb-3 space-y-2.5">
            {followHistory.map((item, index) => (
              <div
                key={index}
                className={
                  item.role === 'user'
                    ? 'ml-auto max-w-[88%] border border-[var(--qm-accent-border)] bg-[var(--qm-accent-soft)] px-3.5 py-2 text-xs text-[var(--qm-ink)] sm:text-sm'
                    : 'border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-4 py-3 text-xs leading-6 whitespace-pre-wrap text-[var(--qm-ink)] sm:text-sm sm:leading-7'
                }
              >
                {item.content}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendFollowUp} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="text"
              maxLength={200}
              value={followInput}
              onChange={(e) => setFollowInput(e.target.value)}
              placeholder="有疑问？继续追问（例如：大概什么时候有转机？需要注意哪个方位？对方心里怎么想？）"
              className="w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3.5 py-2.5 pr-14 text-xs text-[var(--qm-ink)] sm:text-sm"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[var(--qm-muted)]">
              {followInput.length}/200
            </span>
          </div>
          <button
            type="submit"
            disabled={followLoading || !followInput.trim()}
            className="qm-btn-primary shrink-0 px-5 py-2.5 text-xs font-semibold disabled:opacity-50 sm:text-sm"
          >
            {followLoading ? '推演中…' : '发送追问'}
          </button>
        </form>
      </div>

      {/* 底层专业核验折叠区（保留应期候选与 v2.6 数据包核对，默认收起不干扰阅读） */}
      {(st || cleanReport) && (
        <details className="mt-5 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)]">
          <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold text-[var(--qm-primary)]">
            展开专业盘面参数核验（主用神计分基线 · 全局盘眼 · 应期候选 · v2.6 数据包）
          </summary>
          <div className="space-y-3 border-t border-[var(--qm-border-soft)] p-4 text-xs leading-6">
            {st && scope && (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-3">
                  <div className="font-semibold text-[var(--qm-primary)]">用神与计分基线</div>
                  <p className="mt-1 text-[var(--qm-ink)]">
                    问项：{scope.问项} ｜ 主用神：{scope.主用神 || '待核'}
                    {scope.主用神宫 ? `（落${scope.主用神宫}）` : ''}
                  </p>
                  {st.tendency && (
                    <p className="mt-1 text-[var(--qm-ink-soft)]">
                      规则倾向：{st.tendency.倾向}（综合得分 {st.tendency.得分 > 0 ? `+${st.tendency.得分}` : st.tendency.得分}）
                    </p>
                  )}
                </div>
                <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-3">
                  <div className="font-semibold text-[var(--qm-primary)]">应期候选与盘眼信号</div>
                  {st.eye?.main && (
                    <p className="mt-1 text-[var(--qm-ink)]">
                      [{st.eye.main.level}] {st.eye.main.tag}：{st.eye.main.desc}
                    </p>
                  )}
                  <p className="mt-1 text-[var(--qm-ink-soft)]">
                    {st.yingqi?.应期线索?.length
                      ? st.yingqi.应期线索.join('；')
                      : '结合现实业务或相处节点分步核验'}
                  </p>
                </div>
              </div>
            )}
            {cleanReport && (
              <pre className="overflow-x-auto border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-3 whitespace-pre-wrap break-words font-sans text-xs leading-6 text-[var(--qm-ink)]">
                {cleanReport}
              </pre>
            )}
          </div>
        </details>
      )}

      <p className="mt-5 border-t border-[var(--qm-border-soft)] pt-3 text-xs leading-6 text-[var(--qm-muted)]">
        {verdict.disclaimer}
      </p>
    </section>
  )
}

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
