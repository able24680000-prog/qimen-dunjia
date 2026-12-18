import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

// 兼容直接访问非哈希路径（如 /divination、/knowledge、/cases、/about）
if (typeof window !== 'undefined' && !window.location.hash) {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  const rawPath = window.location.pathname
  const subPath = base && rawPath.startsWith(base) ? rawPath.slice(base.length) || '/' : rawPath
  if (subPath && subPath !== '/' && subPath !== '/index.html') {
    const cleanSub = subPath.replace(/\/index\.html$/, '') || '/'
    if (cleanSub !== '/') {
      window.history.replaceState(null, '', `${base || ''}/#${cleanSub}${window.location.search}`)
    }
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = `${import.meta.env.BASE_URL || '/'}sw.js`
    navigator.serviceWorker.register(swUrl).catch(() => {
      // ignore SW registration failure (e.g. private browsing restrictions)
    })
  })
}
