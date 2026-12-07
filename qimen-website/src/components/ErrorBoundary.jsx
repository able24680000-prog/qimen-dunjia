import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || '页面渲染时出现非预期异常。',
    }
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info?.componentStack)
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <span className="qm-serif border border-[var(--qm-border)] bg-[var(--qm-surface)] px-3 py-1 text-xs tracking-[0.2em] text-[var(--qm-secondary)]">
          运行异常兜底
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-[var(--qm-primary)] md:text-3xl">
          当前页面遇到意外错误
        </h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-[var(--qm-ink-soft)]">
          您的本地复盘记录保存在浏览器中，并未丢失。可以尝试恢复视图或刷新页面继续使用。
        </p>
        {this.state.message && (
          <p className="mt-3 max-w-lg break-all border border-[var(--qm-border-soft)] bg-[var(--qm-surface)] px-3 py-2 font-mono text-xs text-[var(--qm-muted)]">
            {this.state.message}
          </p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={this.handleReset}
            className="qm-btn-primary px-5 py-2.5 text-sm font-medium"
          >
            恢复当前页面
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="qm-btn-outline px-5 py-2.5 text-sm font-medium"
          >
            刷新重试
          </button>
        </div>
      </div>
    )
  }
}
