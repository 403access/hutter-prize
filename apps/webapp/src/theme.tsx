import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type ThemeName = 'midnight' | 'paper'

export interface ChartColors {
  accent: string
  grid: string
  axis: string
  text: string
  danger: string
  cursor: string
}

interface ThemeDefinition {
  label: string
  hint: string
  chart: ChartColors
}

export const THEMES: Record<ThemeName, ThemeDefinition> = {
  midnight: {
    label: 'Midnight',
    hint: 'Dark, low-glare',
    chart: {
      accent: '#6ea8ff',
      grid: 'rgba(148, 163, 184, 0.18)',
      axis: '#93a1bd',
      text: '#e8eefb',
      danger: '#ff7b72',
      cursor: 'rgba(110, 168, 255, 0.12)',
    },
  },
  paper: {
    label: 'Daylight',
    hint: 'Bright, high-contrast',
    chart: {
      accent: '#2563eb',
      grid: '#e2e8f0',
      axis: '#5c6b82',
      text: '#0f172a',
      danger: '#dc2626',
      cursor: 'rgba(37, 99, 235, 0.10)',
    },
  },
}

export const THEME_ORDER: ThemeName[] = ['midnight', 'paper']

const STORAGE_KEY = 'hutter-prize-theme'

function systemTheme(): ThemeName {
  if (typeof window === 'undefined' || !window.matchMedia) return 'midnight'
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'paper' : 'midnight'
}

function storedTheme(): ThemeName | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'midnight' || value === 'paper' ? value : null
  } catch {
    return null
  }
}

interface ThemeContextValue {
  theme: ThemeName
  setTheme: (theme: ThemeName) => void
  chart: ChartColors
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'midnight',
  setTheme: () => {},
  chart: THEMES.midnight.chart,
})

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(() => storedTheme() ?? systemTheme())

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.colorScheme = theme === 'paper' ? 'light' : 'dark'
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Storage can be unavailable (private mode); the theme still applies for this visit.
    }
  }, [theme])

  const setTheme = useCallback((next: ThemeName) => setThemeState(next), [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, setTheme, chart: THEMES[theme].chart }),
    [theme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
