import { useEffect, useState } from 'react'

export function useTheme(): 'light' | 'dark' {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    let alive = true
    window.openKeep.app.theme().then((value) => alive && setTheme(value))
    const off = window.openKeep.app.onThemeChanged(setTheme)
    return () => {
      alive = false
      off()
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
  }, [theme])

  return theme
}
