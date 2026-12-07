import { useState } from 'react'
import { Link } from 'react-router-dom'
import { JIU_GONG, GATE_NATURE, STAR_NATURE, GOD_NATURE } from '../../lib/palace-meta'
import { buildKnowledgeLinks, makeKnowledgeUrl } from './divinationUtils'

export default function PalaceInspectionCard({ cell, isMainSymbol, onClose }) {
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

