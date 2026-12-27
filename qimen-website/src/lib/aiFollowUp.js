/**
 * aiFollowUp.js · 预测报告追问模块（本地盘面智能应答 + 预留大模型 API 接口）
 *
 * 默认无需配置任何 API Key，直接基于当前九宫盘面与 v2.6 断局数据包做本地即时追问解答；
 * 如需开启大模型深度追问，请仅在浏览器「AI 追问接口」本地设置中填入个人 API Key，
 * 或将 VITE_LLM_API_URL 指向服务端代理地址。为防止静态打包泄露密钥，不再从 VITE_* 环境变量读取 API Key。
 */

const AI_CONFIG_KEY = 'qimen-ai-config-v1'
const AI_SESSION_KEY = 'qimen-ai-session-key-v1'

export const AI_PROVIDER_PRESETS = [
  { id: 'deepseek', label: 'DeepSeek', apiUrl: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat' },
  { id: 'openai', label: 'OpenAI', apiUrl: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
  { id: 'openrouter', label: 'OpenRouter', apiUrl: 'https://openrouter.ai/api/v1/chat/completions', model: 'deepseek/deepseek-chat' },
  { id: 'siliconflow', label: '硅基流动', apiUrl: 'https://api.siliconflow.cn/v1/chat/completions', model: 'deepseek-ai/DeepSeek-V3' },
]

const PALACE_DIR_NAME = {
  1: '正北（坎一宫）',
  2: '西南（坤二宫）',
  3: '正东（震三宫）',
  4: '东南（巽四宫）',
  5: '中宫',
  6: '西北（乾六宫）',
  7: '正西（兑七宫）',
  8: '东北（艮八宫）',
  9: '正南（离九宫）',
}

const JIAZI_60 = (() => {
  const g = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
  const b = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  return Array.from({ length: 60 }, (_, i) => g[i % 10] + b[i % 12])
})()

export function yearToGanzhiPreview(input) {
  const s = String(input || '').trim()
  if (!s) return ''
  const m = s.match(/^(19\d{2}|20\d{2})年?$/)
  if (m) {
    const y = Number(m[1])
    if (y >= 1901 && y <= 2099) return `${JIAZI_60[(y - 4) % 60]}年`
  }
  return ''
}

export function loadAiConfig() {
  const envUrl = import.meta.env?.VITE_LLM_API_URL || ''
  const envModel = import.meta.env?.VITE_LLM_MODEL || 'deepseek-chat'
  const defaultUrl = envUrl || 'https://api.deepseek.com/v1/chat/completions'
  if (typeof window === 'undefined') {
    return { apiUrl: defaultUrl, apiKey: '', model: envModel, enabled: false }
  }
  let sessionKey = ''
  try {
    sessionKey = (window.sessionStorage.getItem(AI_SESSION_KEY) || '').trim()
  } catch {
    // ignore sessionStorage access errors
  }
  try {
    const saved = JSON.parse(window.localStorage.getItem(AI_CONFIG_KEY) || 'null')
    if (saved && typeof saved === 'object') {
      // 自动迁移并清除旧版遗留在 localStorage 中的明文 apiKey
      let apiKey = sessionKey
      if (!apiKey && typeof saved.apiKey === 'string' && saved.apiKey.trim()) {
        apiKey = saved.apiKey.trim()
        try {
          window.sessionStorage.setItem(AI_SESSION_KEY, apiKey)
          window.localStorage.setItem(
            AI_CONFIG_KEY,
            JSON.stringify({ apiUrl: saved.apiUrl || defaultUrl, model: saved.model || envModel, enabled: Boolean(saved.enabled) })
          )
        } catch {
          // ignore storage failure
        }
      }
      return {
        apiUrl: saved.apiUrl || defaultUrl,
        apiKey,
        model: saved.model || envModel,
        enabled: Boolean(saved.enabled && apiKey),
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return {
    apiUrl: defaultUrl,
    apiKey: sessionKey,
    model: envModel,
    enabled: false,
  }
}

export function saveAiConfig(nextConfig) {
  if (typeof window === 'undefined') return
  const apiKey = typeof nextConfig?.apiKey === 'string' ? nextConfig.apiKey.trim() : ''
  const meta = {
    apiUrl: (nextConfig?.apiUrl || '').trim(),
    model: (nextConfig?.model || '').trim(),
    enabled: Boolean(nextConfig?.enabled && apiKey),
  }
  try {
    window.localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(meta))
    if (apiKey) {
      window.sessionStorage.setItem(AI_SESSION_KEY, apiKey)
    } else {
      window.sessionStorage.removeItem(AI_SESSION_KEY)
    }
  } catch {
    // ignore storage failure
  }
}

export function clearAiKey() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(AI_SESSION_KEY)
    const saved = JSON.parse(window.localStorage.getItem(AI_CONFIG_KEY) || 'null')
    if (saved && typeof saved === 'object') {
      window.localStorage.setItem(
        AI_CONFIG_KEY,
        JSON.stringify({ apiUrl: saved.apiUrl || '', model: saved.model || '', enabled: false })
      )
    }
  } catch {
    // ignore
  }
}

/**
 * 识别追问句中是否包含“修改年命/补充出生年”意图，例如：
 * “年命从1997改为1999” / “我是1995年的，对方1993年”
 */
export function detectYearLifeChange(question) {
  const q = String(question || '').trim()
  if (!/(年命|出生|属|19\d{2}|20\d{2})/.test(q)) return null
  if (!/(改|换|我是|本人|自己|对方|男朋友|女朋友|老公|老婆|年命)/.test(q)) return null

  const gzPat = '19\\d{2}|20\\d{2}|[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]'
  const targetMatch = q.match(
    new RegExp(`(?:对方|男方|女方|男朋友|女朋友|伴侣|他|她)[^0-9甲乙丙丁戊己庚辛壬癸]{0,6}(${gzPat})`)
  )
  const changeToMatch = q.match(new RegExp(`(?:改为|换成|改成|变为|是)\\s*(${gzPat})`))
  const years = q.match(/(19\d{2}|20\d{2})/g) || []

  let selfYear = null
  let targetYear = targetMatch ? targetMatch[1] : null

  if (changeToMatch && (!targetYear || changeToMatch[1] !== targetYear)) {
    selfYear = changeToMatch[1]
  } else if (years.length >= 2 && q.includes('改为')) {
    selfYear = years[1]
  } else if (years.length === 1 && !targetYear) {
    selfYear = years[0]
  }

  if (!selfYear && !targetYear) return null
  return { selfYear, targetYear }
}

function findCellByRoleOrSymbol(cells, matcher) {
  return (cells || []).find((c) => c.palace !== 5 && matcher(c))
}

export function answerLocalFollowUp(question, result) {
  const q = String(question || '').trim()
  const cells = result?.cells || []
  const verdict = result?.verdict || {}
  const header = result?.header || {}

  const sgCell = findCellByRoleOrSymbol(cells, (c) => c.roles?.includes('时干'))
  const rgCell = findCellByRoleOrSymbol(cells, (c) => c.roles?.includes('日干'))
  const zfCell = findCellByRoleOrSymbol(cells, (c) => c.roles?.includes('值符'))
  const zsCell = findCellByRoleOrSymbol(cells, (c) => c.roles?.includes('值使'))

  if (result?.category === '天气' || /下雨|有雨|暴雨|阵雨|天晴|放晴|大风|刮风|打雷|降温|天气/.test(q)) {
    const pengCell = findCellByRoleOrSymbol(cells, (c) => String(c.star || '').includes('天蓬'))
    const yingCell = findCellByRoleOrSymbol(cells, (c) => String(c.star || '').includes('天英'))
    const fuCell = findCellByRoleOrSymbol(cells, (c) => String(c.star || '').includes('天辅'))
    return [
      `【晴雨气象核验】${verdict.headline || '以盘面水火晴雨符号消长参看。'}`,
      pengCell
        ? `• 雨师（天蓬）落${PALACE_DIR_NAME[pengCell.palace]}，临${pengCell.gate}·${pengCell.god}${pengCell.void ? '（逢旬空，雨势虚晃难大）' : ''}。`
        : '',
      yingCell
        ? `• 晴象（天英）落${PALACE_DIR_NAME[yingCell.palace]}，临${yingCell.gate}·${yingCell.god}${yingCell.void ? '（逢旬空，多云遮日）' : ''}。`
        : '',
      fuCell
        ? `• 风伯（天辅）落${PALACE_DIR_NAME[fuCell.palace]}${fuCell.horse ? '且临驿马（阵风或气流切换较快）' : '（气流相对平稳）'}。`
        : '',
      '提示：奇门气象仅作传统象数参考，出行请务必以当地实时气象台预报为准。',
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (/什么时候|何时|应期|时间|多久|几月|转机|节点/.test(q)) {
    const voidCells = cells.filter((c) => c.palace !== 5 && c.void).map((c) => PALACE_DIR_NAME[c.palace])
    const horseCell = cells.find((c) => c.palace !== 5 && c.horse)
    return [
      `【应期与转机节点核验】${verdict.timingSummary || '需结合现实推进排期观察。'}`,
      voidCells.length
        ? `盘中旬空落于${voidCells.join('、')}，传统断法中“空亡待填实或对冲冲实之时”往往是悬而未决之事水落石出的转折窗口。`
        : '',
      horseCell
        ? `驿马动星位于${PALACE_DIR_NAME[horseCell.palace]}（临${horseCell.gate}·${horseCell.god}），临马星冲动之日/月易出现消息回传或实质进展。`
        : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (/方位|方向|去哪|哪边|贵人/.test(q)) {
    const goodCells = cells.filter(
      (c) =>
        c.palace !== 5 &&
        ['开门', '生门', '休门'].includes(c.gate) &&
        !c.void &&
        !c.menpo &&
        !['白虎', '玄武'].includes(c.god)
    )
    const warnCells = cells.filter(
      (c) => c.palace !== 5 && (['死门', '惊门'].includes(c.gate) || c.god === '白虎' || c.menpo)
    )
    const goodDirs = goodCells.map((c) => `${PALACE_DIR_NAME[c.palace]}（得${c.gate}·${c.god}）`).join('、')
    const warnDirs = warnCells
      .slice(0, 2)
      .map((c) => `${PALACE_DIR_NAME[c.palace]}（临${c.gate}·${c.god}）`)
      .join('、')
    return (
      `【方位与贵人线索】本局值符主贵人落于${zfCell ? PALACE_DIR_NAME[zfCell.palace] : header.值符?.[1] || '主宫'}。` +
      (goodDirs
        ? `\n有利接洽与借力方位优先参看：${goodDirs}，利沟通求助或推进正事。`
        : '\n当前三吉门多带空迫约束，方位上宜就近稳守，重在挑对人而非远距离折腾。') +
      (warnDirs ? `\n相对需避开硬碰的阻力方位：${warnDirs}。` : '')
    )
  }

  if (/对方|他|她|态度|想法|真心|怎么想/.test(q)) {
    const targetCell = sgCell || zfCell
    if (targetCell) {
      const geju = targetCell.keying?.[0]
      return (
        `【对方状态与心态拆解】盘中以时干宫（${PALACE_DIR_NAME[targetCell.palace]}）映射对方当下态度：` +
        `宫内临「${targetCell.god} · ${targetCell.star} · ${targetCell.gate}」` +
        (geju ? `，成「${geju.组合} · ${geju.格局}」格` : '') +
        `。` +
        (targetCell.void
          ? '\n落宫逢空亡，说明对方目前心里没底、态度摇摆或承诺尚虚，嘴上与实际行动容易脱节。'
          : '\n落宫不空，说明对方态度相对明确，并非纯粹敷衍。') +
        (targetCell.gate === '杜门' || targetCell.god === '太阴'
          ? '\n逢杜门/太阴主藏心事、不愿正面摊牌，越紧逼追问越容易沉默回避，宜用低压力方式侧面观察。'
          : targetCell.god === '白虎' || ['伤门', '惊门'].includes(targetCell.gate)
            ? '\n临白虎或伤惊门，说明对方近期脾气较硬或自带防御刺感，眼下不宜发生正面言语硬顶。'
            : '\n沟通窗口尚未封闭，以具体事项平实切入更容易获得真实回应。')
      )
    }
  }

  if (/钱|财|资金|本金|利润|亏|赚|价格|回款|尾款/.test(q)) {
    const shengCell = findCellByRoleOrSymbol(cells, (c) => c.gate === '生门')
    const wuCell = findCellByRoleOrSymbol(cells, (c) => c.heaven?.includes('戊'))
    return [
      `【财务与资金风控核验】`,
      shengCell
        ? `· 利润看生门：落${PALACE_DIR_NAME[shengCell.palace]}（${shengCell.summary}${shengCell.void ? '，逢空亡提示账面利润暂难落袋' : ''}${shengCell.menpo ? '，门迫提示获利成本偏高' : ''}）。`
        : '',
      wuCell
        ? `· 本金看甲子戊：落${PALACE_DIR_NAME[wuCell.palace]}（${wuCell.summary}${wuCell.jixing ? '，犯六仪击刑，严防本金损耗或资金链卡壳' : ''}${wuCell.rumu ? '，临墓库位，资金易被锁压周转慢' : ''}）。`
        : '',
      `· 建议坚持“先核实条款与回款保障、分批投入设好止损线”，不凭口头预期重仓垫资。`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (result?.category === '官司' || /官司|诉讼|起诉|开庭|判决|仲裁|调解|和解|维权/.test(q)) {
    const kaiCell = findCellByRoleOrSymbol(cells, (c) => c.gate === '开门')
    const jingCell = findCellByRoleOrSymbol(cells, (c) => c.gate === '惊门')
    const heCell = findCellByRoleOrSymbol(cells, (c) => c.god === '六合')
    return [
      `【诉讼与调解博弈核验】`,
      kaiCell
        ? `· 裁决审理看开门：落${PALACE_DIR_NAME[kaiCell.palace]}（${kaiCell.summary}${kaiCell.void ? '，逢空提示审理或裁决结果尚有变数' : ''}）。`
        : '',
      jingCell
        ? `· 争讼口舌看惊门：落${PALACE_DIR_NAME[jingCell.palace]}（${jingCell.summary}${jingCell.void ? '，逢空提示口舌压力易缓和' : ''}）。`
        : '',
      heCell
        ? `· 调解空间看六合：落${PALACE_DIR_NAME[heCell.palace]}（${heCell.summary}）。`
        : '',
      `· 提示：请以书面证据链与执业律师的专业法律意见为准，理性评估诉讼成本与调解方案。`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (result?.category === '出行' || /出行|出差|旅行|航班|高铁|搬家|迁徙|路程/.test(q)) {
    const kaiCell = findCellByRoleOrSymbol(cells, (c) => c.gate === '开门')
    const horseCell = findCellByRoleOrSymbol(cells, (c) => c.horse)
    return [
      `【出行与行程节奏核验】`,
      rgCell ? `· 出行人（日干）落${PALACE_DIR_NAME[rgCell.palace]}（${rgCell.summary}）。` : '',
      kaiCell
        ? `· 行程通道（开门）落${PALACE_DIR_NAME[kaiCell.palace]}（${kaiCell.summary}${kaiCell.void ? '，逢空提示班次或预约易临时变动' : ''}）。`
        : '',
      horseCell ? `· 驿马动星位于${PALACE_DIR_NAME[horseCell.palace]}（临${horseCell.gate}·${horseCell.god}）。` : '',
      `· 建议提前核对证件、车次及实时气象路况，为中转预留充足缓冲时间。`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  return [
    `【针对「${q.slice(0, 32)}」的本盘补充拆解】`,
    rgCell && sgCell
      ? `你当前自身（日干）在${PALACE_DIR_NAME[rgCell.palace]}（${rgCell.summary}），所问事体（时干）在${PALACE_DIR_NAME[sgCell.palace]}（${sgCell.summary}），执行通道值使门在${zsCell ? PALACE_DIR_NAME[zsCell.palace] : '值使宫'}。`
      : '',
    `核心定调仍为「${verdict.tendencyLabel || '审慎择机'}」：${verdict.headline || ''}`,
    verdict.actions?.[0] ? `当下最优先动作：${verdict.actions[0]}` : '',
    `（提示：你也可以直接在上方修改本人/对方出生年份重新断盘，或点击右上角“AI追问接口”配置大模型 Key 开启自由深度对话。）`,
  ]
    .filter(Boolean)
    .join('\n')
}

export async function askFollowUpQuestion({ question, result, history = [], aiConfig }) {
  const cfg = aiConfig || loadAiConfig()
  if (!cfg.enabled || !cfg.apiUrl || !cfg.apiKey) {
    return {
      source: 'local',
      answer: answerLocalFollowUp(question, result),
    }
  }

  const cellsSummary = (result?.cells || [])
    .filter((c) => c.palace !== 5)
    .map(
      (c) =>
        `${PALACE_DIR_NAME[c.palace]}：${c.god || '—'} / ${c.star || '—'} / ${c.gate || '—'} / 天盘${(c.heaven || []).join('')} / 地盘${(c.earth || []).join('')}${c.void ? ' [旬空]' : ''}${c.horse ? ' [驿马]' : ''}${c.roles?.length ? ` (${c.roles.join('、')})` : ''} · ${c.summary || ''}`
    )
    .join('\n')

  const systemPrompt = [
    `你是一位严谨、通俗、理性的时家奇门遁甲（张志春《神奇之门》中五寄坤二 · ${result?.header?.ju_method_label || '拆补法'}）实战分析顾问。`,
    '请严格依据下方由本地引擎排出的【权威盘面数据包】与【初断结论】回答用户追问，绝不允许自行编造或篡改任何九宫落宫、星门神干与空亡数据。',
    '回答风格：直接给出清晰结论、点明对应的盘面宫位与符号依据、给出务实可执行的理性建议；不使用迷信恐吓或绝对化词汇（如必死、必败、邪灵等）。',
    `【盘头】${result?.time || ''}｜${result?.header?.ganzhi || ''}｜${result?.header?.ju_name || ''}｜${result?.timeConvention || ''}`,
    `【初断结论】${result?.verdict?.headline || ''}：${result?.verdict?.conclusion || ''}`,
    cellsSummary ? `【九宫落宫简表】\n${cellsSummary}` : '',
    result?.report ? `【v2.6 盘面数据包】\n${result.report}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((item) => ({
      role: item.role === 'user' ? 'user' : 'assistant',
      content: item.content,
    })),
    { role: 'user', content: question },
  ]

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 25000) : null
  let resp
  try {
    resp = await fetch(cfg.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model || 'deepseek-chat',
        messages,
        temperature: 0.4,
      }),
      signal: controller?.signal,
    })
  } finally {
    if (timer) clearTimeout(timer)
  }

  if (!resp.ok) {
    throw new Error(`AI 接口返回状态 ${resp.status}，已自动回退本地引擎应答。`)
  }
  const data = await resp.json()
  const content = data?.choices?.[0]?.message?.content?.trim()
  if (!content) {
    throw new Error('AI 接口未返回有效文本。')
  }
  return { source: 'ai', answer: content }
}
