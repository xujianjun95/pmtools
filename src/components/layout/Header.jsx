import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import ChartLine from 'kubai-icons-react/line/icons/chart-line'
import CircleX from 'kubai-icons-react/line/icons/circle-x'
import Cube from 'kubai-icons-react/line/icons/cube'
import FileText from 'kubai-icons-react/line/icons/file-text'
import Globe from 'kubai-icons-react/line/icons/globe'
import Menu from 'kubai-icons-react/line/icons/menu'
import Newspaper from 'kubai-icons-react/line/icons/newspaper'
import User from 'kubai-icons-react/line/icons/user'
import { scrollToBuildsGallery, scrollToBuildsNavState } from '../../utils/scrollBuildsGallery'
import { scrollToSection } from '../../utils/scrollToSection'
import ThemeToggle from '../common/ThemeToggle'

const NEWS_SECTION_ID = 'news-section'
const scrollToNewsNavState = Object.freeze({ scrollToNews: true })

function scrollToNewsSection() {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scrollToSection(NEWS_SECTION_ID, reduced ? 'auto' : 'smooth')
}

import styles from './Header.module.css'

function NavIcon({ icon: Icon }) {
  return <Icon className={styles.navIcon} size={16} color="currentColor" trigger="auto" aria-hidden="true" focusable="false" />
}

function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dashboardLinkRef = useRef(null)
  const mobileMenuRef = useRef(null)
  const mobileToggleRef = useRef(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false })
  /** 首页点「造物」或「资讯」后把指示线挪到对应链接下；点 Logo 会清掉 */
  const [activeNav, setActiveNav] = useState(null) // 'builds' | 'news' | null
  const navRef = useRef(null)
  const buildsLinkRef = useRef(null)
  const newsLinkRef = useRef(null)
  const articlesLinkRef = useRef(null)
  const aboutLinkRef = useRef(null)
  const qdiiLinkRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  const currentNav =
    location.pathname === '/qdii/dashboard' ? 'dashboard' :
    location.pathname === '/qdii' || location.pathname.startsWith('/qdii/') ? 'qdii' :
    location.pathname === '/articles' ? 'articles' :
    location.pathname === '/about' ? 'about' :
    location.pathname === '/' ? activeNav : null

  // 接收从 HomePage 传来的滚动状态，自动高亮对应导航
  useEffect(() => {
    if (location.pathname !== '/') return
    if (location.state?.scrollToBuilds) setActiveNav('builds')
    if (location.state?.scrollToNews) setActiveNav('news')
  }, [location.pathname, location.state])

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const nav = navRef.current
      if (!nav) return

      let targetEl = null
      if (location.pathname === '/about') {
        targetEl = aboutLinkRef.current
      } else if (location.pathname === '/articles') {
        targetEl = articlesLinkRef.current
      } else if (location.pathname === '/qdii/dashboard') {
        targetEl = dashboardLinkRef.current
      } else if (location.pathname === '/qdii' || location.pathname.startsWith('/qdii/')) {
        targetEl = qdiiLinkRef.current
      } else if (location.pathname === '/') {
        if (activeNav === 'builds') targetEl = buildsLinkRef.current
        if (activeNav === 'news') targetEl = newsLinkRef.current
      }

      if (!targetEl) {
        setIndicator((prev) =>
          prev.visible ? { ...prev, visible: false } : prev
        )
        return
      }

      setIndicator({
        left: targetEl.getBoundingClientRect().left - nav.getBoundingClientRect().left,
        width: targetEl.offsetWidth,
        visible: true,
      })
    }

    updateIndicator()
    window.addEventListener('resize', updateIndicator)
    return () => window.removeEventListener('resize', updateIndicator)
  }, [location.pathname, activeNav])

  useEffect(() => {
    if (!mobileMenuOpen) return
    const handlePointerDown = (event) => {
      if (!mobileMenuRef.current?.contains(event.target) && !mobileToggleRef.current?.contains(event.target)) {
        setMobileMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
        mobileToggleRef.current?.focus()
      }
    }
    const breakpoint = window.matchMedia('(max-width: 768px)')
    const handleBreakpoint = () => {
      if (!breakpoint.matches) setMobileMenuOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    breakpoint.addEventListener('change', handleBreakpoint)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      breakpoint.removeEventListener('change', handleBreakpoint)
    }
  }, [mobileMenuOpen])

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const handleLogoClick = (e) => {
    setMobileMenuOpen(false)
    setActiveNav(null)
    if (location.pathname !== '/') return
    e.preventDefault()
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  }

  const handleBuildsClick = (e) => {
    e.preventDefault()
    setActiveNav('builds')
    if (location.pathname !== '/') {
      navigate('/', { state: scrollToBuildsNavState })
      return
    }
    scrollToBuildsGallery()
  }

  const handleNewsClick = (e) => {
    e.preventDefault()
    setActiveNav('news')
    if (location.pathname !== '/') {
      navigate('/', { state: scrollToNewsNavState })
      return
    }
    scrollToNewsSection()
  }

  return (
    <header className={styles.shell}>
      <div className={styles.bar}>
        <div className={styles.barInner}>
          <div className={styles.left}>
            <Link to="/" className={styles.logo} onClick={handleLogoClick}>
              Pmtools
            </Link>
            <nav
              ref={navRef}
              className={styles.nav}
              style={{
                '--indicator-left': `${indicator.left}px`,
                '--indicator-width': `${indicator.width}px`,
                '--indicator-opacity': indicator.visible ? 1 : 0,
              }}
            >
              <Link
                ref={buildsLinkRef}
                to="/"
                className={styles.navLink}
                data-active={currentNav === 'builds'}
                aria-current={currentNav === 'builds' ? 'location' : undefined}
                onClick={handleBuildsClick}
              >
                <NavIcon icon={Cube} />
                造物
              </Link>
              <Link
                ref={newsLinkRef}
                to="/"
                className={styles.navLink}
                data-active={currentNav === 'news'}
                aria-current={currentNav === 'news' ? 'location' : undefined}
                onClick={handleNewsClick}
              >
                <NavIcon icon={Newspaper} />
                资讯
              </Link>
              <Link
                ref={qdiiLinkRef}
                to="/qdii"
                className={styles.navLink}
                data-active={currentNav === 'qdii'}
                aria-current={location.pathname === '/qdii' ? 'page' : undefined}
                onClick={() => setActiveNav(null)}
              >
                <NavIcon icon={ChartLine} />
                QDII 监控
              </Link>
              <Link
                ref={dashboardLinkRef}
                to="/qdii/dashboard"
                className={styles.navLink}
                data-active={currentNav === 'dashboard'}
                aria-current={currentNav === 'dashboard' ? 'page' : undefined}
                onClick={() => setActiveNav(null)}
              >
                <NavIcon icon={Globe} />
                全球行情
              </Link>
              <Link
                ref={articlesLinkRef}
                to="/articles"
                className={styles.navLink}
                data-active={currentNav === 'articles'}
                aria-current={location.pathname === '/articles' ? 'page' : undefined}
                onClick={() => setActiveNav(null)}
              >
                <NavIcon icon={FileText} />
                文章
              </Link>
              <Link
                ref={aboutLinkRef}
                to="/about"
                className={styles.navLink}
                data-active={currentNav === 'about'}
                aria-current={location.pathname === '/about' ? 'page' : undefined}
                onClick={() => setActiveNav(null)}
              >
                <NavIcon icon={User} />
                关于我
              </Link>
            </nav>
          </div>
          <button
            ref={mobileToggleRef}
            type="button"
            className={styles.mobileToggle}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-site-nav"
            aria-label={mobileMenuOpen ? '关闭网站导航' : '打开网站导航'}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            <NavIcon icon={mobileMenuOpen ? CircleX : Menu} />
          </button>
          <div className={styles.right}>
            <ThemeToggle />
          </div>
        </div>
      </div>
      <div
        ref={mobileMenuRef}
        id="mobile-site-nav"
        className={`${styles.mobileMenu} ${mobileMenuOpen ? styles.mobileMenuOpen : ''}`}
        aria-hidden={!mobileMenuOpen}
        inert={!mobileMenuOpen}
      >
        <nav aria-label="手机网站导航" onClick={(event) => {
          if (event.target.closest('a')) setMobileMenuOpen(false)
        }}>
          <Link to="/" data-active={currentNav === 'builds'} aria-current={currentNav === 'builds' ? 'location' : undefined} onClick={handleBuildsClick}><NavIcon icon={Cube} />造物</Link>
          <Link to="/" data-active={currentNav === 'news'} aria-current={currentNav === 'news' ? 'location' : undefined} onClick={handleNewsClick}><NavIcon icon={Newspaper} />资讯</Link>
          <Link to="/qdii" data-active={currentNav === 'qdii'} aria-current={location.pathname === '/qdii' ? 'page' : undefined}><NavIcon icon={ChartLine} />QDII 监控</Link>
          <Link to="/qdii/dashboard" data-active={currentNav === 'dashboard'} aria-current={currentNav === 'dashboard' ? 'page' : undefined}><NavIcon icon={Globe} />全球行情</Link>
          <Link to="/articles" data-active={currentNav === 'articles'} aria-current={location.pathname === '/articles' ? 'page' : undefined}><NavIcon icon={FileText} />文章</Link>
          <Link to="/about" data-active={currentNav === 'about'} aria-current={location.pathname === '/about' ? 'page' : undefined}><NavIcon icon={User} />关于我</Link>
        </nav>
        <div className={styles.mobileTheme}><span>外观</span><ThemeToggle /></div>
      </div>
    </header>
  )
}

export default Header
