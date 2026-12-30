import { useEffect, useRef, useState } from 'react'
import useTheme from '../../hooks/useTheme'
import { createEclipseButtonRenderer } from './eclipseToggleEngine'
import styles from './ThemeToggle.module.css'

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme()
  const canvasRef = useRef(null)
  const buttonRef = useRef(null)
  const engineRef = useRef(null)
  const isDarkRef = useRef(isDark)
  const toggleThemeRef = useRef(toggleTheme)
  const localTriggerRef = useRef(false)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    isDarkRef.current = isDark
    toggleThemeRef.current = toggleTheme
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const button = buttonRef.current
    if (!canvas || !button) return undefined

    const engine = createEclipseButtonRenderer(canvas, button, {
      initialDark: isDarkRef.current,
      sound: true,
      onFallback: () => setFallback(true),
      onRequestTheme: (targetDark) => {
        if (targetDark !== isDarkRef.current) {
          localTriggerRef.current = true
          toggleThemeRef.current()
        }
      },
    })
    engineRef.current = engine

    return () => {
      engine?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (localTriggerRef.current) {
      localTriggerRef.current = false
      return
    }
    engineRef.current?.place(isDark)
  }, [isDark])

  const handleClick = () => {
    const engine = engineRef.current
    if (engine?.wasDragged()) {
      engine.clearDragged()
      return
    }
    const nextDark = !isDark
    localTriggerRef.current = true
    engine?.turn(nextDark, true)
    toggleTheme()
  }

  return (
    <span className={styles.wrap} data-dark={isDark ? 'true' : 'false'}>
      {!fallback && (
        <canvas
          ref={canvasRef}
          className={styles.stageCanvas}
          aria-hidden="true"
        />
      )}
      <button
        ref={buttonRef}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
        title={isDark ? '点击或向左拖拽切换到浅色模式' : '点击或向右拖拽切换到深色模式'}
        className={`${styles.toggle} ${fallback ? styles.fallback : ''}`}
        onPointerDown={(e) => engineRef.current?.pointerDown(e)}
        onPointerMove={(e) => engineRef.current?.pointerMove(e)}
        onPointerUp={(e) => engineRef.current?.pointerUp(e)}
        onPointerCancel={(e) => engineRef.current?.pointerUp(e)}
        onPointerLeave={() => engineRef.current?.pointerLeave()}
        onClick={handleClick}
      >
        {fallback && (
          <span className={styles.fallbackTrack} aria-hidden="true">
            <span className={styles.fallbackSun} />
            <span className={styles.fallbackMoon} />
          </span>
        )}
      </button>
    </span>
  )
}

export default ThemeToggle
