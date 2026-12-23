import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdvancedShijia from '../components/AdvancedShijia'
import {
  beijingClock,
  exportLegacyCsv,
  formatStamp,
  loadLegacyRecords,
} from '../components/divination/divinationUtils'

const TOOL_TABS = [
  { id: 'cases', mode: 'casebook', label: '本地复盘册', desc: '查看已保存的起局原断结论、补充后续现实反馈或单条删除管理' },
  { id: 'classics', mode: 'cases', label: '原著书例检索', desc: '检索张志春《神奇之门》等原著案例摘要，参考取用神与断法要点' },
  { id: 'lifetime', mode: 'lifetime', label: '终身局候选', desc: '按出生时刻排终身局，对照九宫数序与地理顺时针大运节奏' },
  { id: 'compare', mode: 'compare', label: '转宫条件比较', desc: '并列对比原宫与目标宫位的星门神干，辅助人工转宫复核' },
  { id: 'review', mode: 'review', label: '外部截图核盘', desc: '录入其他排盘软件截图中的四柱与九宫字段，逐项核对差异' },
]

export default function Tools() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab') || 'cases'
  const activeTab = TOOL_TABS.some((t) => t.id === tabParam) ? tabParam : 'cases'
  const [legacyRecords] = useState(loadLegacyRecords)

  const currentMeta = TOOL_TABS.find((t) => t.id === activeTab) || TOOL_TABS[0]
  const defaultTime = formatStamp(beijingClock()).replace(' ', 'T')

  const handleSelectTab = (id) => {
    setSearchParams({ tab: id }, { replace: true })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--qm-border)] pb-5">
        <div>
          <p className="qm-serif text-xs tracking-[0.22em] text-[var(--qm-secondary)]">
            玄枢研习工具台
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold text-[var(--qm-primary)] md:text-3xl">
            进阶工具与本地复盘册
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--qm-ink-soft)]">
            独立承载本地预测复盘存档、原著书例检索、终身局排盘、转宫对照与外部截图核盘工具，所有记录仅保存在当前浏览器本地。
          </p>
        </div>
        <Link
          to="/divination"
          className="qm-btn-outline px-4 py-2 text-xs font-medium"
        >
          ← 返回在线排盘
        </Link>
      </div>

      {/* 顶部模式切换栏 */}
      <div className="qm-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="进阶工具切换">
          {TOOL_TABS.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTab(tab.id)}
                className={`px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active ? 'qm-btn-primary' : 'qm-btn-outline'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <p className="mt-3 border-b border-[var(--qm-border-soft)] pb-3 text-xs leading-6 text-[var(--qm-muted)]">
          {currentMeta.desc}
        </p>

        <div className="mt-4">
          <AdvancedShijia
            key={activeTab}
            mode={currentMeta.mode}
            initialTime={defaultTime}
          />
        </div>
      </div>

      {/* 兼容旧版浏览器历史样本导出 */}
      {legacyRecords.length > 0 && (
        <details className="qm-card mt-5 p-5">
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
  )
}
