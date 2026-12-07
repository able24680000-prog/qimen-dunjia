import { Link } from 'react-router-dom'
import { NAV_LINKS } from '../lib/constants'

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--qm-border)] bg-[var(--qm-surface)] py-9">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.3fr_0.9fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="qm-serif grid h-6 w-6 place-items-center border border-[var(--qm-primary)] text-xs font-semibold text-[var(--qm-primary)]">
                奇
              </span>
              <span className="qm-serif text-base font-semibold tracking-[0.16em] text-[var(--qm-primary)]">
                奇门遁甲 · 在线排盘与复盘研习
              </span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-6 text-[var(--qm-ink-soft)]">
              采用时家阳盘转盘拆补法（v2.6 口径），所有起局计算与复盘记录均在您的浏览器本地执行，不上传提问内容。
            </p>
          </div>

          <div>
            <div className="text-xs font-semibold tracking-[0.12em] text-[var(--qm-secondary)]">站点导航</div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className="text-sm text-[var(--qm-ink-soft)] transition-colors hover:text-[var(--qm-primary)]"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold tracking-[0.12em] text-[var(--qm-secondary)]">使用边界</div>
            <p className="mt-3 text-xs leading-6 text-[var(--qm-muted)]">
              本站仅供传统文化学习、时空模型推演与个人复盘参考，不构成医疗、法律、投资或重大人生决策建议。
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-col justify-between gap-2 border-t border-[var(--qm-border-soft)] pt-5 text-xs text-[var(--qm-muted)] sm:flex-row">
          <span>© {new Date().getFullYear()} 奇门遁甲排盘系统 · 时家阳盘转盘拆补</span>
          <span>一盘一问 · 事前立据 · 事后复盘</span>
        </div>
      </div>
    </footer>
  )
}
