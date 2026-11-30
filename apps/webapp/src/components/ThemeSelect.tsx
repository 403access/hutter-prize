import { THEMES, THEME_ORDER, useTheme } from '../theme'
import type { ThemeName } from '../theme'

export default function ThemeSelect() {
  const { theme, setTheme } = useTheme()

  return (
    <label className="theme-select">
      <span className="theme-select-icon" aria-hidden="true">
        ◐
      </span>
      <span className="theme-select-label">Theme</span>
      <select
        value={theme}
        onChange={(event) => setTheme(event.target.value as ThemeName)}
        aria-label="Theme"
      >
        {THEME_ORDER.map((id) => (
          <option key={id} value={id}>
            {THEMES[id].label}
          </option>
        ))}
      </select>
    </label>
  )
}
