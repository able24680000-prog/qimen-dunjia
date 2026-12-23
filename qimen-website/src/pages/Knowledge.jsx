import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSearchParams } from 'react-router-dom'
import courses from '../knowledge/maidu-summary.json'
import externalLearning from '../knowledge/external-learning-notes.json'
import externalCatalog from '../knowledge/external-source-catalog.json'
import judgementSentenceTable from '../knowledge/judgement-sentence-table.json'

const learningItems = externalLearning.items.map((item) => ({
  ...item,
  id: `external-${item.id}`,
  desc: item.summary,
  focus: `补充学习 · ${item.category}`,
}))

const [bookCatalog, classicsCatalog] = externalCatalog.sources

const sourceItems = [
  ...bookCatalog.chapters.map((chapter) => ({
    id: `book-${chapter.id}`,
    title: chapter.title,
    category: bookCatalog.name,
    desc: '原始资料章节 · 本站收录 · 尚未逐条校对',
    focus: '外部资料 · 时家转盘',
    sourceUrl: chapter.reference,
    rawUrl: `${import.meta.env.BASE_URL}knowledge-sources/book/qimen-dunjia.txt`,
    sectionId: chapter.sourceSection,
    caution: bookCatalog.caution,
  })),
  ...classicsCatalog.works.flatMap((work, workIndex) =>
    work.chapters.map((chapter, chapterIndex) => ({
      id: `classic-${workIndex}-${chapterIndex}`,
      title: chapter.title,
      category: work.title,
      desc: `${work.title} · 原始资料章节 · 本站收录 · 尚未逐条校对`,
      focus: `外部资料 · ${work.title}`,
      sourceUrl: chapter.url,
      rawUrl: `${import.meta.env.BASE_URL}knowledge-sources/classics/${workIndex}/${chapterIndex}.md`,
      caution: classicsCatalog.caution,
    }))
  ),
]

const allCourses = [...courses, ...learningItems, ...sourceItems]

const COURSE_TEXTS = import.meta.glob('../knowledge/maidu-c*.txt', {
  eager: true,
  import: 'default',
  query: '?raw',
})

const GROUPS = [
  {
    title: '起局依据',
    desc: '先确认时间、节气、阴阳遁、三元与局数。时家奇门尤其要看真实交节时刻，不能只按日期粗分。',
    items: ['真实节气', '阴阳遁', '上中下元', '值符值使'],
  },
  {
    title: '断盘顺序',
    desc: '先定所问，再取用神；先看值符和值使，再看日干、时干、星门神与宫位生克。不要只凭单一符号下结论。',
    items: ['定问题', '取用神', '主客关系', '四害排查'],
  },
  {
    title: '盘面核心',
    desc: '九星看长期资源与天时，八门看事情门路与推进成本，八神看外部助阻和人事状态，天盘地盘看主客关系。',
    items: ['九星', '八门', '八神', '天盘地盘'],
  },
  {
    title: '信号分级',
    desc: '盘内倾向分来自主用神克应、月令旺衰、四害与生克合参，只表示盘内证据一致性，不代表现实概率保证。',
    items: ['信号较集中：小步推进', '信号有分歧：补验条件', '信号不足：暂缓定论', '重大事项依专业意见'],
  },
]

const CORE_TERMS = [
  ['三奇', '乙、丙、丁。分别对应日奇、月奇、星奇，常关联文书契约、策划转机、表达突破与救应通道。'],
  ['六仪', '戊、己、庚、辛、壬、癸。甲木隐遁于六仪之下，由时柱旬首定值符与值使进入九宫运转。'],
  ['八门', '休、生、伤、杜、景、死、惊、开。代表人事行动入口、执行顺畅度与现实推进阻力。'],
  ['九星', '天蓬、天任、天冲、天辅、天英、天芮、天柱、天心、天禽。代表天时背景、资源禀赋与长期气象。'],
  ['八神', '值符、螣蛇、太阴、六合、白虎、玄武、九地、九天。代表突发助阻、信息透明度与动静节奏。'],
  ['九宫', '坎一、坤二、震三、巽四、中五、乾六、兑七、艮八、离九。承载方位、五行生克与内外盘快慢。'],
]

const FOUR_LAYERS = [
  ['地盘', '九宫八卦的空间底盘，按阴阳遁局数顺逆布三奇六仪，作为主方基准。'],
  ['人盘', '以八门为核心，观察事情门路、流程通道、门迫门制与行动代价。'],
  ['天盘', '以九星携原宫奇仪飞布为核心，天盘为客、地盘为主，形成十干克应。'],
  ['神盘', '以八神为核心，观察核心靠山、合作桥梁、虚惊暗耗与攻守时机。'],
]

const PURPOSES = [
  ['事业', '重点看开门、值符、日干、时干与值使。核查岗位单位、上级态度、签批流程与执行落地。'],
  ['财运', '重点看生门（利润）、戊（资本）、伤门与天乙（讨债回款），配合合同条款与现金流风控。'],
  ['婚姻', '重点看六合、休门与乙庚双方落宫生克冲合。先看双方基础，再核沟通阻碍。'],
  ['健康', '重点看日干/年命、天芮（病灶提示）、天心与乙奇（医药）。仅作调养参考，严禁替代就医诊断。'],
  ['学业', '重点看天辅、景门、丁奇与日时干（本人或代测子女）。关注复习执行与考场发挥。'],
]

const STEPS = [
  '核实盘头：确认交节时刻、晚子时换日、阴阳遁局数、值符与值使落宫。',
  '一盘一问：围绕单一事项写清事前可观察结果与验证期限，不混测多事。',
  '专取用神：按具体问项锁定主用神天盘落宫，区分本人自测与代人问测。',
  '辨明主客：以天盘为客、地盘为主，结合行动先后审视主客关系与宫位生克。',
  '四害排查：逐项核对旬空（真空/假空）、墓库候选、六仪击刑与门迫减分项。',
  '事前立据：将主用神倾向、盘眼阻力与应期候选存入本地复盘册，期满按事实核验。',
]

const SINGLE_PALACE_STEPS = [
  ['宫性打底', '先看九宫本性与方位五行，明确事项落入该宫后的天然场域特征。'],
  ['神定性', '八神察事件底色、外部助力、信息真伪与突发变量。'],
  ['星定势', '九星察外部天时、行业环境与月令旺相休囚废。'],
  ['门定行', '八门察执行入口，核对门生宫、宫生门、比和、门迫或门制。'],
  ['干定事', '天盘干为客、地盘干为主，查十干克应八十一格与寄干叠加。'],
  ['主客生克', '比较主用神宫、日干宫、时干宫与值使宫之间的五行生克施受方向。'],
  ['四害排查', '排查旬空、墓库候选、六仪击刑与门迫，评估推进折损与救应条件。'],
  ['旺衰定级', '结合月令节气与十干落宫十二长生，辨明真旺或虚浮。'],
  ['远近定速', '阳遁一八三四为内盘、阴遁九二七六为内盘；内盘主近快，外盘主远慢。'],
]

const JUDGEMENT_BASIS = [
  ['值符', '全局主导、核心授权与高权重支撑', '值符旺相生助用神则有主心骨；值符逢空或受制，先核查上级承诺或核心资源是否悬空。'],
  ['值使', '执行门路、签批流程与落地效率', '值使门不空不迫则通道顺畅；值使逢空或门迫，常表现为流程卡壳或执行滞后。'],
  ['八门', '人事通道顺逆与行动策略', '开休生偏利推进与协调；伤杜死惊提示竞争、保密、停滞或口舌预警。'],
  ['九星', '天时大势与客观条件', '天辅天心天任偏利筹划承载；天蓬天芮天柱提示先控风险、查症结、防口舌。'],
  ['八神', '外部助阻、隐情与攻守节奏', '六合太阴利协商筹备，九地宜守、九天宜动，玄武螣蛇提示核查口头信息水分。'],
  ['空亡', '虚悬、延迟、填实或冲实契机', '用神逢空须分月令旺相（假空待填冲）与休囚受克（真空难落），不可一概断绝。'],
  ['驿马', '变动、出行、催动与转机', '马星只落四维宫（寅申巳亥），临用神宫或逢冲之日多为动态节点。'],
  ['主客关系', '天盘动客与地盘静主的利弊权衡', '客生主利守待、主生客利主动；反吟多动、伏吟多静，须结合现实先后手裁决。'],
]

const PALACE_METHODS = [
  ['坎一宫', '流动、潜藏、智慧、险阻', '水宫主周转与谋算；吉则沟通灵动，受阻则需核查资金暗流与潜在隐患。'],
  ['坤二宫', '厚载、大众、旧事、后勤', '西南土宫主包容与基础；阴阳遁中五皆寄此，常兼看历史遗留细节与团队协同。'],
  ['震三宫', '启动、速度、竞争、突破', '正东木宫主雷厉风行；吉则宜快速起手，凶或击刑则防冲动误伤。'],
  ['巽四宫', '文书、传播、协商、契约', '东南风木主方案与往来；利细化条款，逢空或壬癸击刑防信息反复。'],
  ['中五宫', '枢机统摄、寄宫合参', '转盘中五无门无神，按张志春《神奇之门》标准阴阳遁皆寄坤二宫，核盘时与坤二宫一体参看。'],
  ['乾六宫', '权责、制度、高层、开局', '西北金宫主正规章程与决策层；利依规申报，忌硬碰规则红线。'],
  ['兑七宫', '言辞、商谈、评审、缺口', '正西金宫主口才交涉与契约确认；防口头承诺打折，重要事项务必留痕。'],
  ['艮八宫', '界限、蓄积、止损、阶段节点', '东北山土主稳固与门槛；逢阻宜阶段复盘、待时而进。'],
  ['离九宫', '证照、声名、展示、文书曝光', '正南火宫主公开呈现与考评；吉则名正言顺，凶则防表面热闹而内里透支。'],
]

const SENTENCE_PATTERNS = [
  ['倾向句', '先写主用神旺衰生克给出的方向基线，再注明盘眼与四害带来的执行阻力，绝不写“必成/必败”。'],
  ['行动句', '围绕主客动静与人物策略宫位，给出“推进、暂缓、补齐书面凭据、调整沟通角色”等具体动作。'],
  ['复盘句', '锁定事前写下的单一可观察指标与期限，到期只按客观事实记录命中、部分符合或未命中。'],
]

const CHECKLIST = [
  ['问题是否聚焦一事', '一盘只问一件事，观察指标明确，事后才能客观检验。'],
  ['主用神是否准确定位', '按细分问项（如讨债取伤门、签约取开门、应考取天辅）核对天盘落宫。'],
  ['成败与盘眼是否分清', '五不遇时、反吟、值符落空属节奏阻力减分项，不单独推翻主用神生克方向。'],
  ['四害层次是否细辨', '区分旺相假空与休囚真空、入库与入墓，不机械套用单字吉凶。'],
  ['观察窗口是否明确', '事前设定明确时间窗口（如本周五前、本月底），无期限则应期仅作候选线索。'],
  ['现实边界是否守住', '医疗看医嘱、法律看合同证据、投资看风控现金流，盘面仅作辅助视角。'],
]

const CALIBRATION = [
  '起局即存证：在排盘页记录具体所问、事前可观察结果、观察期限与完整 v2.6 数据包。',
  '区分样本性质：事前判断、外部截图核盘、事后历史转录分开归类，事后转录绝不混入命中统计。',
  '按事前口径复盘：期满后根据客观事实追加“命中 / 部分符合 / 未命中”反馈，不事后改口圆说。',
  '长期样本校准：同类问题累积足够事前样本后，再回看取用神与四害权重是否需要微调。',
]

const ACCURACY_LEVELS = [
  ['盘内信号集中', '主用神得吉格旺相、日时相生且无严重四害，适合在现实风控前提下有序推进。'],
  ['盘内信号分歧', '主用神可用但伴随值使门迫、盘眼阻力或旬空，宜先补齐前置条件、小步试探。'],
  ['盘内信号不足', '主用神休囚受克或问项宽泛无期限，建议暂缓下定论，优先核实外部现实信息。'],
]

const SOURCE_LINKS = [
  ['《烟波钓叟歌》公开文献', 'https://zh.wikisource.org/wiki/煙波釣叟歌', '核对阴阳顺逆、符头三元、值符随时干、值使随时宫等传统起局歌诀。'],
  ['奇门遁甲条目总览', 'https://zh.wikipedia.org/wiki/奇门遁甲', '对照九宫、三奇六仪、八门、九星、八神等基础源流与术语脉络。'],
  ['《奇门遁甲统宗》古籍检索', 'https://ctext.org/searchbooks.pl?if=gb&searchu=%E5%A5%87%E9%96%80%E9%81%81%E7%94%B2%E7%B5%B1%E5%AE%97', '查阅十干克应八十一格与传统门星神组合的古典原文语境。'],
]

const COURSE_KEYWORDS = {
  k01: ['九星', '旺衰', '天时', '五行', '环境'],
  k02: ['八门', '人盘', '行为', '门迫', '行动'],
  k03: ['八神', '神盘', '随机变量', '外部助力', '定性'],
  k04: ['暗干', '潜意识', '备选方案', '转宫', '隐藏信息'],
  k05: ['读象', '五行根源', '天地人', '取象', '判断'],
  k06: ['伏吟', '反吟', '局势', '冻结', '对冲'],
  k07: ['九遁', '格局', '战略', '运筹', '特殊通道'],
  k08: ['单宫九步断法', '四害排查', '单宫', '应期', '主客关系'],
  k09: ['逻辑推演', '环境模拟', '矛盾', '系统思维', '天盘地盘'],
  k10: ['取用神', '值符值使', '空亡', '驿马', '复盘'],
}

const STUDY_PATHS = [
  ['入门筑基', ['k01', 'k02', 'k03'], '先建立九星、八门、八神三层坐标系，再回排盘页点击九宫格对照。'],
  ['进阶拆宫', ['k04', 'k05', 'k08'], '掌握读象逻辑、单宫拆解与四害排查，把盘面符号转化为可验证观察句。'],
  ['全局推演', ['k06', 'k07', 'k09', 'k10'], '理解伏吟反吟、特殊格局、多宫生克与顾问式理性复盘表达。'],
]

const QUICK_NAV = [
  ['courses', '麦垛十课与资料库', '系统讲义、补充提要与古籍章节检索'],
  ['core-terms', '核心术语与四层盘', '三奇六仪、星门神与天地人神四盘结构'],
  ['reading-flow', '六步推演流程', '从核实盘头、取用神到事前立据的完整顺序'],
  ['judgement-basis', '断盘依据与规则表', '关键符号权重、断语数据表与迭代规则'],
  ['palace-methods', '单宫九步与九宫口径', '单宫九步断法、四害排查与九宫场域特征'],
  ['calibration', '取用神与复盘方法', '分场景取用神、核查清单与古典参考源'],
]

const SECTION_META = {
  courses: ['课程与文献', '麦垛十课索引与资料库', '支持关键词全文检索十节核心讲义、外部学习提要及古典文献章节。'],
  'core-terms': ['基础语言', '核心术语与四层盘', '先厘清三奇六仪、八门九星八神，再理解地、人、天、神四层盘各自司职。'],
  'reading-flow': ['标准流程', '从起局核盘到复盘立据', '把读盘拆解为可复核的六个步骤，杜绝凭单一符号武断吉凶。'],
  'judgement-basis': ['判断依据', '核心线索与断语数据表', '查看值符、值使、主客关系及结构化断语规则如何协同形成倾向判断。'],
  'palace-methods': ['拆宫方法', '单宫九步断法与九宫口径', '按宫性、神星门干、生克与四害排查拆解每一宫，写出可验证观察句。'],
  calibration: ['校准体系', '分场景取用神与验证复盘', '掌握各事项主用神取法，建立事前存证与事后客观验证闭环。'],
}

function splitCourseText(text, title) {
  const source = String(text || '').replace(title, '').trim()
  if (!source) return []
  const sentences = source.match(/[^。！？]+[。！？]?/g) || [source]
  const paragraphs = []
  for (let index = 0; index < sentences.length; index += 3) {
    paragraphs.push(sentences.slice(index, index + 3).join(''))
  }
  return paragraphs
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

function getCourseKeywords(course) {
  return COURSE_KEYWORDS[course.id] || (course.category ? [course.category, course.title] : [])
}

function PageHeading({ eyebrow, title, description, backTo = '/knowledge', backLabel = '← 返回知识总览' }) {
  return (
    <header className="mb-8 border-b border-[var(--qm-border)] pb-6">
      {eyebrow && (
        <div className="mb-2 text-xs font-semibold tracking-[0.2em] text-[var(--qm-secondary)]">
          {eyebrow}
        </div>
      )}
      <h1 className="text-3xl font-semibold tracking-[0.06em] text-[var(--qm-primary)] md:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-[68ch] text-sm leading-7 text-[var(--qm-ink-soft)] sm:text-base">
        {description}
      </p>
      {backTo && (
        <Link
          to={backTo}
          className="mt-4 inline-flex items-center text-xs font-semibold text-[var(--qm-secondary)] transition-colors hover:text-[var(--qm-primary)]"
        >
          {backLabel}
        </Link>
      )}
    </header>
  )
}

function ReadingCard({ title, children, tone = 'default' }) {
  const toneClass =
    tone === 'accent'
      ? 'qm-badge-accent'
      : 'qm-card'

  return (
    <section className={`p-5 ${toneClass}`}>
      <h2 className="text-base font-semibold text-[var(--qm-primary)]">{title}</h2>
      <div className="mt-2.5 text-sm leading-7 text-[var(--qm-ink-soft)]">{children}</div>
    </section>
  )
}

function SourceReader({ course }) {
  const [result, setResult] = useState({ text: '', error: '', loading: true })

  useEffect(() => {
    const controller = new AbortController()
    async function readSource() {
      try {
        const response = await fetch(course.rawUrl, { signal: controller.signal })
        if (!response.ok) throw new Error('资料文件暂时无法读取')
        let text = await response.text()
        if (course.sectionId) {
          const doc = new DOMParser().parseFromString(text, 'text/html')
          doc.querySelectorAll('script, style, svg').forEach((node) => node.remove())
          const heading = doc.getElementById(course.sectionId)
          if (!heading) throw new Error('来源章节锚点已变更')
          const pieces = [heading.textContent]
          let node = heading.nextElementSibling
          while (
            node &&
            !(/^H[1-3]$/.test(node.tagName) && Number(node.tagName.slice(1)) <= Number(heading.tagName.slice(1)))
          ) {
            pieces.push(node.innerText || node.textContent || '')
            node = node.nextElementSibling
          }
          text = pieces.join('\n\n')
        }
        if (!text.trim()) throw new Error('该章节暂无可显示正文')
        setResult({ text, error: '', loading: false })
      } catch (error) {
        if (error.name !== 'AbortError') {
          setResult({ text: '', error: error.message, loading: false })
        }
      }
    }
    readSource()
    return () => controller.abort()
  }, [course.rawUrl, course.sectionId])

  return (
    <article className="mx-auto max-w-4xl">
      <PageHeading
        eyebrow={course.focus}
        title={course.title}
        description={course.desc}
        backTo="/knowledge/courses"
        backLabel="← 返回课程与文献索引"
      />
      {course.caution && (
        <div className="qm-badge-warn mb-5 p-4 text-xs leading-6">{course.caution}</div>
      )}
      {course.sourceUrl && (
        <a
          href={course.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mb-5 inline-block break-all text-xs font-semibold text-[var(--qm-secondary)] underline hover:text-[var(--qm-primary)]"
        >
          查看外部原始出处 ↗
        </a>
      )}
      <div className="qm-card p-6 md:p-8">
        {result.loading && <p className="text-sm text-[var(--qm-muted)]">正在读取本地文献章节…</p>}
        {result.error && (
          <p role="alert" className="text-sm text-[var(--qm-danger-ink)]">
            读取失败：{result.error}。您可点击上方外部出处链接查阅。
          </p>
        )}
        {!result.loading && !result.error && (
          <div className="whitespace-pre-wrap break-words text-[15px] leading-8 text-[var(--qm-ink)]">
            {result.text}
          </div>
        )}
      </div>
      <p className="mt-4 text-xs leading-6 text-[var(--qm-muted)]">
        注：外部收录文献仅供流派对照研习，具体排盘定局统一以本站时家奇门 v2.6 拆补引擎为准。
      </p>
    </article>
  )
}

function SectionContent({ sectionId, filteredCourses, query, onQueryChange }) {
  if (sectionId === 'courses') {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          {STUDY_PATHS.map(([title, ids, desc]) => (
            <section key={title} className="qm-card p-5">
              <h2 className="text-base font-semibold text-[var(--qm-primary)]">{title}</h2>
              <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)]">{desc}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ids.map((id) => (
                  <Link
                    key={`${title}-${id}`}
                    to={`/knowledge/course/${id}`}
                    className="qm-btn-outline px-2.5 py-1 text-xs font-semibold"
                  >
                    {id.toUpperCase()}
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="qm-card p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-semibold text-[var(--qm-primary)]">麦垛十课索引与资料检索</h2>
              <p className="mt-1 text-xs text-[var(--qm-muted)]">
                支持搜索九星、八门、八神、单宫九步断法、四害排查、主客关系、空亡、伏吟等主题词。
              </p>
            </div>
            <div className="w-full sm:max-w-xs">
              <input
                type="search"
                aria-label="搜索课程与资料"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="输入关键词筛选课程…"
                className="w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3.5 py-2 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-muted)]"
              />
            </div>
          </div>

          {query && (
            <div className="mt-3 flex items-center gap-2 text-xs text-[var(--qm-secondary)]">
              <span>当前筛选：「{query}」（共 {filteredCourses.length} 篇）</span>
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="underline hover:text-[var(--qm-primary)]"
              >
                清除筛选
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-3.5 md:grid-cols-2">
          {filteredCourses.map((course) => (
            <Link
              key={course.id}
              to={`/knowledge/course/${course.id}`}
              className="qm-card qm-card-interactive flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[var(--qm-secondary)]">
                    {course.id.toUpperCase()} · {course.focus}
                  </span>
                  <span className="text-[var(--qm-muted)]">阅读 →</span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-[var(--qm-primary)]">{course.title}</h3>
                <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)]">{course.desc}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {getCourseKeywords(course)
                  .slice(0, 4)
                  .map((kw) => (
                    <span
                      key={`${course.id}-${kw}`}
                      className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2 py-0.5 text-[11px] text-[var(--qm-muted)]"
                    >
                      {kw}
                    </span>
                  ))}
              </div>
            </Link>
          ))}
        </div>

        {filteredCourses.length === 0 && (
          <div className="qm-badge-warn p-5 text-sm leading-7">
            未找到匹配「{query}」的课程章节。可尝试搜索：九星、八门、八神、读象、伏吟、九遁、空亡、四害排查。
          </div>
        )}
      </div>
    )
  }

  if (sectionId === 'core-terms') {
    return (
      <div className="space-y-8">
        <div className="grid gap-3.5 md:grid-cols-3">
          {CORE_TERMS.map(([title, desc]) => (
            <ReadingCard key={title} title={title}>
              {desc}
            </ReadingCard>
          ))}
        </div>
        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">天地人神四层盘结构</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {FOUR_LAYERS.map(([title, desc]) => (
              <ReadingCard key={title} title={title}>
                {desc}
              </ReadingCard>
            ))}
          </div>
        </section>
      </div>
    )
  }

  if (sectionId === 'reading-flow') {
    return (
      <div className="space-y-8">
        <div className="grid gap-3.5 md:grid-cols-2">
          {GROUPS.map((group) => (
            <ReadingCard key={group.title} title={group.title}>
              <p>{group.desc}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-2.5 py-0.5 text-xs text-[var(--qm-ink)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </ReadingCard>
          ))}
        </div>
        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">标准六步读盘法</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {STEPS.map((step, index) => (
              <div key={step} className="qm-card flex gap-3.5 p-5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-[var(--qm-primary)] text-xs font-bold text-[var(--qm-on-primary)]">
                  {index + 1}
                </span>
                <p className="text-sm leading-7 text-[var(--qm-ink-soft)]">{step}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    )
  }

  if (sectionId === 'judgement-basis') {
    return (
      <div className="space-y-8">
        <div className="grid gap-3.5 md:grid-cols-2">
          {JUDGEMENT_BASIS.map(([name, meaning, usage]) => (
            <ReadingCard key={name} title={name}>
              <p className="text-xs font-semibold text-[var(--qm-secondary)]">{meaning}</p>
              <p className="mt-1.5">{usage}</p>
            </ReadingCard>
          ))}
        </div>

        <section className="qm-card p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-[var(--qm-primary)]">断语数据表与迭代规则</h2>
          <p className="mt-2 text-xs leading-6 text-[var(--qm-muted)]">
            按场景、触发条件、可验证判断句、行动建议与样本迭代规则结构化维护，不把未经复盘的经验句当成铁律。
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs leading-6">
              <thead>
                <tr className="border-b border-[var(--qm-border)] text-[var(--qm-secondary)]">
                  <th className="py-2.5 pr-3 font-semibold">场景</th>
                  <th className="py-2.5 pr-3 font-semibold">触发条件</th>
                  <th className="py-2.5 pr-3 font-semibold">判断口径</th>
                  <th className="py-2.5 pr-3 font-semibold">行动与验证点</th>
                  <th className="py-2.5 pr-3 font-semibold">校准规则</th>
                  <th className="py-2.5 font-semibold">状态</th>
                </tr>
              </thead>
              <tbody>
                {judgementSentenceTable.map((item) => (
                  <tr key={item.id} className="border-b border-[var(--qm-border-soft)] align-top">
                    <td className="py-3 pr-3 font-semibold whitespace-nowrap text-[var(--qm-primary)]">
                      {item.scene}
                    </td>
                    <td className="py-3 pr-3 text-[var(--qm-ink)]">{item.trigger}</td>
                    <td className="py-3 pr-3 text-[var(--qm-ink-soft)]">{item.judgement}</td>
                    <td className="py-3 pr-3 text-[var(--qm-ink-soft)]">
                      <div>{item.action}</div>
                      <div className="mt-1 text-[var(--qm-muted)]">{item.verification}</div>
                    </td>
                    <td className="py-3 pr-3 text-[var(--qm-muted)]">{item.updateRule}</td>
                    <td className="py-3 whitespace-nowrap">
                      <span className="qm-badge-accent px-2 py-0.5 text-[11px] font-semibold">
                        {item.status || '候选'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    )
  }

  if (sectionId === 'palace-methods') {
    return (
      <div className="space-y-8">
        <section>
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">单宫九步断法</h2>
          <p className="mt-2 text-sm text-[var(--qm-ink-soft)]">
            由宫性打底，依次审视八神、九星、八门、天地盘干与主客关系，再经四害排查、月令旺衰与内外盘定远近快慢。
          </p>
          <div className="mt-4 grid gap-3.5 md:grid-cols-3">
            {SINGLE_PALACE_STEPS.map(([title, desc]) => (
              <ReadingCard key={title} title={title}>
                {desc}
              </ReadingCard>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">九宫场域与取象口径</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-3">
            {PALACE_METHODS.map(([name, focus, usage]) => (
              <ReadingCard key={name} title={name}>
                <p className="text-xs font-semibold text-[var(--qm-secondary)]">{focus}</p>
                <p className="mt-1.5">{usage}</p>
              </ReadingCard>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">可复盘判断句式规范</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-3">
            {SENTENCE_PATTERNS.map(([title, desc]) => (
              <ReadingCard key={title} title={title}>
                {desc}
              </ReadingCard>
            ))}
          </div>
        </section>
      </div>
    )
  }

  if (sectionId === 'calibration') {
    return (
      <div className="space-y-8">
        <section>
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">分场景取用神纲要</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {PURPOSES.map(([title, desc]) => (
              <ReadingCard key={title} title={title}>
                {desc}
              </ReadingCard>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">事前立据与复盘四步</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {CALIBRATION.map((item, index) => (
              <ReadingCard key={item} title={`步骤 0${index + 1}`}>
                {item}
              </ReadingCard>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">盘内信号分级与核查清单</h2>
          <div className="mt-4 grid gap-3.5 md:grid-cols-3">
            {ACCURACY_LEVELS.map(([title, desc]) => (
              <ReadingCard key={title} title={title} tone="accent">
                {desc}
              </ReadingCard>
            ))}
          </div>
          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {CHECKLIST.map(([title, desc]) => (
              <ReadingCard key={title} title={title}>
                {desc}
              </ReadingCard>
            ))}
          </div>
        </section>

        <section className="border-t border-[var(--qm-border)] pt-7">
          <h2 className="text-2xl font-semibold text-[var(--qm-primary)]">公开文献与参考边界</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {SOURCE_LINKS.map(([title, url, desc]) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="qm-card qm-card-interactive block p-4"
              >
                <div className="text-sm font-semibold text-[var(--qm-primary)]">{title} ↗</div>
                <p className="mt-1.5 text-xs leading-6 text-[var(--qm-ink-soft)]">{desc}</p>
              </a>
            ))}
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="qm-card p-6">
      <h2 className="text-lg font-semibold text-[var(--qm-primary)]">未找到该知识专题</h2>
      <p className="mt-2 text-sm text-[var(--qm-ink-soft)]">请返回知识总览重新选择学习模块。</p>
    </div>
  )
}

export default function Knowledge() {
  const { sectionId, courseId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') || ''
  const [localQuery, setLocalQuery] = useState(urlQuery)

  const activeQuery = urlQuery || localQuery
  const normalizedQuery = normalizeText(activeQuery)

  const handleQueryChange = (nextVal) => {
    setLocalQuery(nextVal)
    if (searchParams.has('q')) {
      const nextParams = new URLSearchParams(searchParams)
      if (nextVal.trim()) nextParams.set('q', nextVal)
      else nextParams.delete('q')
      setSearchParams(nextParams, { replace: true })
    }
  }

  const filteredCourses = useMemo(() => {
    if (!normalizedQuery) return allCourses
    return allCourses.filter((course) => {
      const keywords = getCourseKeywords(course)
      return [course.title, course.desc, course.focus, ...keywords].some((item) =>
        normalizeText(item).includes(normalizedQuery)
      )
    })
  }, [normalizedQuery])

  const courseById = useMemo(
    () => Object.fromEntries(allCourses.map((course) => [course.id, course])),
    []
  )

  if (courseId) {
    const course = courseById[courseId]
    if (!course) {
      return (
        <div className="mx-auto min-h-[70vh] max-w-4xl px-4 py-10 sm:px-6 md:py-14">
          <PageHeading
            title="未找到该课程章节"
            description="课程编号可能已调整，请返回课程索引重新选择。"
            backTo="/knowledge/courses"
            backLabel="← 返回课程索引"
          />
        </div>
      )
    }

    if (course.rawUrl) {
      return (
        <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
          <SourceReader key={`${course.id}-${course.rawUrl}`} course={course} />
        </div>
      )
    }

    const courseIndex = allCourses.findIndex((item) => item.id === course.id)
    const previousCourse = allCourses[courseIndex - 1]
    const nextCourse = allCourses[courseIndex + 1]
    const rawText = course.summary || COURSE_TEXTS[`../knowledge/${course.file}`]
    const paragraphs = splitCourseText(rawText, course.title)

    return (
      <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
        <article className="mx-auto max-w-4xl">
          <PageHeading
            eyebrow={`${course.id.toUpperCase()} · ${course.focus}`}
            title={course.title}
            description={course.desc}
            backTo="/knowledge/courses"
            backLabel="← 返回课程与文献索引"
          />

          <div className="mb-6 flex flex-wrap gap-1.5">
            {getCourseKeywords(course).map((keyword) => (
              <Link
                key={keyword}
                to={`/knowledge/courses?q=${encodeURIComponent(keyword)}`}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2.5 py-1 text-xs text-[var(--qm-secondary)] hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)]"
              >
                #{keyword}
              </Link>
            ))}
          </div>

          <div className="qm-card px-5 py-6 md:px-8 md:py-8">
            <div className="mb-5 border-b border-[var(--qm-border-soft)] pb-4">
              <div className="text-xs font-semibold text-[var(--qm-secondary)]">
                {course.summary ? '补充研习提要' : '系统课程讲义'}
              </div>
              <p className="mt-1.5 text-xs leading-6 text-[var(--qm-muted)]">
                {course.summary
                  ? course.status
                  : '按逻辑自然段整理，阅读后可前往排盘页点击九宫格验证单宫拆解。'}
              </p>
            </div>
            <div className="space-y-4">
              {paragraphs.map((paragraph, index) => (
                <p key={`${course.id}-p-${index}`} className="text-[15px] leading-8 text-[var(--qm-ink)]">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {course.source?.length > 0 && (
            <section className="qm-card mt-5 p-5">
              <h2 className="text-sm font-semibold text-[var(--qm-primary)]">外部参考出处</h2>
              <div className="mt-2 space-y-1.5">
                {course.source.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block break-all text-xs text-[var(--qm-secondary)] underline hover:text-[var(--qm-primary)]"
                  >
                    {url}
                  </a>
                ))}
              </div>
            </section>
          )}

          <nav aria-label="课程翻页" className="mt-6 grid gap-3 sm:grid-cols-2">
            {previousCourse ? (
              <Link
                to={`/knowledge/course/${previousCourse.id}`}
                className="qm-card qm-card-interactive p-4"
              >
                <span className="block text-xs text-[var(--qm-muted)]">← 上一篇</span>
                <span className="mt-1 block text-sm font-semibold text-[var(--qm-primary)]">
                  {previousCourse.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {nextCourse && (
              <Link
                to={`/knowledge/course/${nextCourse.id}`}
                className="qm-card qm-card-interactive p-4 text-right"
              >
                <span className="block text-xs text-[var(--qm-muted)]">下一篇 →</span>
                <span className="mt-1 block text-sm font-semibold text-[var(--qm-primary)]">
                  {nextCourse.title}
                </span>
              </Link>
            )}
          </nav>
        </article>
      </div>
    )
  }

  const activeSection = sectionId || (normalizedQuery ? 'courses' : '')
  if (activeSection) {
    const sectionMeta = SECTION_META[activeSection] || ['专题', '知识专题', '按主题集中阅读相关内容。']
    return (
      <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
        <div className="mx-auto max-w-6xl">
          <PageHeading eyebrow={sectionMeta[0]} title={sectionMeta[1]} description={sectionMeta[2]} />
          <SectionContent
            sectionId={activeSection}
            filteredCourses={filteredCourses}
            query={activeQuery}
            onQueryChange={handleQueryChange}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
      <div className="mx-auto max-w-6xl">
        <PageHeading
          eyebrow="KNOWLEDGE BASE · 奇门研习体系"
          title="奇门遁甲知识总览"
          description="将传统时家奇门拆解为可查阅、可回链、可验证的六个知识模块。每次进入只解决一个读盘疑问。"
          backTo=""
        />

        {/* 快速搜索栏 */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (localQuery.trim()) {
              setSearchParams({ q: localQuery.trim() })
            }
          }}
          className="qm-card mb-7 flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center"
        >
          <input
            type="search"
            aria-label="全局检索知识库课程"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder="直接检索术语或课程：如 九星、门迫、空亡、伏吟、主客关系…"
            className="h-10 flex-1 border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3.5 text-sm text-[var(--qm-ink)] placeholder:text-[var(--qm-muted)]"
          />
          <button type="submit" className="qm-btn-primary h-10 px-5 text-xs font-semibold sm:text-sm">
            检索讲义与资料
          </button>
        </form>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {QUICK_NAV.map(([id, title, desc], index) => (
            <Link
              key={id}
              to={`/knowledge/${id}`}
              className="qm-card qm-card-interactive group flex min-h-48 flex-col p-6"
            >
              <div className="flex items-center justify-between">
                <span className="qm-serif text-xs font-bold tracking-[0.16em] text-[var(--qm-secondary)]">
                  卷 {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  aria-hidden="true"
                  className="text-base text-[var(--qm-secondary)] transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </div>
              <h2 className="mt-6 text-xl font-semibold text-[var(--qm-primary)]">{title}</h2>
              <p className="mt-2 text-sm leading-7 text-[var(--qm-ink-soft)]">{desc}</p>
              <span className="mt-auto pt-5 text-xs font-semibold text-[var(--qm-secondary)]">
                展卷阅读
              </span>
            </Link>
          ))}
        </div>

        <section className="qm-card mt-8 flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[var(--qm-primary)]">边排盘边对照，理解最快</h2>
            <p className="mt-1.5 text-sm leading-7 text-[var(--qm-ink-soft)]">
              排盘页每个九宫格均内置单宫九步拆解与知识标签回链，点击即可跳转到对应讲义。
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link to="/divination" className="qm-btn-primary px-4 py-2.5 text-xs font-semibold sm:text-sm">
              前往在线排盘
            </Link>
            <Link to="/cases" className="qm-btn-outline px-4 py-2.5 text-xs font-semibold sm:text-sm">
              浏览实战案例框架
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
