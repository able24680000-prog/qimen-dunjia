import { useState, useCallback } from 'react'

export default function ChartActions({ result, gridRef, saved, onSave, compact = false }) {
  const [feedback, setFeedback] = useState('')
  const [savingImage, setSavingImage] = useState(false)

  const notify = (msg) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(''), 2600)
  }

  const handleCopy = useCallback(async () => {
    if (!result) return
    const v = result.verdict
    const verdictLines = v
      ? [
          '',
          `【${v.tag || '预测分析'} · ${v.tendencyLabel || ''}】`,
          `结论：${v.conclusion || ''}`,
          '',
          '分析依据：',
          ...(v.grounds || []).flatMap((g) => [g.title, ...(g.bullets || []).map((b) => `  - ${b}`)]),
          '',
          '行动建议：',
          ...(v.adviceIntro ? [v.adviceIntro] : []),
          ...(v.actions || []),
        ]
      : []
    const lines = [
      '========== 奇门遁甲排盘与预测分析（v2.6） ==========',
      `起局时间：${result.time || ''}`,
      `四柱干支：${result.header?.ganzhi || ''}`,
      `局式节气：${result.header?.ju_name || ''} ${result.header?.term ? `· ${result.header.term}` : ''}`,
      `旬首旬空：${result.header?.旬首 || ''}旬（空${result.header?.旬空地支 || ''}）`,
      `值符值使：值符 ${result.header?.值符?.join(' · ') || ''} ｜ 值使 ${result.header?.值使?.join(' · ') || ''}`,
      `时间口径：${result.timeConvention || ''}`,
      ...(result.question ? [`所问事项：${result.question}`] : []),
      ...verdictLines,
      '',
      '仅供参考与复盘研习，不构成医疗、法律、投资或重大人生决策建议。',
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      notify('已复制盘面与预测结论')
    } catch {
      notify('复制失败，请检查浏览器剪贴板权限')
    }
  }, [result])

  const handleSaveImage = useCallback(async () => {
    if (!gridRef?.current) return
    setSavingImage(true)
    try {
      const { toPng } = await import('html-to-image')
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--qm-surface').trim() || '#fcf9f2'
      const url = await toPng(gridRef.current, {
        backgroundColor: bg,
        pixelRatio: 2,
        cacheBust: true,
      })
      const link = document.createElement('a')
      link.href = url
      link.download = `奇门排盘_${(result?.time || 'chart').replace(/[:\s]/g, '-')}.png`
      link.click()
      notify('已导出高清盘面图片')
    } catch {
      notify('导出图片失败，请重试')
    } finally {
      setSavingImage(false)
    }
  }, [gridRef, result?.time])

  const handleSaveCase = useCallback(() => {
    const ok = onSave?.()
    if (ok) notify('已存入浏览器本地复盘册')
    else notify('保存失败，请检查浏览器存储空间')
  }, [onSave])

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          title="复制盘面与预测结论"
          className="qm-btn-outline bg-[var(--qm-surface)] px-2.5 py-1 text-xs font-medium"
        >
          复制
        </button>
        <button
          type="button"
          disabled={savingImage}
          onClick={handleSaveImage}
          title="导出九宫盘高清图片"
          className="qm-btn-outline bg-[var(--qm-surface)] px-2.5 py-1 text-xs font-medium disabled:opacity-50"
        >
          {savingImage ? '生成中…' : '存图'}
        </button>
        {(result?.verdict || result?.report) && (
          <button
            type="button"
            disabled={saved}
            onClick={handleSaveCase}
            title="存入本地复盘册"
            className={`px-2.5 py-1 text-xs font-semibold ${
              saved
                ? 'qm-badge-accent cursor-default'
                : 'border border-[var(--qm-primary)] bg-[var(--qm-surface)] text-[var(--qm-primary)] transition-colors hover:bg-[var(--qm-primary)] hover:text-[var(--qm-on-primary)]'
            }`}
          >
            {saved ? '✓ 已存' : '存入复盘'}
          </button>
        )}
        {feedback && (
          <span role="status" className="qm-badge-accent px-2 py-0.5 text-[11px] font-medium animate-fadeIn">
            {feedback}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2.5">
        <button
          id="btn-copy-chart"
          type="button"
          onClick={handleCopy}
          className="qm-btn-outline px-4 py-2 text-xs font-semibold sm:text-sm"
        >
          复制盘面与预测结论
        </button>

        <button
          id="btn-export-png"
          type="button"
          disabled={savingImage}
          onClick={handleSaveImage}
          className="qm-btn-outline px-4 py-2 text-xs font-semibold disabled:opacity-50 sm:text-sm"
        >
          {savingImage ? '正在生成图片…' : '导出九宫盘图片'}
        </button>

        {(result?.verdict || result?.report) && (
          <button
            id="btn-save-review"
            type="button"
            disabled={saved}
            onClick={handleSaveCase}
            className={`px-4 py-2 text-xs font-semibold sm:text-sm ${
              saved
                ? 'qm-badge-accent cursor-default'
                : 'qm-btn-primary'
            }`}
          >
            {saved ? '✓ 已存入本地复盘册' : '存入本地复盘册'}
          </button>
        )}
      </div>

      {feedback && (
        <span role="status" className="qm-badge-accent px-3 py-1.5 text-xs font-medium animate-fadeIn">
          {feedback}
        </span>
      )}
    </div>
  )
}
