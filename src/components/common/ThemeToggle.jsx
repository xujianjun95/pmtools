import { useEffect, useId, useRef, useState } from 'react'
import useTheme from '../../hooks/useTheme'
import styles from './ThemeToggle.module.css'

const SUN_RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315]
const TRANSITION_DURATION_MS = 680
const THUMB_TRAVEL_PX = 32
const DRAG_THRESHOLD_PX = 4

const clamp01 = (v) => Math.max(0, Math.min(1, v))

const DRAG_CSS_VARS = [
  '--drag-x',
  '--drag-sx',
  '--drag-sy',
  '--drag-rays-opacity',
  '--drag-rays-scale',
  '--drag-rays-rot',
  '--drag-core-opacity',
  '--drag-core-scale',
  '--drag-eclipse-opacity',
  '--drag-eclipse-scale',
  '--drag-moon-opacity',
  '--drag-cutout-x',
  '--drag-cutout-y',
  '--drag-track-sun',
  '--drag-track-moon',
]

function applyDragProgress(el, p) {
  const mid = 1 - Math.abs(p * 2 - 1)
  const rays = clamp01((0.38 - p) / 0.38)
  const core = clamp01((0.68 - p) / 0.16)
  const eclipse = clamp01((mid - 0.32) / 0.56)
  const moon = clamp01((p - 0.54) / 0.16)
  const moonPhase = clamp01((p - 0.52) / 0.48)
  const trackSun = clamp01((p - 0.72) / 0.28)
  const trackMoon = clamp01((0.28 - p) / 0.28)

  el.style.setProperty('--drag-x', `${(p * THUMB_TRAVEL_PX).toFixed(2)}px`)
  el.style.setProperty('--drag-sx', (1 + mid * 0.06).toFixed(4))
  el.style.setProperty('--drag-sy', (1 - mid * 0.03).toFixed(4))
  el.style.setProperty('--drag-rays-opacity', rays.toFixed(3))
  el.style.setProperty('--drag-rays-scale', (0.45 + rays * 0.55).toFixed(3))
  el.style.setProperty('--drag-rays-rot', `${((1 - rays) * 26).toFixed(1)}deg`)
  el.style.setProperty('--drag-core-opacity', core.toFixed(3))
  el.style.setProperty('--drag-core-scale', (0.86 + mid * 0.22).toFixed(3))
  el.style.setProperty('--drag-eclipse-opacity', eclipse.toFixed(3))
  el.style.setProperty('--drag-eclipse-scale', (0.88 + eclipse * 0.14).toFixed(3))
  el.style.setProperty('--drag-moon-opacity', moon.toFixed(3))
  el.style.setProperty('--drag-cutout-x', `${(0.2 + moonPhase * 3.4).toFixed(2)}px`)
  el.style.setProperty('--drag-cutout-y', `${(-0.2 - moonPhase * 2.3).toFixed(2)}px`)
  el.style.setProperty('--drag-track-sun', trackSun.toFixed(3))
  el.style.setProperty('--drag-track-moon', trackMoon.toFixed(3))
}

function clearDragProgress(el) {
  for (const name of DRAG_CSS_VARS) {
    el.style.removeProperty(name)
  }
}

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  const maskId = useId()
  const buttonRef = useRef(null)
  const [transitionDir, setTransitionDir] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragDarkPreview, setDragDarkPreview] = useState(null)

  const prevDarkRef = useRef(isDark)
  const timerRef = useRef(null)
  const suppressFullAnimRef = useRef(false)
  const ignoreNextClickRef = useRef(false)
  const dragRef = useRef({
    pointerId: null,
    startX: 0,
    startProgress: 0,
    progress: 0,
    moved: false,
  })

  useEffect(() => {
    if (prevDarkRef.current === isDark) return
    const dir = isDark ? 'to-dark' : 'to-light'
    prevDarkRef.current = isDark

    if (suppressFullAnimRef.current) {
      suppressFullAnimRef.current = false
      setTransitionDir(null)
      return
    }

    setTransitionDir(dir)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      setTransitionDir(null)
      timerRef.current = null
    }, TRANSITION_DURATION_MS)
  }, [isDark])

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
  }, [])

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const el = buttonRef.current
    if (!el) return

    const startProgress = isDark ? 1 : 0
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startProgress,
      progress: startProgress,
      moved: false,
    }
  }

  const handlePointerMove = (event) => {
    const drag = dragRef.current
    if (drag.pointerId !== event.pointerId) return
    const el = buttonRef.current
    if (!el) return

    const dx = event.clientX - drag.startX
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return

    if (!drag.moved) {
      drag.moved = true
      if (!el.hasPointerCapture(event.pointerId)) {
        el.setPointerCapture(event.pointerId)
      }
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setTransitionDir(null)
      setIsDragging(true)
    }

    const nextProgress = clamp01(drag.startProgress + dx / THUMB_TRAVEL_PX)
    drag.progress = nextProgress
    applyDragProgress(el, nextProgress)

    const previewDark = nextProgress >= 0.5
    setDragDarkPreview((prev) => (prev === previewDark ? prev : previewDark))
  }

  const finishDrag = (event, cancelled = false) => {
    const drag = dragRef.current
    if (drag.pointerId !== event.pointerId) return
    const el = buttonRef.current

    if (el && el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId)
    }

    const wasMoved = drag.moved
    const finalProgress = drag.progress
    drag.pointerId = null
    drag.moved = false

    if (!wasMoved) return

    ignoreNextClickRef.current = true
    window.setTimeout(() => {
      ignoreNextClickRef.current = false
    }, 0)

    if (el) clearDragProgress(el)
    setIsDragging(false)
    setDragDarkPreview(null)

    if (!cancelled) {
      const targetDark = finalProgress >= 0.5
      if (targetDark !== isDark) {
        suppressFullAnimRef.current = true
        toggleTheme()
      }
    }
  }

  const handleClick = () => {
    if (ignoreNextClickRef.current) return
    toggleTheme()
  }

  const visualDark = isDragging && dragDarkPreview !== null ? dragDarkPreview : isDark

  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.toggle}
      data-dark={visualDark ? 'true' : 'false'}
      data-dragging={isDragging ? 'true' : undefined}
      data-transition={transitionDir || undefined}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => finishDrag(event, false)}
      onPointerCancel={(event) => finishDrag(event, true)}
      aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
      aria-pressed={isDark}
      title={isDark ? '点击或向左拖拽切换到浅色模式' : '点击或向右拖拽切换到深色模式'}
    >
      <span className={styles.track} aria-hidden="true">
        {/* 轨道左侧：暗色态下显示的淡雅线框太阳 */}
        <span className={`${styles.trackIcon} ${styles.trackSun}`}>
          <svg viewBox="0 0 24 24" className={styles.trackSvg}>
            <circle cx="12" cy="12" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.65" />
            {SUN_RAY_ANGLES.map((angle) => (
              <line
                key={angle}
                x1="12"
                y1="4.4"
                x2="12"
                y2="6.1"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
                transform={`rotate(${angle} 12 12)`}
              />
            ))}
          </svg>
        </span>

        {/* 轨道右侧：浅色态下显示的淡雅线框月亮 */}
        <span className={`${styles.trackIcon} ${styles.trackMoon}`}>
          <svg viewBox="0 0 24 24" className={styles.trackSvg}>
            <path
              d="M16.9 14.35A5.85 5.85 0 0 1 9.65 7.1a5.85 5.85 0 1 0 7.25 7.25Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        {/* 液态玻璃滑块 + 中央日食变形图标 */}
        <span className={styles.thumb}>
          <span className={styles.thumbSpecular} />
          <svg viewBox="0 0 24 24" className={styles.morphSvg}>
            <defs>
              <mask id={maskId}>
                <rect x="0" y="0" width="24" height="24" fill="#fff" />
                <circle className={styles.moonCutout} cx="12" cy="12" r="5.3" fill="#000" />
              </mask>
            </defs>

            {/* 太阳 8 条射线 */}
            <g className={styles.sunRays}>
              {SUN_RAY_ANGLES.map((angle) => (
                <line
                  key={angle}
                  x1="12"
                  y1="3.8"
                  x2="12"
                  y2="5.7"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  transform={`rotate(${angle} 12 12)`}
                />
              ))}
            </g>

            {/* 日食中心暗核（浅色态为实心太阳核，过中点化作日环食阴影） */}
            <circle className={styles.sunCore} cx="12" cy="12" r="4.35" />

            {/* 日环食暖金日冕光环（滑过中央时短暂点亮） */}
            <circle
              className={styles.eclipseRing}
              cx="12"
              cy="12"
              r="5.2"
              fill="none"
              strokeWidth="1.45"
            />

            {/* 实心新月（通过遮罩圆偏移雕琢月牙） */}
            <circle
              className={styles.moonBody}
              cx="12"
              cy="12"
              r="5.65"
              mask={`url(#${maskId})`}
            />
          </svg>
        </span>
      </span>
    </button>
  )
}

export default ThemeToggle
