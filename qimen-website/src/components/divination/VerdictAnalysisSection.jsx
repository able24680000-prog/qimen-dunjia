import { useState } from 'react'
import {
  AI_PROVIDER_PRESETS,
  askFollowUpQuestion,
  clearAiKey,
  detectYearLifeChange,
  loadAiConfig,
  saveAiConfig,
  yearToGanzhiPreview,
} from '../../lib/aiFollowUp'

const PALACE_NAME_TO_NUM = {
  坎一宫: 1, 坎1: 1,
  坤二宫: 2, 坤2: 2,
  震三宫: 3, 震3: 3,
  巽四宫: 4, 巽4: 4,
  乾六宫: 6, 乾6: 6,
  兑七宫: 7, 兑7: 7,
  艮八宫: 8, 艮8: 8,
  离九宫: 9, 离9: 9,
}

const PALACE_LINK_RE = /(坎一宫|坤二宫|震三宫|巽四宫|乾六宫|兑七宫|艮八宫|离九宫|坎1|坤2|震3|巽4|乾6|兑7|艮8|离9)/g

function renderPalaceLinks(text, onFocusPalace) {
  if (!text || !onFocusPalace) return text
  const str = String(text)
  const parts = str.split(PALACE_LINK_RE)
  if (parts.length === 1) return str
  return parts.map((part, idx) => {
    const num = PALACE_NAME_TO_NUM[part]
    if (!num) return part
    return (
      <button
        key={`${part}-${idx}`}
        type="button"
        onClick={() => onFocusPalace(num)}
        title={`点击高亮并查看上方${part}`}
        className="mx-0.5 inline-flex items-baseline gap-0.5 border-b border-dashed border-[var(--qm-primary)] font-semibold text-[var(--qm-primary)] transition-colors hover:bg-[var(--qm-surface-2)]"
      >
        <span>{part}</span>
        <span aria-hidden="true" className="text-[10px] leading-none">↗</span>
      </button>
    )
  })
}

export default function VerdictAnalysisSection({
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
  onFocusPalace,
  footer = null,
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
    <section
      className="qm-card overflow-hidden animate-fadeIn"
      aria-label="奇门预测分析结果"
    >
      {/* 全宽顶部定调总栏 */}
      <div className="border-b border-[var(--qm-border)] bg-[var(--qm-surface-2)] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="qm-serif text-lg font-bold text-[var(--qm-primary)] sm:text-xl">
                玄枢智能断盘分析结果
              </h2>
              <p className="text-xs font-medium text-[var(--qm-ink)] sm:text-sm">
                <span className="font-semibold text-[var(--qm-primary)]">【{verdict.tag}】</span>
                {verdict.headline}
              </p>
              {loading && (
                <span className="text-xs text-[var(--qm-secondary)] animate-pulse">正在重新推演…</span>
              )}
            </div>
            {result.question && (
              <p className="mt-1 text-xs text-[var(--qm-muted)]">所问：{result.question}</p>
            )}
          </div>
          <span className={`shrink-0 px-3 py-1 text-xs font-semibold ${badgeClass}`}>
            {verdict.tendencyLabel}
          </span>
        </div>

        {(selfMeta || targetMeta || result.gender) && (
          <div className="mt-2.5 flex flex-wrap gap-2 border-t border-[var(--qm-border-soft)] pt-2.5 text-xs text-[var(--qm-ink-soft)]">
            {result.gender && <span>求测性别：{result.gender}</span>}
            {selfMeta && (
              <span className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5">
                本人年命：{selfMeta.label}（落{renderPalaceLinks(selfMeta.palace, onFocusPalace)}）
              </span>
            )}
            {targetMeta && (
              <span className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-2 py-0.5">
                对方年命：{targetMeta.label}（落{renderPalaceLinks(targetMeta.palace, onFocusPalace)}）
              </span>
            )}
          </div>
        )}
      </div>

      {yearChangeBanner && (
        <div className="qm-badge-accent border-b border-[var(--qm-border-soft)] px-5 py-2.5 text-xs leading-6 sm:px-6">
          {yearChangeBanner}
        </div>
      )}

      {/* 主体：桌面端 7:5 双栏均衡排布，移动端自动单列顺排 */}
      <div className="grid grid-cols-1 divide-y divide-[var(--qm-border-soft)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* 左 7 栏：核心预测结论 + 1/2/3/4 分条依据 + 专业参数核验 */}
        <div className="space-y-6 p-5 sm:p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">预测结论</h3>
              {onFocusPalace && (
                <span className="text-[11px] text-[var(--qm-muted)]">
                  点击文中宫名（如 离九宫↗）可高亮定位上方宫格
                </span>
              )}
            </div>
            <p className="mt-2.5 text-sm leading-7 text-[var(--qm-ink)] sm:text-[15px] sm:leading-8">
              {renderPalaceLinks(verdict.conclusion, onFocusPalace)}
            </p>
          </div>

          <div className="border-t border-[var(--qm-border-soft)] pt-5">
            <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">分析依据</h3>
            <div className="mt-3.5 space-y-5">
              {(verdict.grounds || []).map((group) => (
                <div key={group.title} className="space-y-2">
                  <h4 className="text-sm font-semibold text-[var(--qm-ink)]">{group.title}</h4>
                  <ul className="space-y-2 pl-4 text-xs leading-6 text-[var(--qm-ink-soft)] sm:text-sm sm:leading-7">
                    {(group.bullets || []).map((bullet, idx) => (
                      <li key={idx} className="list-disc">
                        {renderPalaceLinks(bullet, onFocusPalace)}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {(st || cleanReport) && (
            <details className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)]">
              <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold text-[var(--qm-primary)]">
                展开专业盘面参数核验（主用神计分基线 · 全局盘眼 · 应期候选 · v2.6 数据包）
              </summary>
              <div className="space-y-3 border-t border-[var(--qm-border-soft)] p-4 text-xs leading-6">
                {st && scope && (
                  <div className="grid gap-3 sm:grid-cols-2">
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
        </div>

        {/* 右 5 栏：玄枢提示与行动建议 + 年命重断 + 继续追问 */}
        <div className="space-y-5 bg-[var(--qm-surface-2)]/40 p-5 sm:p-6 lg:col-span-5">
          <div>
            <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">玄枢提示与行动建议</h3>
            {verdict.adviceIntro && (
              <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)]">
                {verdict.adviceIntro}
              </p>
            )}
            <div className="mt-3 space-y-2.5 border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-4 text-xs leading-6 text-[var(--qm-ink)] sm:text-sm sm:leading-7">
              {(verdict.actions || []).map((act, idx) => (
                <p key={idx}>{renderPalaceLinks(act, onFocusPalace)}</p>
              ))}
            </div>
          </div>

          {/* 快捷切换年命重断 */}
          <div className="border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] p-4">
            <div className="text-xs font-semibold text-[var(--qm-primary)]">
              结合出生年命微调重断（如 1997 / 1999 / 1964）
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={12}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                placeholder="本人出生年 如 1997"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-2 text-xs text-[var(--qm-ink)]"
              />
              <input
                type="text"
                maxLength={12}
                value={targetBirthYear}
                onChange={(e) => setTargetBirthYear(e.target.value)}
                placeholder="对方出生年 如 1995"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-2 text-xs text-[var(--qm-ink)]"
              />
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-2 text-xs text-[var(--qm-ink)]"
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

          {/* 针对本盘继续追问 */}
          <div className="border-t border-[var(--qm-border-soft)] pt-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--qm-primary)]">
                针对本盘继续追问
              </span>
              <button
                type="button"
                onClick={() => setShowAiModal((v) => !v)}
                className="text-xs font-medium text-[var(--qm-secondary)] hover:text-[var(--qm-primary)]"
              >
                {aiConfig.enabled ? '● AI 接口已启用' : '⚙ AI 接口设置'}
              </button>
            </div>

            {showAiModal && (
              <div className="mb-3 space-y-2.5 border border-[var(--qm-border)] bg-[var(--qm-surface)] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-[var(--qm-primary)]">
                    BYOK 大模型深度追问接口（OpenAI 兼容协议）
                  </div>
                  <span className="border border-[var(--qm-border-soft)] bg-[var(--qm-bg)] px-2 py-0.5 text-[10px] text-[var(--qm-muted)]">
                    Key 仅存当前会话（关闭标签页自动清除）
                  </span>
                </div>
                <p className="text-[var(--qm-muted)]">
                  默认使用内置本地奇门引擎即时应答（免 Key、零延迟）。填入个人 API Key 后，系统会将权威九宫数据包喂给大模型结合现实背景做深度追问；接口异常时自动回退本地引擎。
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--qm-muted)]">快捷预设：</span>
                  {AI_PROVIDER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setAiConfig((c) => ({
                          ...c,
                          apiUrl: preset.apiUrl,
                          model: preset.model,
                        }))
                      }
                      className="border border-[var(--qm-border-soft)] bg-[var(--qm-bg)] px-2 py-0.5 text-[11px] text-[var(--qm-ink-soft)] transition hover:border-[var(--qm-primary)] hover:text-[var(--qm-primary)]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={aiConfig.apiUrl}
                    onChange={(e) => setAiConfig((c) => ({ ...c, apiUrl: e.target.value }))}
                    placeholder="https://api.deepseek.com/v1/chat/completions"
                    className="w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="password"
                      autoComplete="off"
                      value={aiConfig.apiKey}
                      onChange={(e) => setAiConfig((c) => ({ ...c, apiKey: e.target.value }))}
                      placeholder="API Key (sk-...)"
                      className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig((c) => ({ ...c, model: e.target.value }))}
                      placeholder="模型 如 deepseek-chat"
                      className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[var(--qm-ink)]">
                    <input
                      type="checkbox"
                      checked={aiConfig.enabled}
                      onChange={(e) => setAiConfig((c) => ({ ...c, enabled: e.target.checked }))}
                    />
                    <span>启用外部 AI 回答</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {aiConfig.apiKey && (
                      <button
                        type="button"
                        onClick={() => {
                          clearAiKey()
                          setAiConfig((c) => ({ ...c, apiKey: '', enabled: false }))
                        }}
                        className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs text-[var(--qm-muted)] hover:border-red-400 hover:text-red-600"
                      >
                        清除 Key
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        saveAiConfig(aiConfig)
                        setShowAiModal(false)
                      }}
                      className="qm-btn-primary px-3 py-1.5 text-xs font-semibold"
                    >
                      保存配置
                    </button>
                  </div>
                </div>
              </div>
            )}

            {followHistory.length > 0 && (
              <div className="mb-3 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {followHistory.map((item, index) => (
                  <div
                    key={index}
                    className={
                      item.role === 'user'
                        ? 'ml-auto max-w-[90%] border border-[var(--qm-accent-border)] bg-[var(--qm-accent-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]'
                        : 'border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-3.5 py-2.5 text-xs leading-6 whitespace-pre-wrap text-[var(--qm-ink)]'
                    }
                  >
                    {item.content}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSendFollowUp} className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  maxLength={200}
                  value={followInput}
                  onChange={(e) => setFollowInput(e.target.value)}
                  placeholder="问应期、方位、对方态度或“年命改为1999”"
                  className="w-full border border-[var(--qm-border)] bg-[var(--qm-surface)] px-3 py-2 pr-12 text-xs text-[var(--qm-ink)]"
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[var(--qm-muted)]">
                  {followInput.length}/200
                </span>
              </div>
              <button
                type="submit"
                disabled={followLoading || !followInput.trim()}
                className="qm-btn-primary shrink-0 px-4 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {followLoading ? '推演中…' : '发送追问'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 全宽收尾底栏：完整导出、存入复盘册与免责声明 */}
      <footer className="border-t border-[var(--qm-border)] bg-[var(--qm-surface-2)]/70 px-5 py-4 sm:px-6">
        {footer}
        {verdict.disclaimer && (
          <p className="mt-3 border-t border-[var(--qm-border-soft)] pt-2.5 text-xs leading-6 text-[var(--qm-muted)]">
            {verdict.disclaimer}
          </p>
        )}
      </footer>
    </section>
  )
}

