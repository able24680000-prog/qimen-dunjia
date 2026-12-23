import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom'
import { lazy, Suspense, useEffect, useState } from 'react'
import Home from './pages/Home'
import Navbar from './components/Navbar'
import { SKIN_OPTIONS } from './lib/constants'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import ErrorBoundary from './components/ErrorBoundary'

const HomeConcept = import.meta.env.DEV ? lazy(() => import('./pages/HomeConcept')) : null
const HomeV2 = import.meta.env.DEV ? lazy(() => import('./pages/home-v2/HomeV2')) : null
const Divination = lazy(() => import('./pages/Divination'))
const Tools = lazy(() => import('./pages/Tools'))
const Knowledge = lazy(() => import('./pages/Knowledge'))
const Cases = lazy(() => import('./pages/Cases'))
const About = lazy(() => import('./pages/About'))

const routeMeta = {
  '/': {
    title: '奇门遁甲在线排盘｜时家奇门起局与九宫解读',
    description: '奇门遁甲在线排盘与复盘研习工具，支持时家阳盘拆补法起局、九宫四层解读、传统断语回链与浏览器本地复盘记录。',
  },
  '/divination': {
    title: '在线排盘｜时家奇门 · 转盘拆补 · 九宫推演',
    description: '按北京时间或指定时刻起局，查看九宫盘、值符值使、十干克应、空亡驿马与白话预测结论。',
  },
  '/tools': {
    title: '进阶工具与本地复盘册｜终身局 · 转宫对照 · 截图核盘',
    description: '管理浏览器本地奇门预测复盘记录，使用终身局候选、转宫条件比较与外部排盘截图核对工具。',
  },
  '/knowledge': {
    title: '奇门遁甲知识体系｜三奇六仪、八门九星八神与单宫断法',
    description: '系统整理时家奇门起局依据、三奇六仪、八门九星八神、四层盘结构、十课讲义与可验证断语规则。',
  },
  '/cases': {
    title: '奇门案例推演｜取用神、验证窗口与复盘标准',
    description: '通过事业、财务、感情、出行、健康与学业案例，学习取用神、盘面信号拆解与事前复盘口径。',
  },
  '/about': {
    title: '关于本站｜算法边界、本地隐私说明与免责声明',
    description: '了解本站定位、时家奇门 v2.6 算法口径、浏览器本地存储说明与理性使用边界。',
  },
}

function setMetaDescription(description) {
  let tag = document.querySelector('meta[name="description"]')
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', 'description')
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', description)
}

function setThemeColor(color) {
  let tag = document.querySelector('meta[name="theme-color"]')
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', 'theme-color')
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', color)
}

function getStoredSkin() {
  if (typeof window === 'undefined') return 'paper'
  const stored = window.localStorage.getItem('qimen-skin')
  return SKIN_OPTIONS.some((item) => item.value === stored) || stored === 'moon' ? stored : 'paper'
}

function PageFallback() {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center px-4 text-sm text-[var(--qm-muted)]">
      <span className="inline-flex items-center gap-2.5">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--qm-primary)]" />
        正在载入卷册…
      </span>
    </div>
  )
}

function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65dvh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="qm-serif border border-[var(--qm-border)] bg-[var(--qm-surface)] px-3 py-1 text-xs tracking-[0.2em] text-[var(--qm-secondary)]">
        路径未见
      </span>
      <h1 className="mt-5 text-3xl font-semibold text-[var(--qm-primary)] md:text-4xl">未找到该页面</h1>
      <p className="mt-3 max-w-md text-sm leading-7 text-[var(--qm-ink-soft)]">
        您访问的地址可能已移动或归档。可以从首页重新入局，或直接前往在线排盘与知识专题。
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/divination" className="qm-btn-primary px-5 py-2.5 text-sm font-medium">
          进入在线排盘
        </Link>
        <Link to="/" className="qm-btn-outline px-5 py-2.5 text-sm font-medium">
          返回首页
        </Link>
      </div>
    </div>
  )
}

export default function App() {
  const [skin, setSkin] = useState(getStoredSkin)
  const location = useLocation()
  const isStandaloneConcept = location.pathname === '/home-concept' || location.pathname === '/home-v2'
  const isFramedHome = location.pathname === '/' && skin !== 'moon'

  useEffect(() => {
    document.documentElement.dataset.qimenSkin = skin
    window.localStorage.setItem('qimen-skin', skin)
    setThemeColor(skin === 'jade' ? '#0c1513' : '#f3ece0')
  }, [skin])

  useEffect(() => {
    const metaPath = Object.keys(routeMeta)
      .filter((path) => path !== '/' && location.pathname.startsWith(`${path}/`))
      .sort((a, b) => b.length - a.length)[0]
    const meta = routeMeta[location.pathname] || routeMeta[metaPath] || routeMeta['/']
    document.title = meta.title
    setMetaDescription(meta.description)
  }, [location.pathname])

  return (
    <div
      data-qimen-skin={skin}
      className={`flex flex-col bg-transparent text-[var(--qm-ink)] ${
        isFramedHome ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      <ScrollToTop />
      {!isStandaloneConcept && <Navbar skin={skin} onSkinChange={setSkin} />}
      <main className={isFramedHome ? 'min-h-0 flex-1' : 'flex-1'}>
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Home skin={skin} />} />
              {import.meta.env.DEV && <Route path="/home-concept" element={<HomeConcept />} />}
              {import.meta.env.DEV && <Route path="/home-v2" element={<HomeV2 />} />}
              <Route path="/divination" element={<Divination />} />
              <Route path="/tools" element={<Tools />} />
              <Route path="/shijia" element={<Navigate to="/divination" replace />} />
              <Route path="/knowledge" element={<Knowledge />} />
              <Route path="/knowledge/:sectionId" element={<Knowledge />} />
              <Route path="/knowledge/course/:courseId" element={<Knowledge />} />
              <Route path="/cases" element={<Cases />} />
              <Route path="/cases/:caseId" element={<Cases />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      {!isStandaloneConcept && !isFramedHome && <Footer />}
    </div>
  )
}
