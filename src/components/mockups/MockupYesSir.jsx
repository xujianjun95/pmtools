import { useEffect, useRef, useState } from 'react'
import yessirLogo from '../../assets/mockups/yessir-logo.png'
import styles from './MockupYesSir.module.css'

function BrandFavicon({ brand, className = '' }) {
  let svg = null

  if (brand === 'figma') {
    svg = (
      <svg viewBox="0 0 38 57" className={styles.favSvg} aria-hidden="true">
        <path d="M19 28.5A9.5 9.5 0 1 1 28.5 19 9.5 9.5 0 0 1 19 28.5Z" fill="#1ABCFE" />
        <path d="M9.5 47.5A9.5 9.5 0 0 1 19 38v9.5a9.5 9.5 0 0 1-9.5 0Z" fill="#0ACF83" />
        <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19Z" fill="#FF7262" />
        <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="#F24E1E" />
        <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="#A259FF" />
      </svg>
    )
  } else if (brand === 'github') {
    svg = (
      <svg viewBox="0 0 16 16" className={`${styles.favSvg} ${styles.favGithub}`} aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
        />
      </svg>
    )
  } else if (brand === 'feishu') {
    svg = (
      <svg viewBox="0 0 24 24" className={styles.favSvg} aria-hidden="true">
        <path d="M5.5 3.2c4.1 1.6 7.4 4.2 9.4 7.7L9.3 13.4 4.2 5.4c-.5-.8.4-2.5 1.3-2.2Z" fill="#00D6B9" />
        <path d="M19.8 6.8c-2.6 1.8-6.4 3.8-10.5 6.6l-1.9 5.5c4.7-1.1 9.6-4.1 12.9-8.8.7-1 .4-3.9-.5-3.3Z" fill="#3370FF" />
        <path d="M4.2 5.4c2.4 2.5 5.1 4.6 7.9 6.2L9.3 13.4 7.4 18.9c-2.5-3.5-3.8-8.2-3.2-13.5Z" fill="#1456F0" />
        <path d="M7.4 18.9l4.9-5.5c2.2 1.6 4.7 2.5 7.2 2.4-2.9 2.7-7.4 4.4-12.1 3.1Z" fill="#00B6A0" opacity="0.92" />
      </svg>
    )
  } else if (brand === 'notion') {
    svg = (
      <svg viewBox="0 0 24 24" className={`${styles.favSvg} ${styles.favNotion}`} aria-hidden="true">
        <path
          d="M4.8 4.4 16.9 3.5c1.1-.1 1.4.1 2.2.7l2.5 1.8c.4.3.5.4.5.8v12.8c0 .8-.3 1.3-1.3 1.4l-13.9.8c-.7 0-1.1-.1-1.5-.6L3.2 18.2c-.4-.5-.6-.9-.6-1.5V5.7c0-.7.4-1.2 1.2-1.3Z"
          fill="var(--ys-notion-bg)"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M8.6 9.5v8.3M8.6 9.5l6.1 8.1V9.2"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  } else if (brand === 'google') {
    svg = (
      <svg viewBox="0 0 24 24" className={styles.favSvg} aria-hidden="true">
        <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.84Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.11A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.29a12 12 0 0 0 0 10.8l4-3.11Z" />
        <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l4 3.11c.94-2.84 3.59-4.95 6.71-4.95Z" />
      </svg>
    )
  }

  return <span className={`${styles.fav} ${className}`}>{svg}</span>
}

function PinIcon() {
  return (
    <svg
      className={styles.pinIcon}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.5 2.5 13.5 6.5 11.2 8.8l-.6 3L4.2 5.4l3-.6Z" />
      <path d="m7.4 8.6-4.2 4.2" />
    </svg>
  )
}

function AiSparkIcon({ className = '' }) {
  return (
    <svg className={`${styles.aiIcon} ${className}`} viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M6.04 5.1a.75.75 0 0 1 1.48 0A2.92 2.92 0 0 0 10.9 8.48a.75.75 0 0 1 0 1.48 2.92 2.92 0 0 0-3.38 3.38.75.75 0 0 1-1.48 0A2.92 2.92 0 0 0 2.66 9.96a.75.75 0 0 1 0-1.48A2.92 2.92 0 0 0 6.04 5.1Z"
        fill="currentColor"
        opacity="0.72"
      />
      <path
        d="M11.25 2.48a.5.5 0 0 1 1 0A1.31 1.31 0 0 0 13.52 3.75a.5.5 0 0 1 0 1 1.31 1.31 0 0 0-1.27 1.27.5.5 0 0 1-1 0A1.31 1.31 0 0 0 9.98 4.75a.5.5 0 0 1 0-1 1.31 1.31 0 0 0 1.27-1.27Z"
        fill="currentColor"
      />
    </svg>
  )
}

const SCATTER_CARDS = [
  { key: 's1', brand: 'figma', className: 'scatter1', lineW: '58%' },
  { key: 's2', brand: 'github', className: 'scatter2', lineW: '62%' },
  { key: 's3', brand: 'feishu', className: 'scatter3', lineW: '52%' },
  { key: 's4', brand: 'notion', className: 'scatter4', lineW: '64%' },
  { key: 's5', brand: 'google', className: 'scatter5', lineW: '50%' },
  { key: 's6', brand: 'figma', className: 'scatter6', lineW: '56%' },
]

const AI_GROUPS = [
  {
    key: 'design',
    title: '产品设计',
    count: 3,
    brands: ['figma', 'notion'],
    cardClass: 'groupCard1',
    dotClass: 'groupDotDesign',
  },
  {
    key: 'dev',
    title: '开发进度',
    count: 4,
    brands: ['github', 'google'],
    cardClass: 'groupCard2',
    dotClass: 'groupDotDev',
  },
  {
    key: 'ux',
    title: '用户研究',
    count: 3,
    brands: ['feishu', 'notion'],
    cardClass: 'groupCard3',
    dotClass: 'groupDotUx',
  },
]

function MockupYesSir({ isActive = false }) {
  const demoRef = useRef(null)
  const [isInView, setIsInView] = useState(true)
  const [isDocVisible, setIsDocVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  )

  useEffect(() => {
    const el = demoRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined

    const io = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting)
      },
      { threshold: 0.01 },
    )

    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined

    const handleVisibility = () => setIsDocVisible(!document.hidden)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const isPaused = isActive && (!isInView || !isDocVisible)

  return (
    <div
      ref={demoRef}
      className={styles.demo}
      data-active={isActive ? 'true' : 'false'}
      data-paused={isPaused ? 'true' : 'false'}
      data-native-dark="true"
      role="img"
      aria-label="YesSir 建筑画廊三幕动态演示：跨窗口搜索聚焦、弧线拖拽置顶槽与 AI 聚合标签分组"
    >
      <div className={styles.grain} aria-hidden="true" />

      {/* 建筑画册参考标尺与三幕角标 */}
      <div className={styles.frame} aria-hidden="true">
        <span className={`${styles.tick} ${styles.tickTl}`} />
        <span className={`${styles.tick} ${styles.tickTr}`} />
        <span className={`${styles.tick} ${styles.tickBl}`} />
        <span className={`${styles.tick} ${styles.tickBr}`} />
        <span className={styles.captionBl}>
          <span className={`${styles.actCap} ${styles.actCap1}`}>01 / Tab Search</span>
          <span className={`${styles.actCap} ${styles.actCap2}`}>02 / Pin Dock</span>
          <span className={`${styles.actCap} ${styles.actCap3}`}>03 / AI Group</span>
        </span>
        <span className={styles.captionBr}>Chrome Extension</span>
      </div>

      <div className={styles.stage} aria-hidden="true">
        {/* A. 定格与第 1 幕后景双薄卡 */}
        <div className={`${styles.ghost} ${styles.ghostLeft}`}>
          <div className={styles.ghostHead}>
            <BrandFavicon brand="notion" className={styles.favGhost} />
            <span className={styles.ghostLine} style={{ width: '44%' }} />
          </div>
          <span className={styles.ghostLine} style={{ width: '68%', opacity: 0.65 }} />
        </div>

        <div className={`${styles.ghost} ${styles.ghostRight}`}>
          <div className={`${styles.ghostHead} ${styles.ghostHeadEnd}`}>
            <span className={styles.ghostLine} style={{ width: '34px' }} />
            <BrandFavicon brand="google" className={styles.favGhost} />
          </div>
        </div>

        {/* B. 前景玻璃主搜索卡 */}
        <div className={styles.panel}>
          <div className={styles.sheen} />
          <div className={styles.edgeGlow} />

          <div className={styles.stamp}>
            <span className={styles.brand}>
              <img className={styles.logoImg} src={yessirLogo} alt="" />
              <span className={styles.brandName}>YesSir</span>
            </span>

            <span className={styles.aiBtn}>
              <span className={styles.aiBtnBase}>
                <AiSparkIcon />
                <span>AI 聚合</span>
              </span>
              <span className={styles.aiBtnActive}>
                <AiSparkIcon className={styles.aiIconActive} />
                <span>AI 聚合</span>
              </span>
              <span className={styles.aiRipple} />
            </span>
          </div>

          <div className={styles.searchBar}>
            <span className={styles.searchIconStack}>
              <svg className={styles.searchIconBase} viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.45" />
                <path d="M10.7 10.7 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <svg className={styles.searchIconActive} viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.45" />
                <path d="M10.7 10.7 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>

            <div className={styles.querySlot}>
              <span className={styles.placeholder}>搜索已打开的标签页…</span>
              <span className={styles.typedWrap}>
                <span className={styles.typedChar1}>首</span>
                <span className={styles.typedChar2}>页</span>
                <span className={styles.caret} />
              </span>
            </div>
            <span className={styles.focusRail} />
          </div>

          <div className={styles.rows}>
            <div className={`${styles.row} ${styles.rowPrimary}`}>
              <span className={styles.rowHighlight} />
              <span className={styles.rowDot} />
              <div className={styles.rowInner}>
                <BrandFavicon brand="figma" />
                <span className={styles.rowTitle}>
                  <span className={styles.kwWrap}>
                    <span className={styles.kwBg} />
                    <span className={styles.kwBase}>首页</span>
                    <span className={styles.kwBlue}>首页</span>
                  </span>
                  改版 · 交互稿
                </span>
                <span className={styles.rowDomainWrap}>
                  <span className={styles.rowDomainBase}>figma.com</span>
                  <span className={styles.rowDomainActive}>figma.com</span>
                </span>
              </div>
            </div>

            <div className={`${styles.row} ${styles.rowDim}`}>
              <div className={styles.rowInner}>
                <BrandFavicon brand="github" />
                <span className={styles.rowTitle}>首页加载优化 · PR #42</span>
                <span className={styles.rowDomain}>github.com</span>
              </div>
            </div>

            <div className={`${styles.row} ${styles.rowDim}`}>
              <div className={styles.rowInner}>
                <BrandFavicon brand="feishu" />
                <span className={styles.rowTitle}>首页上线清单</span>
                <span className={styles.rowDomain}>feishu.cn</span>
              </div>
            </div>
          </div>
        </div>

        {/* C. 第 2 幕右侧 3 格建筑感玻璃置顶槽 */}
        <div className={styles.pinDock}>
          <div className={`${styles.dockSlot} ${styles.slot1}`}>
            <div className={styles.slotEmpty}>
              <span className={styles.slotNum}>01</span>
              <span className={styles.slotEmptyBody}>
                <PinIcon />
                <span className={styles.slotLabelLong}>拖至此置顶</span>
                <span className={styles.slotLabelShort}>置顶</span>
              </span>
            </div>

            <div className={styles.slotFilled}>
              <span className={styles.slotNum}>01</span>
              <span className={styles.slotAnchorDot} />
              <div className={styles.slotFilledBody}>
                <BrandFavicon brand="figma" className={styles.favDock} />
                <span className={styles.slotTitle}>首页改版 · 交互稿</span>
              </div>
            </div>

            <div className={styles.slotHalo} />
          </div>

          <div className={`${styles.dockSlot} ${styles.slot2}`}>
            <div className={styles.slotEmptyIdle}>
              <span className={styles.slotNum}>02</span>
              <span className={styles.slotEmptyBody}>
                <PinIcon />
                <span className={styles.slotLabelLong}>空槽位</span>
                <span className={styles.slotLabelShort}>空位</span>
              </span>
            </div>
          </div>

          <div className={`${styles.dockSlot} ${styles.slot3}`}>
            <div className={styles.slotEmptyIdle}>
              <span className={styles.slotNum}>03</span>
              <span className={styles.slotEmptyBody}>
                <PinIcon />
                <span className={styles.slotLabelLong}>空槽位</span>
                <span className={styles.slotLabelShort}>空位</span>
              </span>
            </div>
          </div>
        </div>

        {/* D. 第 2 幕拖拽浮起玻璃卡片 */}
        <div className={styles.dragCard}>
          <BrandFavicon brand="figma" className={styles.favDrag} />
          <span className={styles.dragTitle}>首页改版 · 交互稿</span>
        </div>

        {/* E. 第 3 幕散落背景网页薄卡（沿弧线向中心收拢） */}
        <div className={styles.scatterLayer}>
          {SCATTER_CARDS.map((card) => (
            <div
              key={card.key}
              className={`${styles.scatterCard} ${styles[card.className]}`}
            >
              <BrandFavicon brand={card.brand} className={styles.favScatter} />
              <span className={styles.scatterLine} style={{ width: card.lineW }} />
            </div>
          ))}
        </div>

        {/* F. 第 3 幕居中的 AI 聚合完成展板 */}
        <div className={styles.aiResult}>
          <div className={styles.resultHead}>
            <div className={styles.resultHeadLeft}>
              <img className={styles.resultLogo} src={yessirLogo} alt="" />
              <span className={styles.resultCheck}>✓</span>
              <span className={styles.resultTitle}>已整理为 3 个标签组</span>
            </div>
            <span className={styles.resultMeta}>10 TABS</span>
          </div>

          <div className={styles.groupGrid}>
            {AI_GROUPS.map((group) => (
              <div
                key={group.key}
                className={`${styles.groupCard} ${styles[group.cardClass]}`}
              >
                <div className={styles.groupTop}>
                  <span className={`${styles.groupDot} ${styles[group.dotClass]}`} />
                  <span className={styles.groupCount}>{group.count}</span>
                </div>
                <div className={styles.groupName}>{group.title}</div>
                <div className={styles.groupIcons}>
                  {group.brands.map((brand, idx) => (
                    <BrandFavicon
                      key={`${group.key}-${brand}-${idx}`}
                      brand={brand}
                      className={styles.favGroup}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default MockupYesSir
