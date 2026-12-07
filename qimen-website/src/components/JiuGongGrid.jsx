import { JIU_GONG } from '../lib/palace-meta'

const GRID_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6]

const MARKER_STYLES = {
  kongwang: 'qm-badge-warn',
  mastar: 'qm-badge-accent',
  jixing: 'qm-badge-danger',
  rumu: 'qm-badge-warn',
  menpo: 'qm-badge-danger',
  fuyin: 'border border-[var(--qm-border)] bg-[var(--qm-surface-2)] text-[var(--qm-ink-soft)]',
  fanyin: 'qm-badge-warn',
}

function getCellMarkers(cell) {
  if (!cell || cell.palace === 5) return []
  const markers = []
  if (cell.void) markers.push({ type: 'kongwang', label: '空', title: '旬空：事多虚悬、延迟或待填实冲实' })
  if (cell.horse) markers.push({ type: 'mastar', label: '马', title: '驿马：主动象、出行、变迁或外部催动' })
  if (cell.jixing) markers.push({ type: 'jixing', label: '刑', title: '六仪击刑：主内耗、别扭或规则摩擦' })
  if (cell.rumu) markers.push({ type: 'rumu', label: '墓', title: '墓库候选：结合月令旺衰辨入库或入墓受困' })
  if (cell.menpo) markers.push({ type: 'menpo', label: '迫', title: '门迫（门克宫）：执行推进耗力、易遇抵触' })
  if (cell.fuyin) markers.push({ type: 'fuyin', label: '伏', title: '伏吟：节奏偏缓、宜守或换路径' })
  if (cell.fanyin) markers.push({ type: 'fanyin', label: '反', title: '反吟：往复变动、快进快出需锁紧条件' })
  return markers
}

function getGradeBadgeClass(grade, isCenter) {
  if (isCenter) return 'text-[var(--qm-muted)]'
  if (grade === '大吉' || grade === '吉') return 'text-[var(--qm-secondary)] font-semibold'
  if (grade === '大凶' || grade === '凶') return 'text-[var(--qm-danger-ink)] font-semibold'
  return 'text-[var(--qm-muted)]'
}

export default function JiuGongGrid({
  cells = [],
  selectedPalace = null,
  mainSymbolPalace = null,
  onPalaceClick,
}) {
  if (!cells.length) return null

  const cellByPalace = Object.fromEntries(cells.map((c) => [c.palace, c]))

  return (
    <div>
      <div
        role="grid"
        aria-label="奇门遁甲九宫盘"
        className="jiu-gong-grid mx-auto grid max-w-xl grid-cols-3 gap-1.5 sm:gap-2.5"
      >
        {GRID_ORDER.map((gongNum) => {
          const cell = cellByPalace[gongNum]
          if (!cell) return null
          const gongKey = String(gongNum)
          const gongInfo = JIU_GONG[gongKey] || {}
          const isCenter = gongNum === 5
          const isSelected = Number(selectedPalace) === gongNum
          const isMainSymbol = mainSymbolPalace && Number(mainSymbolPalace) === gongNum
          const markers = getCellMarkers(cell)
          const starLabel = cell.star === '芮禽' ? '天芮·天禽' : cell.star || '—'
          const heavenLabel = cell.heaven?.length ? cell.heaven.join(' ') : ''
          const earthLabel = cell.earth?.length ? cell.earth.join('') : ''

          const displayRoles = [
            ...(isMainSymbol ? ['主用神'] : []),
            ...(cell.roles || []).filter((r) => ['值符', '值使', '日干', '时干'].includes(r)),
          ].slice(0, 3)

          return (
            <button
              key={gongNum}
              id={`palace-cell-${gongNum}`}
              type="button"
              role="gridcell"
              aria-pressed={isSelected}
              onClick={() => onPalaceClick?.(cell)}
              className={`palace-cell rounded-lg p-2 text-left sm:p-3 ${
                isCenter ? 'palace-cell-center' : ''
              } ${isSelected ? 'palace-cell-selected' : ''}`}
            >
              {/* 顶栏：宫名 + 内外盘 + 四害标记 */}
              <div className="flex items-start justify-between gap-1">
                <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                  <span className="qm-serif text-xs font-bold text-[var(--qm-primary)] sm:text-sm">
                    {gongInfo.name}{gongKey}
                  </span>
                  {cell.innerOuter && (
                    <span className="hidden text-[10px] text-[var(--qm-muted)] sm:inline">
                      {cell.innerOuter === '内盘' ? '内' : '外'}
                    </span>
                  )}
                </div>

                {markers.length > 0 && (
                  <div className="flex flex-wrap justify-end gap-0.5" aria-label="宫位状态标记">
                    {markers.slice(0, 4).map((m) => (
                      <span
                        key={m.type}
                        title={m.title}
                        className={`px-1 py-0.5 text-[10px] leading-none font-semibold ${MARKER_STYLES[m.type]}`}
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 第二行：八神 + 角色徽章 */}
              <div className="mt-1 flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-[var(--qm-ink-soft)] sm:text-[13px]">
                  {isCenter ? '中枢' : cell.god || '—'}
                </span>
                {displayRoles.length > 0 && (
                  <div className="flex flex-wrap justify-end gap-0.5">
                    {displayRoles.map((role) => (
                      <span
                        key={role}
                        className={`px-1 py-0.5 text-[9px] leading-none font-semibold ${
                          role === '主用神'
                            ? 'bg-[var(--qm-primary)] text-[var(--qm-on-primary)]'
                            : 'border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] text-[var(--qm-primary)]'
                        }`}
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* 第三行：九星 + 天盘干 */}
              <div className="mt-1 flex items-baseline justify-between gap-1">
                <span className="qm-serif truncate text-xs font-semibold text-[var(--qm-ink)] sm:text-[15px]">
                  {isCenter ? '天禽寄宫' : starLabel}
                </span>
                <span className="qm-serif shrink-0 text-sm font-bold text-[var(--qm-primary)] sm:text-base">
                  {heavenLabel}
                </span>
              </div>

              {/* 第四行：八门 + 地盘干 */}
              <div className="flex items-baseline justify-between gap-1">
                <span className="qm-serif truncate text-xs font-semibold text-[var(--qm-secondary)] sm:text-[15px]">
                  {isCenter ? '—' : cell.gate || '—'}
                </span>
                <span className="qm-serif shrink-0 text-sm font-semibold text-[var(--qm-ink-soft)] sm:text-base">
                  {earthLabel}
                </span>
              </div>

              {/* 底栏：十干克应摘要 */}
              <div className="mt-1 flex items-center justify-between gap-1 border-t border-[var(--qm-border-soft)] pt-1">
                <span className={`truncate text-[10px] leading-tight sm:text-[11px] ${getGradeBadgeClass(cell.grade, isCenter)}`}>
                  {cell.summary}
                </span>
                <span className="hidden text-[10px] text-[var(--qm-muted)] sm:inline">
                  {gongInfo.direction}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {/* 图例说明 */}
      <div className="mx-auto mt-3.5 flex max-w-xl flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--qm-muted)]">
        <div className="flex flex-wrap gap-1.5">
          {[
            ['空', '旬空'],
            ['马', '驿马'],
            ['刑', '击刑'],
            ['墓', '入墓/库'],
            ['迫', '门迫'],
            ['伏', '伏吟'],
            ['反', '反吟'],
          ].map(([mark, label]) => (
            <span
              key={mark}
              className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5 text-[var(--qm-ink-soft)]"
            >
              <strong className="font-semibold text-[var(--qm-primary)]">{mark}</strong> {label}
            </span>
          ))}
        </div>
        <span>点击任意宫位查看单宫拆解与知识回链</span>
      </div>
    </div>
  )
}
