import { useEffect, useRef } from 'react'
import yessirLogo from '../../assets/mockups/yessir-logo.png'
import styles from './MockupYesSir.module.css'

const OPEN_TABS = [
  { brand: 'google', label: 'Google', active: true },
  { brand: 'figma', label: 'Figma' },
  { brand: 'github', label: 'GitHub' },
  { brand: 'feishu', label: '飞书' },
  { brand: 'notion', label: 'Notion' },
  { brand: 'figma', label: '组件' },
  { brand: 'github', label: 'PR42' },
  { brand: 'feishu', label: '清单' },
  { brand: 'google', label: 'Docs' },
  { brand: 'notion', label: '复盘' },
]

const TAB_GROUPS = [
  { label: '产品设计', count: 3, className: 'gDesign' },
  { label: '开发进度', count: 4, className: 'gDev' },
  { label: '用户研究', count: 3, className: 'gUx' },
]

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

  return <span className={`${styles.favSlot} ${className}`}>{svg}</span>
}

function PinIcon() {
  return (
    <svg
      className={styles.dockPinIco}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.5 2.5 13.5 6.5 11.2 8.8l-.6 3L4.2 5.4l3-.6Z" />
      <path d="m7.4 8.6-4.2 4.2" />
    </svg>
  )
}

function MockupYesSir({ isActive = false }) {
  const demoRef = useRef(null)

  useEffect(() => {
    const el = demoRef.current
    if (!el) return undefined

    const syncScale = () => {
      const rect = el.getBoundingClientRect()
      const width = rect.width
      const height = rect.height
      if (width <= 0) return

      const isCompact = width <= 420
      const baseW = isCompact ? 520 : 760
      const minH = isCompact ? 305 : 427.5
      const baseH = height > 0 ? Math.max(minH, baseW * (height / width)) : minH

      el.dataset.compact = isCompact ? 'true' : 'false'
      el.style.setProperty('--stage-w', `${baseW}px`)
      el.style.setProperty('--stage-h', `${baseH.toFixed(1)}px`)
      el.style.setProperty('--stage-scale', (width / baseW).toFixed(5))
    }

    syncScale()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncScale)
      return () => window.removeEventListener('resize', syncScale)
    }

    const observer = new ResizeObserver(syncScale)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={demoRef}
      className={styles.demo}
      data-active={isActive ? 'true' : 'false'}
      data-native-dark="true"
      data-compact="false"
      role="img"
      aria-label="YesSir V1.5.8 液态玻璃面板演示：跨窗口秒搜、拖拽置顶槽与 AI 聚合标签分组"
    >
      <div className={styles.virtualStage} aria-hidden="true">
        <div className={styles.camera}>
          {/* 精简浏览器标签栏 */}
          <div className={styles.browserBar}>
            <div className={styles.trafficLights}>
              <span />
              <span />
              <span />
            </div>

            <div className={styles.tabsStage}>
              <div className={styles.openTabs}>
                {OPEN_TABS.map((tab, idx) => (
                  <div
                    key={`${tab.label}-${idx}`}
                    className={`${styles.bTab}${tab.active ? ` ${styles.bTabActive}` : ''}`}
                  >
                    <BrandFavicon brand={tab.brand} className={styles.favTab} />
                    <span className={styles.bTabLbl}>{tab.label}</span>
                  </div>
                ))}
              </div>

              <div className={styles.groupedTabs}>
                {TAB_GROUPS.map((group) => (
                  <div
                    key={group.label}
                    className={`${styles.tabGroupChip} ${styles[group.className]}`}
                  >
                    <span>{group.label}</span>
                    <span className={styles.groupCount}>{group.count}</span>
                    <span className={styles.groupDot} />
                    <span className={styles.groupDot} />
                    <span className={styles.groupDot} />
                  </div>
                ))}
              </div>
            </div>

            <span className={styles.newTabBtn}>+</span>
          </div>

          {/* 液态玻璃渐变舞台 */}
          <div className={styles.glassStage}>
            {/* YesSir V1.5.8 主面板 */}
            <div className={styles.panel}>
              <div className={styles.edgeGlowRight} />
              <div className={styles.panelInner}>
                <header className={styles.topbar}>
                  <img className={styles.brandLogo} src={yessirLogo} alt="" />

                  <div className={styles.topActions}>
                    <span className={styles.aiButton}>
                      <svg className={styles.aiIcon} viewBox="0 0 16 16" aria-hidden="true">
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
                      <span>AI 聚合</span>
                      <span className={styles.clickPulse} />
                    </span>

                    <span className={styles.toolPill}>
                      <span className={styles.toolIconBtn}>
                        <svg className={styles.toolIcon} viewBox="0 0 16 16" aria-hidden="true">
                          <path
                            d="M5 12.6h3.6a4.1 4.1 0 1 0 0-8.2H5.6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.65"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.72"
                          />
                          <path d="M5.6 2.3 2.5 4.4l3.1 2.1Z" fill="currentColor" />
                        </svg>
                      </span>
                      <span className={styles.pillDivider} />
                      <span className={styles.toolIconBtn}>
                        <svg className={styles.toolIcon} viewBox="0 0 16 16" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M7.15 2h1.7l.33 1.46a4.4 4.4 0 0 1 1.07.44l1.28-.79 1.2 1.2-.79 1.28c.19.34.34.7.44 1.07L14 7.15v1.7l-1.46.33a4.4 4.4 0 0 1-.44 1.07l.79 1.28-1.2 1.2-1.28-.79c-.34.19-.7.34-1.07.44L8.85 14h-1.7l-.33-1.46a4.4 4.4 0 0 1-1.07-.44l-1.28.79-1.2-1.2.79-1.28a4.4 4.4 0 0 1-.44-1.07L2 8.85v-1.7l1.46-.33c.1-.37.25-.73.44-1.07l-.79-1.28 1.2-1.2 1.28.79c.34-.19.7-.34 1.07-.44L7.15 2ZM8 5.75a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Z"
                            fill="currentColor"
                            opacity="0.78"
                          />
                        </svg>
                      </span>
                    </span>
                  </div>
                </header>

                {/* 无边框底部主色线搜索栏 */}
                <div className={styles.searchRow}>
                  <svg className={styles.searchIcon} viewBox="0 0 16 16" aria-hidden="true">
                    <circle cx="7" cy="7" r="4.8" fill="currentColor" opacity="0.24" />
                    <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
                    <path d="M10.8 10.8 14 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                  <div className={styles.searchInputStage}>
                    <span className={styles.searchPlaceholder}>搜索标题、URL 或域名...</span>
                    <span className={styles.typedWrap}>
                      <span className={styles.typedText}>首页</span>
                      <span className={styles.caret} />
                    </span>
                  </div>
                  <span className={styles.searchHint}>
                    按 <span className={styles.kbd}>Tab</span> 切换{' '}
                    <span className={styles.modeBadge}>网页搜索</span> 模式
                  </span>
                </div>

                {/* 列表区（3 组 5 行，真实品牌 SVG Favicon） */}
                <div className={styles.listViewport}>
                  <section className={styles.tabGroup}>
                    <div className={styles.groupTitle}>Figma</div>
                    <div className={`${styles.tabRow} ${styles.isSelected} ${styles.rowDragSource}`}>
                      <span className={styles.activeDot} />
                      <BrandFavicon brand="figma" className={styles.favChip} />
                      <span className={styles.tabName}>
                        <mark className={styles.hl}>首页</mark>改版 · 交互稿
                      </span>
                      <span className={styles.tagBadge}>内容详情</span>
                    </div>
                    <div className={`${styles.tabRow} ${styles.rowUnmatched}`}>
                      <BrandFavicon brand="figma" className={styles.favChip} />
                      <span className={styles.tabName}>Design System · 组件库</span>
                      <span className={styles.tagBadge}>在线编辑</span>
                    </div>
                  </section>

                  <section className={styles.tabGroup}>
                    <div className={styles.groupTitle}>GitHub</div>
                    <div className={styles.tabRow}>
                      <BrandFavicon brand="github" className={styles.favChip} />
                      <span className={styles.tabName}>
                        <mark className={styles.hl}>首页</mark>加载优化 · PR #42
                      </span>
                      <span className={styles.tagBadge}>内容详情</span>
                    </div>
                    <div className={`${styles.tabRow} ${styles.rowUnmatched}`}>
                      <BrandFavicon brand="github" className={styles.favChip} />
                      <span className={styles.tabName}>Tab Sync · Issue #36</span>
                      <span className={styles.tagBadge}>搜索结果</span>
                    </div>
                  </section>

                  <section className={styles.tabGroup}>
                    <div className={styles.groupTitle}>飞书</div>
                    <div className={styles.tabRow}>
                      <BrandFavicon brand="feishu" className={styles.favChip} />
                      <span className={styles.tabName}>
                        <mark className={styles.hl}>首页</mark>上线清单 · Q4
                      </span>
                      <span className={styles.tagBadge}>在线编辑</span>
                    </div>
                  </section>
                </div>

                {/* 底栏 */}
                <footer className={styles.footer}>
                  <div className={styles.prevWrap}>
                    <span>上一个标签页：</span>
                    <BrandFavicon brand="notion" className={styles.favFooter} />
                    <strong>Notion · 发布复盘</strong>
                  </div>
                  <div className={styles.quickWrap}>
                    <span className={styles.kbd}>Command</span>
                    <span>+</span>
                    <span className={styles.kbd}>E</span>
                    <span className={styles.quickTxt}>快速切回</span>
                  </div>
                </footer>
              </div>
            </div>

            {/* 幕2：右侧 3 格液态玻璃置顶槽 */}
            <div className={styles.pinnedDock}>
              <div className={styles.dockSlot}>
                <div className={`${styles.dockSlotEmpty} ${styles.slot1Empty}`}>
                  <span className={styles.dockNum}>1</span>
                  <PinIcon />
                  <span className={styles.dockEmptyLabel}>拖至此置顶</span>
                </div>
                <div className={styles.slot1Filled}>
                  <span className={styles.dockNum}>1</span>
                  <div className={styles.dockWinBar}>
                    <div className={styles.dockDots}>
                      <i />
                      <i />
                      <i />
                    </div>
                    <span className={styles.dockWinSite}>Figma</span>
                  </div>
                  <div className={styles.dockWinBody}>
                    <div className={styles.dockFavBox}>
                      <BrandFavicon brand="figma" className={styles.favDock} />
                    </div>
                    <div className={styles.dockWinTitle}>首页改版 · 交互稿</div>
                    <div className={styles.dockWinTag}>内容详情</div>
                  </div>
                </div>
                <div className={styles.slot1Outline} />
              </div>

              <div className={styles.dockSlot}>
                <div className={styles.dockSlotEmpty}>
                  <span className={styles.dockNum}>2</span>
                  <PinIcon />
                  <span className={styles.dockEmptyLabel}>空槽位</span>
                </div>
              </div>

              <div className={styles.dockSlot}>
                <div className={styles.dockSlotEmpty}>
                  <span className={styles.dockNum}>3</span>
                  <PinIcon />
                  <span className={styles.dockEmptyLabel}>空槽位</span>
                </div>
              </div>
            </div>

            {/* 幕2：拖拽浮起卡片幻影 */}
            <div className={styles.dragGhost}>
              <BrandFavicon brand="figma" className={styles.favChip} />
              <span>首页改版 · 交互稿</span>
            </div>

            {/* 幕3：整理中液态玻璃胶囊 */}
            <div className={styles.processingToast}>
              <span className={styles.emojiSlot}>
                <span className={`${styles.tEmoji} ${styles.tEmoji1}`}>🫡</span>
                <span className={`${styles.tEmoji} ${styles.tEmoji2}`}>🔍</span>
                <span className={`${styles.tEmoji} ${styles.tEmoji3}`}>✨</span>
              </span>
              <strong>YesSir，正在整理 10 个标签页，请稍作等待…</strong>
            </div>

            {/* 幕3：完成汇总卡 */}
            <div className={styles.completeCard}>
              <div className={styles.completeTitle}>
                <span className={styles.completeCheck}>✓</span>
                <span>已创建 3 个标签组</span>
              </div>
              <div className={styles.completePills}>
                <span className={styles.cPill} style={{ '--c-color': '#2563EB' }}>
                  <i />产品设计 <b>3</b>
                </span>
                <span className={styles.cPill} style={{ '--c-color': '#7C3AED' }}>
                  <i />开发进度 <b>4</b>
                </span>
                <span className={styles.cPill} style={{ '--c-color': '#059669' }}>
                  <i />用户研究 <b>3</b>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MockupYesSir
