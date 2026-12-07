import { Link, useLocation } from 'react-router-dom'
import { NAV_LINKS, SKIN_OPTIONS } from '../lib/constants'

export default function Navbar({ skin, onSkinChange }) {
  const location = useLocation()

  return (
    <header
      className="sticky top-0 z-50 border-b border-[var(--qm-border)] backdrop-blur-md"
      style={{ backgroundColor: 'var(--qm-nav-bg)' }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
          <Link
            to="/"
            id="nav-brand-link"
            className="group flex shrink-0 items-center gap-3 text-[var(--qm-ink)] transition-colors hover:text-[var(--qm-primary)]"
          >
            <span
              aria-hidden="true"
              className="qm-serif grid h-8 w-8 place-items-center border border-[var(--qm-primary)] text-sm font-semibold text-[var(--qm-primary)] transition-colors group-hover:bg-[var(--qm-primary)] group-hover:text-[var(--qm-on-primary)]"
            >
              奇
            </span>
            <span className="leading-none">
              <span className="qm-serif block text-lg font-semibold tracking-[0.18em] text-[var(--qm-primary)]">
                奇门遁甲
              </span>
              <span className="mt-1 hidden text-[10px] tracking-[0.2em] text-[var(--qm-muted)] sm:block">
                时家阳盘 · 拆补推演
              </span>
            </span>
          </Link>

          <nav
            aria-label="主导航"
            className="order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-[var(--qm-border-soft)] pt-2 sm:order-none sm:w-auto sm:flex-1 sm:justify-center sm:border-t-0 sm:pt-0"
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                link.path === '/'
                  ? location.pathname === '/'
                  : location.pathname === link.path || location.pathname.startsWith(`${link.path}/`)
              return (
                <Link
                  key={link.path}
                  id={`nav-link-${link.path === '/' ? 'home' : link.path.slice(1)}`}
                  to={link.path}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative whitespace-nowrap px-3.5 py-1.5 text-sm font-medium transition-colors md:px-4 ${
                    isActive
                      ? 'bg-[var(--qm-primary)] text-[var(--qm-on-primary)]'
                      : 'text-[var(--qm-ink-soft)] hover:bg-[var(--qm-surface-2)] hover:text-[var(--qm-primary)]'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          <div
            role="group"
            aria-label="界面主题切换"
            className="flex shrink-0 items-center border border-[var(--qm-border)] bg-[var(--qm-surface)] p-0.5"
          >
            {SKIN_OPTIONS.map((option) => {
              const isActive = skin === option.value
              return (
                <button
                  key={option.value}
                  id={`skin-switch-${option.value}`}
                  type="button"
                  title={option.title}
                  aria-pressed={isActive}
                  onClick={() => onSkinChange(option.value)}
                  className={`whitespace-nowrap px-2.5 py-1 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--qm-secondary)] text-[var(--qm-on-secondary)]'
                      : 'text-[var(--qm-muted)] hover:bg-[var(--qm-surface-2)] hover:text-[var(--qm-ink)]'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </header>
  )
}
