export const SHI_CHEN = [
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

export const PURPOSE_OPTIONS = [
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

export const QUICK_PURPOSES = ['综合', '婚姻', '事业', '财运', '健康', '学业']

export const CATEGORY_MAP = {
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

export const DEFAULT_QUESTION_BY_PURPOSE = {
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

export const DEFAULT_OUTCOME_BY_PURPOSE = {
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

export const QUESTION_TEMPLATES = [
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

export const KNOWLEDGE_QUERY_BY_LABEL = {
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

export const KNOWLEDGE_QUERY_BY_GEJU_TYPE = {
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

export const LEGACY_REVIEW_KEY = 'qimen-review-records-v1'

export function inferPurposeFromQuestion(question) {
  const q = String(question || '').trim()
  if (!q) return '综合'
  if (/感情|恋爱|男朋友|女朋友|老公|老婆|复合|挽回|结婚|领证|婚姻|分手|暗恋|异性|相亲|桃花|暧昧/.test(q)) return '婚姻'
  if (/身体|病情|生病|病人|手术|康复|治疗|症状|体检|医院|生命危险|癌症|失眠|调理/.test(q)) return '健康'
  if (/尾款|回款|收款|欠款|讨债|赚钱|盈利|利润|投资|借款|借钱|贷款|买|交易|生意|财运|合伙|理财|股票|基金/.test(q)) return '财运'
  if (/合同|客户|入职|面试|晋升|升职|岗位|工作|签约|公司|去留|跳槽|领导|合作|项目|谈判|职场|创业/.test(q)) return '事业'
  if (/考试|复习|录取|成绩|升学|考研|考公|书稿|出版|论文|答辩|考证/.test(q)) return '学业'
  if (/出差|出行|旅行|旅游|搬家|迁徙|航班|高铁|自驾|出国/.test(q)) return '出行'
  if (/官司|诉讼|起诉|调解|仲裁|纠纷|胜诉|维权|法院|律师/.test(q)) return '官司'
  if (/丢了|走失|遗失|被盗|钥匙|钱包|手机|宠物|找不到|寻人|失物/.test(q)) return '走失'
  if (/阳宅|房子|住宅|买房|租房|入住|装修/.test(q)) return '风水阳宅'
  if (/阴宅|祖坟|墓地|迁坟/.test(q)) return '风水阴宅'
  if (/下雨|有雨|暴雨|阵雨|下雪|晴天|放晴|天气|台风|刮风|大风|降温|升温/.test(q)) return '天气'
  if (/开业|择日|择吉|动土|开工|吉日|选日子/.test(q)) return '择吉'
  return '综合'
}

export function beijingClock() {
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

export function formatSolarDate(date) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function formatStamp(date) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

export function getShiChenIndex(date) {
  const hour = date.getHours()
  if (hour === 23 || hour === 0) return 0
  return Math.floor((hour + 1) / 2)
}

export function makeKnowledgeUrl(query) {
  return `/knowledge?q=${encodeURIComponent(query)}`
}

export function buildKnowledgeLinks(cell) {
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

export function loadLegacyRecords() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(LEGACY_REVIEW_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function exportLegacyCsv(records) {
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

