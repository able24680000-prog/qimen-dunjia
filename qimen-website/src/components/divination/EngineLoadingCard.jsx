const STAGES = [
  {
    key: 'runtime',
    step: 0,
    label: '运行环境',
    desc: 'Pyodide 运行时',
    title: '正在连接本地计算运行时…',
    sub: '首次加载 Pyodide 环境约需 3–8 秒，随后由浏览器缓存接管，再次访问秒开',
    badge: '步骤 1 / 3',
    defaultPct: 32,
  },
  {
    key: 'engine',
    step: 1,
    label: '奇门引擎',
    desc: '载入排盘规则',
    title: '正在载入时家奇门 v2.6 排盘引擎…',
    sub: '正在装配万年历、九宫拆补与白话断语模块（全程在浏览器本地运行）',
    badge: '步骤 2 / 3',
    defaultPct: 68,
  },
  {
    key: 'compute',
    step: 2,
    label: '排定九宫',
    desc: '生成白话结论',
    title: '正在排定九宫盘并生成预测结论…',
    sub: '即将就绪，完成后该进度条自动收起并展示完整九宫盘与分条依据',
    badge: '步骤 3 / 3',
    defaultPct: 92,
  },
]

export default function EngineLoadingCard({ progress }) {
  const stageKey = progress?.stage === 'ready' ? 'compute' : progress?.stage || 'runtime'
  const currentIdx = Math.max(
    0,
    STAGES.findIndex((item) => item.key === stageKey)
  )
  const active = STAGES[currentIdx]
  const percent = Math.min(100, Math.max(10, Number(progress?.percent) || active.defaultPct))

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="排盘引擎加载进度"
      className="qm-card flex min-h-72 flex-col items-center justify-center px-6 py-8 text-center"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--qm-primary)] border-t-transparent"
        />
        <p className="text-sm font-semibold tracking-wide text-[var(--qm-ink)]">{active.title}</p>
      </div>
      <p className="mt-1.5 max-w-md text-xs leading-5 text-[var(--qm-muted)]">{active.sub}</p>

      <div className="mt-5 w-full max-w-md">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--qm-primary)]">{active.badge}</span>
          <span className="font-mono tabular-nums text-[var(--qm-muted)]">{percent}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--qm-border-soft)]">
          <div
            className="h-full rounded-full bg-[var(--qm-primary)] transition-all duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid w-full max-w-md grid-cols-3 gap-2 text-left">
        {STAGES.map((stage, idx) => {
          const done = idx < currentIdx
          const isCurrent = idx === currentIdx
          return (
            <div
              key={stage.key}
              className={`rounded border bg-[var(--qm-surface-2)] px-2.5 py-2 transition-colors ${
                isCurrent
                  ? 'border-[var(--qm-primary)] opacity-100'
                  : done
                    ? 'border-[var(--qm-border-soft)] opacity-90'
                    : 'border-[var(--qm-border-soft)] opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--qm-ink)]">
                <span
                  aria-hidden="true"
                  className={
                    done
                      ? 'text-[var(--qm-secondary)]'
                      : isCurrent
                        ? 'text-[var(--qm-primary)]'
                        : 'text-[var(--qm-muted)]'
                  }
                >
                  {done ? '✓' : isCurrent ? '●' : '○'}
                </span>
                <span>{stage.label}</span>
              </div>
              <div className="mt-0.5 text-xs text-[var(--qm-muted)]">{stage.desc}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
