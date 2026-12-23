import { Link } from 'react-router-dom'

const POSITIONING = [
  [
    '本站是什么',
    '一套聚焦时家阳盘转盘拆补法（v2.6 口径）的在线起局、知识研习与本地复盘工具。通过精确交节历法、用神定位与结构化四害核验，帮助研习者理清盘面依据。',
  ],
  [
    '本站不是什么',
    '本站不提供医疗诊断、法律意见、证券投资指导、心理治疗或宿命论断语。所有倾向评分仅反映盘面内部符号规则权重，不承诺现实结果概率。',
  ],
  [
    '本地隐私机制',
    '排盘与默认断语引擎通过 Web Worker 在您的浏览器内运行（Pyodide 运行时），默认不上传后台；仅当您自行在追问设置中填入并启用外部 AI 接口时，当前盘面数据包才会发往您指定的接口。',
  ],
]

const BOUNDARIES = [
  ['医疗与身心健康', '身体不适、疾病筛查、用药及手术方案，务必以正规医疗机构检查与执业医师医嘱为准。'],
  ['法律与合同纠纷', '诉讼仲裁、合同签署、债权追索与劳动权益事项，请咨询执业律师并保留合法书面证据。'],
  ['财务与商业投资', '项目出资、借贷授信、交易付款等决策，须依据尽职调查、现金流风控与持牌专业机构意见。'],
  ['紧急心理支持', '如遇严重情绪困扰或危机状态，请立即联系专业心理援助热线、家人亲友或当地应急服务。'],
  ['婚姻与职业抉择', '感情去留、求职跳槽、异地迁徙等人生重大事项，请以现实沟通、客观条件核实为主导。'],
]

const STORAGE = [
  [
    'shijia-v26-casebook',
    '保存当前时家奇门 v2.6 本地案例复盘册（含事前原断、观察窗口、事后反馈及核盘样本），可在「复盘工具」页随时查看原断、单条删除、导出 JSON 或一键清空。',
  ],
  [
    'qimen-skin',
    '保存您在顶部导航栏选择的界面视觉主题（宣纸 / 玄青）。',
  ],
  [
    'qimen-ai-config-v1',
    '仅在您手动配置预留 AI 追问接口时，于本机保存接口地址、模型名与密钥开关（默认未启用）。',
  ],
  [
    'qimen-review-records-v1',
    '只读兼容早期版本的浏览器复盘历史记录（若存在，可在「复盘工具」页底部单独导出 CSV，不与 v2.6 混算）。',
  ],
]

export default function About() {
  return (
    <div className="min-h-[80vh] px-4 py-10 sm:px-6 md:py-14 animate-fadeIn">
      <div className="mx-auto max-w-5xl">
        <header className="mb-9 border-b border-[var(--qm-border)] pb-6">
          <div className="mb-2 text-xs font-semibold tracking-[0.2em] text-[var(--qm-secondary)]">
            ABOUT & BOUNDARIES · 算法口径与理性边界
          </div>
          <h1 className="text-3xl font-semibold tracking-[0.06em] text-[var(--qm-primary)] md:text-4xl">
            关于本站与免责声明
          </h1>
          <p className="mt-3 max-w-[70ch] text-sm leading-7 text-[var(--qm-ink-soft)] sm:text-base">
            本站致力于将传统奇门遁甲整理为透明、可核验、可复盘的时空思维辅助工具：先核实历法局数，再审视用神与四害依据，最后以客观现实反馈检验认知。
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-3">
          {POSITIONING.map(([title, desc]) => (
            <section key={title} className="qm-card p-5">
              <h2 className="text-base font-semibold text-[var(--qm-primary)]">{title}</h2>
              <p className="mt-2.5 text-sm leading-7 text-[var(--qm-ink-soft)]">{desc}</p>
            </section>
          ))}
        </div>

        <section className="qm-card mt-7 p-6">
          <h2 className="text-xl font-semibold text-[var(--qm-primary)]">理性使用与免责声明</h2>
          <p className="mt-2.5 max-w-[74ch] text-sm leading-7 text-[var(--qm-ink-soft)]">
            传统文化模型有助于换角度审视主客关系、潜在摩擦与时间节奏，但绝不能替代现代科学验证、法律法规与专业领域判断。
          </p>
          <div className="mt-5 grid gap-3.5 md:grid-cols-2">
            {BOUNDARIES.map(([title, desc]) => (
              <div
                key={title}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4"
              >
                <h3 className="text-sm font-semibold text-[var(--qm-secondary)]">{title}</h3>
                <p className="mt-1.5 text-xs leading-6 text-[var(--qm-ink)] sm:text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="qm-card mt-7 p-6">
          <h2 className="text-xl font-semibold text-[var(--qm-primary)]">本地存储与隐私保护说明</h2>
          <p className="mt-2.5 max-w-[74ch] text-sm leading-7 text-[var(--qm-ink-soft)]">
            本站无账号登录体系，不设用户行为追踪数据库。所有本地存储键名及用途公开透明如下：
          </p>
          <div className="mt-5 grid gap-3.5 md:grid-cols-3">
            {STORAGE.map(([key, desc]) => (
              <div
                key={key}
                className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4"
              >
                <h3 className="font-mono text-xs font-bold text-[var(--qm-primary)]">{key}</h3>
                <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)]">{desc}</p>
              </div>
            ))}
          </div>
          <div className="qm-badge-warn mt-5 p-4 text-xs leading-6">
            <strong>隐私安全提醒：</strong>
            即便数据仅存于本机浏览器，也请勿在提问框内输入真实姓名、身份证号、手机号码、银行账号、详细住址、病历原件或商业机密全文。描述清楚事项结构即可完成推演。
          </div>
        </section>

        <div className="qm-card mt-7 flex flex-col items-start justify-between gap-4 p-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[var(--qm-primary)]">开始一次规范的排盘研习</h2>
            <p className="mt-1 text-sm text-[var(--qm-ink-soft)]">
              排盘页默认按当前北京时间自动起局，亦支持指定历史时刻校验经典书例。
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/divination" className="qm-btn-primary px-5 py-2.5 text-xs font-semibold sm:text-sm">
              打开在线排盘
            </Link>
            <Link to="/knowledge" className="qm-btn-outline px-5 py-2.5 text-xs font-semibold sm:text-sm">
              查阅知识总览
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
