import { useEffect, useMemo, useState } from 'react'

const THEME_KEY = 'theme'
const THEME_SYNC_EVENT = 'pmtools:theme-change'

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function getInitialTheme() {
  const saved = localStorage.getItem(THEME_KEY)
  return saved || getSystemTheme()
}

function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme)
  const isDark = useMemo(() => theme === 'dark', [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    const handleSync = (event) => {
      if (event.detail === 'dark' || event.detail === 'light') {
        setTheme(event.detail)
      }
    }

    window.addEventListener(THEME_SYNC_EVENT, handleSync)
    return () => window.removeEventListener(THEME_SYNC_EVENT, handleSync)
  }, [])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleSystemThemeChange = (event) => {
      if (!localStorage.getItem(THEME_KEY)) {
        const nextTheme = event.matches ? 'dark' : 'light'
        setTheme(nextTheme)
        window.dispatchEvent(new CustomEvent(THEME_SYNC_EVENT, { detail: nextTheme }))
      }
    }

    mediaQuery.addEventListener('change', handleSystemThemeChange)
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange)
  }, [])

  const toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme') || theme
    const nextTheme = current === 'dark' ? 'light' : 'dark'
    localStorage.setItem(THEME_KEY, nextTheme)
    setTheme(nextTheme)
    window.dispatchEvent(new CustomEvent(THEME_SYNC_EVENT, { detail: nextTheme }))
  }

  return { theme, isDark, toggleTheme }
}

export default useTheme
