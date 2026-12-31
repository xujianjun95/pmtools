import { useEffect, useRef, useState } from 'react'
import preview from '../../assets/mockups/yessir-preview.mp4'
import poster from '../../assets/mockups/yessir-preview.webp'
import styles from './MockupYesSir.module.css'

function playPreview(video) {
  // Browsers may block even muted autoplay. Leave the play button available.
  video.play().catch(() => {})
}

function MockupYesSir() {
  const videoRef = useRef(null)
  const manualPlayback = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false

    function syncPlayback() {
      const enabled = manualPlayback.current ?? !reducedMotion.matches
      if (enabled && inView && !document.hidden) {
        playPreview(video)
      } else {
        video.pause()
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.35
      syncPlayback()
    }, { threshold: 0.35 })

    observer.observe(video)
    reducedMotion.addEventListener('change', syncPlayback)
    document.addEventListener('visibilitychange', syncPlayback)
    return () => {
      observer.disconnect()
      reducedMotion.removeEventListener('change', syncPlayback)
      document.removeEventListener('visibilitychange', syncPlayback)
      video.pause()
    }
  }, [])

  function togglePlayback() {
    const video = videoRef.current
    manualPlayback.current = video.paused
    if (video.paused) playPreview(video)
    else video.pause()
  }

  return (
    <div className={styles.demo}>
      <video
        ref={videoRef}
        className={styles.video}
        src={preview}
        poster={poster}
        preload="none"
        muted
        playsInline
        loop
        aria-label="YesSir 演示：跨窗口搜索、拖拽置顶和 AI 按项目聚合标签页"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className={styles.toggle}
        aria-label={playing ? '暂停 YesSir 演示' : '播放 YesSir 演示'}
        onClick={togglePlayback}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={playing ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z'} />
        </svg>
      </button>
    </div>
  )
}

export default MockupYesSir
