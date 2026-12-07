import { Link, useParams } from 'react-router-dom'

const CASES = [
  {
    id: 'career-promotion',
    category: '事业',
    purposeParam: '事业',
    sampleOutcome: '7天内获得上级明确反馈或进入正式考核流程',
    title: '事业晋升与岗位争取',
    question: '近期是否适合主动向管理层争取新的岗位机会？',
    method: '取开门为岗位与单位通道，值符看主导决策层态度，日干看求测人承接状态，值使看签批与流程执行。',
    signals: [
      '开门或景门得吉星吉神且不逢空：适合备齐材料主动表达诉求',
      '值符、值使落宫实在且生助日干：组织内部确有窗口与资源支撑',
      '白虎、玄武或惊门临用神宫：谨防流程摩擦、口头画饼或职责不清',
    ],
    verdict:
      '若开门宫与值使宫同向得力，倾向于“可有序推进争取”；若开门表面吉而值使逢空或门迫，仅作“意向信号初显，正式流程尚未落定”处理。',
    confidence:
      '信号集中条件：开门、值符、值使至少两项相生得助且无严重四害。分歧降级条件：值使逢空、犯太岁（年干克日干）或现实尚无汇报入口。',
    advice:
      '信号集中时，整理量化成果与交接方案，预约正式沟通；若值使受阻或逢空，先补齐业绩凭据与同级协同，待窗口填实再提。',
    verify: [
      '3–7 天内是否收到上级明确回应或排期节点',
      '沟通后是否进入具体的编制、职责或考核讨论',
      '推进阻力是否与盘面提示的门迫/空亡环节吻合',
    ],
    review: '复盘标准：出现实质性流程推进或书面反馈记为“命中”；仅有口头鼓励而无下文记为“部分符合”。',
  },
  {
    id: 'financial-investment',
    category: '财务',
    purposeParam: '财运',
    sampleOutcome: '合同关键风控与回款条款落实为书面盖章文本',
    title: '项目投入与财务风控',
    question: '当前这项合作投入是否具备稳健推进与回款条件？',
    method: '取生门看利润空间，戊看本金安全，开门/六合看合同交易通道，玄武与旬空核验对方信息真伪。',
    signals: [
      '生门旺相生助日干且戊不入墓击刑：具备正常商业回报基础',
      '玄武、螣蛇与旬空同见于资金或时干宫：高度警惕账目水分或承诺落空',
      '戊加辛（青龙折足）或戊落震三击刑：严防本金损耗与中途被动追加',
    ],
    verdict:
      '生门得吉只代表存在收益线索，绝不等同于重仓无风险；一旦资金干受刑入墓或见玄武空亡，一律降级为“信息待核验，暂缓大额出资”。',
    confidence:
      '信号集中条件：生门、戊干、值使通道同向稳健，且现实合同权责清晰。降级条件：玄武临财、时干逢空或缺乏明确退出机制。',
    advice:
      '即便盘面有利，仍须坚持分期拨付、以阶段验收绑定付款；盘面见凶害时，优先做尽职调查与现金流压力测试，不以单盘替代商业风控。',
    verify: [
      '观察期内对方是否愿意将口头承诺写入正式违约责任条款',
      '首笔小额试单或对账结算是否准时履约',
      '市场报价或合作方资质是否出现盘面预警的隐情反转',
    ],
    review: '复盘标准：回款节点、合同兑现度与风险暴露点按事前记录核对；商业决策盈亏须独立承担现实风控责任。',
  },
  {
    id: 'relationship-repair',
    category: '关系',
    purposeParam: '婚姻',
    sampleOutcome: '对方正面回应并在低压力场景下顺畅交流',
    title: '感情沟通与关系修复',
    question: '近期主动破冰沟通，双方关系是否有缓和修复空间？',
    method: '取六合看关系纽带，休门看柔和沟通通道，乙奇与庚金分看男女双方落宫生克冲合，值使看实际互动落地。',
    signals: [
      '乙庚落宫相生或比和、六合休门不空：双方情感底子尚存，具备沟通基础',
      '乙庚落宫对冲相克或临死门杜门：当下心门紧闭、抵触情绪较重',
      '六合逢空或乘螣蛇玄武：多有误解猜忌、言不由衷或节奏反复',
    ],
    verdict:
      '乙庚相生而值使偏弱，多为“内心尚有顾念，但现实迈步迟疑”；若乙庚对冲相克且六合逢空，不宜强求短期一步复合。',
    confidence:
      '信号集中条件：乙庚相生、休门六合得用且现实仍保持联络渠道。降级条件：完全断联无入口、双方宫位对冲且门迫。',
    advice:
      '关系基础尚在而执行门弱时，宜采用轻量、不施压的具体事务切入联系；若对冲死杜明显，先给彼此留出冷静缓冲期，忌高频追问。',
    verify: [
      '发出低压力信息后 3–5 天内对方的回复态度与主动度',
      '交流中是否重提旧账争执（对应惊门/螣蛇）还是趋于平和',
      '是否顺利达成下一次具体见面或共同事项约定',
    ],
    review: '复盘标准：按对方实际回应质量与互动温度客观定级，杜绝自我投射式解读。',
  },
  {
    id: 'travel-negotiation',
    category: '出行',
    purposeParam: '出行',
    sampleOutcome: '行程准点顺利且会谈形成书面下一步清单',
    title: '异地差旅与商务洽谈',
    question: '本周赴外地拜访合作方洽谈业务是否顺畅有效？',
    method: '取日干为出行人，时干与目的地宫为所办事项，开门景门看会面洽谈，九天与驿马看途程动象。',
    signals: [
      '日干时干相生、开门景门得吉：旅途平顺且会谈易切入正题',
      '目的地宫生日干宫（事来就人）：对方接待积极、配合度较高',
      '惊门白虎临出行宫或时干逢空：防航班改期、材料遗漏或议题悬而未决',
    ],
    verdict:
      '日时相生配开门驿马，倾向“值得动身当面推进”；若时干空亡或门迫严重，提示单次出访难当场拍板，须定位为前期摸底。',
    confidence:
      '信号集中条件：出行人与事项宫相生、值使不空、双方议程已提前书面确认。降级条件：临时起意无议程、五不遇时伴门迫。',
    advice:
      '动身前预先锁定核心决策人出席时间并备齐备选交通方案；若盘见文书宫逢空，会后务必在 24 小时内发送纪要锁定共识。',
    verify: [
      '出发与返程是否出现临时延误、改签或突发插曲',
      '关键拍板人是否如约到场并讨论实质条款',
      '会后一周内是否按纪要推进下一环节',
    ],
    review: '复盘标准：综合行程顺畅度、核心议题达成度与后续跟进实效三项核验。',
  },
  {
    id: 'health-recovery',
    category: '健康',
    purposeParam: '健康',
    sampleOutcome: '调整作息并复查后客观体检指标与睡眠明显改善',
    title: '身心负荷与调养提醒',
    question: '近期高强度工作下身体疲劳状态能否较快恢复？',
    method: '取日干与年命看自身元气，天芮看疲劳症结部位，天心与乙奇看医疗调理助力，休门生门看恢复条件。',
    signals: [
      '天芮休囚受制或落空（病星反向为利）、休生门生助日干：调养后易恢复',
      '天芮旺相克日干或伴死门白虎：警示透支较重，不宜继续硬扛熬夜',
      '天心、乙奇落宫生助日干：规范就医检查或科学作息干预效果良好',
    ],
    verdict:
      '健康类推演仅作“精力负荷提醒与作息调养视角”，严禁用于猜测具体病名。天芮势强克身时，唯一正确动作是及时前往正规医院体检。',
    confidence:
      '边界原则：任何盘面信号均下级于临床医学检查与执业医师诊断。',
    advice:
      '立即压缩非必要熬夜与高压消耗，按正规体检数据和医嘱安排作息与治疗；切勿因盘面见吉而忽视真实身体不适症状。',
    verify: [
      '7 天内睡眠连续性、日间精力与不适感是否客观改善',
      '正规医院检查指标与医生评估结论',
      '减负调理方案是否真正落实执行',
    ],
    review: '复盘标准：严格以医学复查结果与客观体征为准。',
  },
  {
    id: 'study-rhythm',
    category: '学业',
    purposeParam: '学业',
    sampleOutcome: '模考成绩稳定达标且核心薄弱题型正确率提升',
    title: '资格应试与备考节奏',
    question: '按当前复习方案参加接下来的资格考试能否顺利过关？',
    method: '本人应试取日干为考生、天辅为考院辅导、景门为试卷发挥、丁奇为答题得分点、值使看复习执行力。',
    signals: [
      '天辅、景门、丁奇生助日干且不空：知识吸收扎实、临场表达顺畅',
      '景门入墓或丁奇逢空：容易出现“平时懂、上场笔下卡壳”或计划流于形式',
      '日干临天冲或螣蛇：须防审题粗心、时间分配失衡与考前焦虑',
    ],
    verdict:
      '天辅景门得力时，保持既有节奏强化真题输出即可；若文书试卷宫逢空迫，症结不在智商而在模拟输出训练不足。',
    confidence:
      '信号集中条件：日干旺相、景门天辅得用且近期模考分数稳定在合格线以上。降级条件：文书宫空亡且缺乏限时真题演练。',
    advice:
      '把最后阶段重心从“泛看讲义”转为“限时闭卷模考 + 错题复述”，针对景门/丁奇受阻处重点打磨主观题条理与审题习惯。',
    verify: [
      '接下来两次限时全真模考的客观得分与完卷时间',
      '高频错题本复做时的二次正确率',
      '正式考试成绩公布结果',
    ],
    review: '复盘标准：以模考量化曲线及最终官方成绩单核验。',
  },
]

export default function Cases() {
  const { caseId = '' } = useParams()
  const selectedCase = CASES.find((item) => item.id === caseId)

  if (!caseId) {
    return (
      <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
        <div className="mx-auto max-w-6xl">
          <header className="mb-8 border-b border-[var(--qm-border)] pb-6">
            <div className="mb-2 text-xs font-semibold tracking-[0.2em] text-[var(--qm-secondary)]">
              CASE STUDIES · 取用与验证范式
            </div>
            <h1 className="text-3xl font-semibold tracking-[0.06em] text-[var(--qm-primary)] md:text-4xl">
              奇门拆盘与复盘案例库
            </h1>
            <p className="mt-3 max-w-[68ch] text-sm leading-7 text-[var(--qm-ink-soft)] sm:text-base">
              这里的案例不讲玄虚神断，专注演示如何把现实问题拆解为“主用神定位、四害降权、可执行动作与事前验证指标”。
            </p>
          </header>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {CASES.map((item, index) => (
              <Link
                key={item.id}
                to={`/cases/${item.id}`}
                className="qm-card qm-card-interactive group flex min-h-60 flex-col p-6"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="qm-serif text-xs font-bold tracking-[0.14em] text-[var(--qm-secondary)]">
                    范式 {String(index + 1).padStart(2, '0')} · {item.category}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-base text-[var(--qm-secondary)] transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
                <h2 className="mt-5 text-xl font-semibold text-[var(--qm-primary)]">{item.title}</h2>
                <p className="mt-2 text-sm font-medium leading-6 text-[var(--qm-ink)]">{item.question}</p>
                <p className="mt-3 line-clamp-3 text-xs leading-6 text-[var(--qm-ink-soft)]">{item.method}</p>
                <span className="mt-auto pt-5 text-xs font-semibold text-[var(--qm-secondary)]">
                  阅读拆盘与验证标准
                </span>
              </Link>
            ))}
          </div>

          <section className="qm-card mt-8 flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[var(--qm-primary)]">
                想检索《神奇之门》原著 30 局历史书例？
              </h2>
              <p className="mt-1.5 text-sm leading-7 text-[var(--qm-ink-soft)]">
                排盘页底部的“进阶研习与本地案例复盘册”已内置张志春原著结构化书例检索器，支持按事项域与断法标签反查。
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link to="/divination" className="qm-btn-primary px-4 py-2.5 text-xs font-semibold sm:text-sm">
                前往排盘与原著检索
              </Link>
              <Link
                to="/knowledge/judgement-basis"
                className="qm-btn-outline px-4 py-2.5 text-xs font-semibold sm:text-sm"
              >
                查阅断语规则表
              </Link>
            </div>
          </section>
        </div>
      </div>
    )
  }

  if (!selectedCase) {
    return (
      <div className="mx-auto min-h-[70vh] max-w-4xl px-4 py-12 sm:px-6">
        <div className="qm-card p-6">
          <h1 className="text-2xl font-semibold text-[var(--qm-primary)]">未找到该案例</h1>
          <p className="mt-2 text-sm text-[var(--qm-ink-soft)]">案例地址可能已更新，请返回案例索引重新选择。</p>
          <Link
            to="/cases"
            className="mt-4 inline-flex text-xs font-semibold text-[var(--qm-secondary)] hover:text-[var(--qm-primary)]"
          >
            ← 返回案例索引
          </Link>
        </div>
      </div>
    )
  }

  const caseIndex = CASES.findIndex((item) => item.id === selectedCase.id)
  const previousCase = CASES[caseIndex - 1]
  const nextCase = CASES[caseIndex + 1]
  const tryUrl = `/divination?purpose=${encodeURIComponent(
    selectedCase.purposeParam
  )}&question=${encodeURIComponent(selectedCase.question)}&outcome=${encodeURIComponent(
    selectedCase.sampleOutcome
  )}`

  return (
    <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
      <article className="mx-auto max-w-4xl">
        <header className="mb-8 border-b border-[var(--qm-border)] pb-6">
          <div className="mb-2 text-xs font-semibold tracking-[0.18em] text-[var(--qm-secondary)]">
            范式 {String(caseIndex + 1).padStart(2, '0')} · {selectedCase.category}类拆盘
          </div>
          <h1 className="text-3xl font-semibold tracking-[0.05em] text-[var(--qm-primary)] md:text-4xl">
            {selectedCase.title}
          </h1>
          <p className="mt-3 text-base font-medium leading-7 text-[var(--qm-ink)] sm:text-lg">
            示范问句：{selectedCase.question}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link to={tryUrl} className="qm-btn-primary px-4 py-2 text-xs font-semibold sm:text-sm">
              带入此问法立即实排 →
            </Link>
            <Link
              to="/cases"
              className="qm-btn-outline px-4 py-2 text-xs font-semibold sm:text-sm"
            >
              ← 返回全部案例
            </Link>
          </div>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="qm-card p-5 md:col-span-2">
            <h2 className="text-base font-semibold text-[var(--qm-primary)]">一、取用神方法</h2>
            <p className="mt-2 text-sm leading-7 text-[var(--qm-ink-soft)]">{selectedCase.method}</p>
          </section>

          <section className="qm-card p-5">
            <h2 className="text-base font-semibold text-[var(--qm-primary)]">二、关键盘面信号对照</h2>
            <ul className="mt-3 space-y-2.5">
              {selectedCase.signals.map((signal) => (
                <li
                  key={signal}
                  className="border-t border-[var(--qm-border-soft)] pt-2.5 text-sm leading-7 text-[var(--qm-ink-soft)] first:border-t-0 first:pt-0"
                >
                  · {signal}
                </li>
              ))}
            </ul>
          </section>

          <section className="qm-card p-5">
            <h2 className="text-base font-semibold text-[var(--qm-primary)]">三、分层次判断口径</h2>
            <p className="mt-2.5 text-sm leading-7 text-[var(--qm-ink-soft)]">{selectedCase.verdict}</p>
            <div className="mt-3 border-t border-[var(--qm-border-soft)] pt-3 text-xs leading-6 text-[var(--qm-muted)]">
              {selectedCase.confidence}
            </div>
          </section>

          <section className="qm-badge-accent p-5 md:col-span-2">
            <h2 className="text-base font-semibold">四、现实行动策略建议</h2>
            <p className="mt-2 text-sm leading-7">{selectedCase.advice}</p>
          </section>

          <section className="qm-card p-5 md:col-span-2">
            <h2 className="text-base font-semibold text-[var(--qm-primary)]">五、事前验证指标与复盘标准</h2>
            <ol className="mt-3 grid gap-3 md:grid-cols-3">
              {selectedCase.verify.map((point, index) => (
                <li
                  key={point}
                  className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4 text-xs leading-6 text-[var(--qm-ink)]"
                >
                  <span className="mb-1.5 block font-semibold text-[var(--qm-secondary)]">
                    观察指标 0{index + 1}
                  </span>
                  {point}
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-[var(--qm-border-soft)] pt-3 text-xs leading-6 text-[var(--qm-muted)]">
              {selectedCase.review}
            </p>
          </section>
        </div>

        <nav aria-label="案例翻页" className="mt-6 grid gap-3 sm:grid-cols-2">
          {previousCase ? (
            <Link
              to={`/cases/${previousCase.id}`}
              className="qm-card qm-card-interactive p-4"
            >
              <span className="block text-xs text-[var(--qm-muted)]">← 上一个范式</span>
              <span className="mt-1 block text-sm font-semibold text-[var(--qm-primary)]">
                {previousCase.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {nextCase && (
            <Link
              to={`/cases/${nextCase.id}`}
              className="qm-card qm-card-interactive p-4 text-right"
            >
              <span className="block text-xs text-[var(--qm-muted)]">下一个范式 →</span>
              <span className="mt-1 block text-sm font-semibold text-[var(--qm-primary)]">
                {nextCase.title}
              </span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  )
}
