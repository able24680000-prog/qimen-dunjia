import { useState } from 'react'
import {
  askFollowUpQuestion,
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
  embedded = false,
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
      className={embedded ? 'animate-fadeIn' : 'qm-card p-5 sm:p-7 animate-fadeIn'}
      aria-label="奇门预测分析结果"
    >
      {/* 紧贴九宫底部的核心定调与问项摘要条 */}
      <div
        className={
          embedded
            ? 'mx-4 border-y border-[var(--qm-border)] bg-[var(--qm-surface-2)] px-4 py-3 text-xs sm:mx-6 sm:text-sm'
            : 'mb-5 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-4 py-3 text-xs sm:text-sm'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1 font-medium text-[var(--qm-ink)]">
            <span className="font-semibold text-[var(--qm-primary)]">【{verdict.tag}】</span>
            <span>{verdict.headline}</span>
            {result.question && (
              <span className="mt-1 block text-xs text-[var(--qm-muted)]">
                所问：{result.question}
              </span>
            )}
          </div>
          <span className={`shrink-0 px-3 py-1 text-xs font-semibold ${badgeClass}`}>
            {verdict.tendencyLabel}
          </span>
        </div>

        {(selfMeta || targetMeta || result.gender) && (
          <div className="mt-2 flex flex-wrap gap-2 border-t border-[var(--qm-border-soft)] pt-2 text-xs text-[var(--qm-ink-soft)]">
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

      <div className={embedded ? 'px-4 pt-5 pb-6 sm:px-6' : ''}>
        {yearChangeBanner && (
          <div className="qm-badge-accent mb-5 px-4 py-2.5 text-xs leading-6">
            {yearChangeBanner}
          </div>
        )}

        {/* 标题栏 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--qm-border)] pb-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="qm-serif text-lg font-bold text-[var(--qm-primary)] sm:text-xl">
              玄枢智能断盘分析结果
            </h2>
            {onFocusPalace && (
              <span className="text-[11px] text-[var(--qm-muted)]">
                点击文中宫名（如 离九宫↗）可高亮定位上方宫格
              </span>
            )}
          </div>
          {loading && <span className="text-xs text-[var(--qm-secondary)] animate-pulse">正在重新推演…</span>}
        </div>

        {/* 一、核心预测结论 */}
        <div className="mt-5">
          <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">预测结论</h3>
          <p className="mt-2 text-sm leading-7 text-[var(--qm-ink)] sm:text-[15px] sm:leading-8">
            {renderPalaceLinks(verdict.conclusion, onFocusPalace)}
          </p>
        </div>

        {/* 二、分条分析依据 */}
        <div className="mt-6 border-t border-[var(--qm-border-soft)] pt-5">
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

        {/* 三、行动建议与应期提示 */}
        <div className="mt-6 border-t border-[var(--qm-border-soft)] pt-5">
          <h3 className="text-sm font-bold tracking-[0.06em] text-[var(--qm-primary)]">玄枢提示与行动建议</h3>
          {verdict.adviceIntro && (
            <p className="mt-2 text-xs leading-6 text-[var(--qm-ink-soft)] sm:text-sm sm:leading-7">
              {verdict.adviceIntro}
            </p>
          )}
          <div className="mt-3 space-y-2 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4 text-xs leading-6 text-[var(--qm-ink)] sm:text-sm sm:leading-7">
            {(verdict.actions || []).map((act, idx) => (
              <p key={idx}>{renderPalaceLinks(act, onFocusPalace)}</p>
            ))}
          </div>
        </div>

      {/* 四、快捷切换年命重断条（参考图改年命体验） */}
      <div className="mt-6 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--qm-primary)]">
            结合出生年命微调重断（输入四位年份自动换算干支，如 1997 / 1999 / 1964）
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-4">
          <input
            type="text"
            maxLength={12}
            value={birthYear}
            onChange={(e) => setBirthYear(e.target.value)}
            placeholder="本人出生年 如 1997"
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          />
          <input
            type="text"
            maxLength={12}
            value={targetBirthYear}
            onChange={(e) => setTargetBirthYear(e.target.value)}
            placeholder="对方出生年 如 1995"
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3 py-2 text-xs text-[var(--qm-ink)]"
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

      {/* 五、继续追问（默认本地即时盘面应答 + 预留 AI 大模型追问接口） */}
      <div className="mt-5 border-t border-[var(--qm-border-soft)] pt-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--qm-primary)]">
            针对本盘继续追问（支持问应期时间、有利方位、对方心态、资金风控，或输入“年命改为1999”）
          </span>
          <button
            type="button"
            onClick={() => setShowAiModal((v) => !v)}
            className="text-xs font-medium text-[var(--qm-secondary)] hover:text-[var(--qm-primary)]"
          >
            {aiConfig.enabled ? '● AI 大模型接口已启用（设置）' : '⚙ AI 追问接口设置（预留）'}
          </button>
        </div>

        {showAiModal && (
          <div className="mb-3 space-y-2.5 border border-[var(--qm-border)] bg-[var(--qm-surface-2)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--qm-primary)]">
              预留 AI 大模型深度追问接口（兼容 DeepSeek / 通义千问 / OpenAI 接口协议）
            </div>
            <p className="text-[var(--qm-muted)]">
              默认关闭时使用内置本地奇门引擎即时应答（免 Key、零延迟）。开启后将把本局权威排盘数据包发送至您配置的接口进行多轮自由对话（密钥仅保存在当前浏览器本地）。
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={aiConfig.apiUrl}
                onChange={(e) => setAiConfig((c) => ({ ...c, apiUrl: e.target.value }))}
                placeholder="https://api.deepseek.com/v1/chat/completions"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="password"
                value={aiConfig.apiKey}
                onChange={(e) => setAiConfig((c) => ({ ...c, apiKey: e.target.value }))}
                placeholder="输入 API Key (sk-...)"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={aiConfig.model}
                onChange={(e) => setAiConfig((c) => ({ ...c, model: e.target.value }))}
                placeholder="模型名 如 deepseek-chat"
                className="border border-[var(--qm-border)] bg-[var(--qm-bg)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[var(--qm-ink)]">
                <input
                  type="checkbox"
                  checked={aiConfig.enabled}
                  onChange={(e) => setAiConfig((c) => ({ ...c, enabled: e.target.checked }))}
                />
                <span>启用外部 AI 大模型回答追问</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  saveAiConfig(aiConfig)
                  setShowAiModal(false)
                }}
                className="qm-btn-primary px-3 py-1.5 text-xs font-semibold"
              >
                保存接口配置
              </button>
            </div>
          </div>
        )}

        {followHistory.length > 0 && (
          <div className="mb-3 space-y-2.5">
            {followHistory.map((item, index) => (
              <div
                key={index}
                className={
                  item.role === 'user'
                    ? 'ml-auto max-w-[88%] border border-[var(--qm-accent-border)] bg-[var(--qm-accent-soft)] px-3.5 py-2 text-xs text-[var(--qm-ink)] sm:text-sm'
                    : 'border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)] px-4 py-3 text-xs leading-6 whitespace-pre-wrap text-[var(--qm-ink)] sm:text-sm sm:leading-7'
                }
              >
                {item.content}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleSendFollowUp} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <input
              type="text"
              maxLength={200}
              value={followInput}
              onChange={(e) => setFollowInput(e.target.value)}
              placeholder="有疑问？继续追问（例如：大概什么时候有转机？需要注意哪个方位？对方心里怎么想？）"
              className="w-full border border-[var(--qm-border)] bg-[var(--qm-bg)] px-3.5 py-2.5 pr-14 text-xs text-[var(--qm-ink)] sm:text-sm"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[var(--qm-muted)]">
              {followInput.length}/200
            </span>
          </div>
          <button
            type="submit"
            disabled={followLoading || !followInput.trim()}
            className="qm-btn-primary shrink-0 px-5 py-2.5 text-xs font-semibold disabled:opacity-50 sm:text-sm"
          >
            {followLoading ? '推演中…' : '发送追问'}
          </button>
        </form>
      </div>

      {/* 底层专业核验折叠区（保留应期候选与 v2.6 数据包核对，默认收起不干扰阅读） */}
      {(st || cleanReport) && (
        <details className="mt-5 border border-[var(--qm-border-soft)] bg-[var(--qm-surface-2)]">
          <summary className="cursor-pointer px-4 py-2.5 text-xs font-semibold text-[var(--qm-primary)]">
            展开专业盘面参数核验（主用神计分基线 · 全局盘眼 · 应期候选 · v2.6 数据包）
          </summary>
          <div className="space-y-3 border-t border-[var(--qm-border-soft)] p-4 text-xs leading-6">
            {st && scope && (
              <div className="grid gap-3 md:grid-cols-2">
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

      <p className="mt-5 border-t border-[var(--qm-border-soft)] pt-3 text-xs leading-6 text-[var(--qm-muted)]">
        {verdict.disclaimer}
      </p>
      </div>
    </section>
  )
}

