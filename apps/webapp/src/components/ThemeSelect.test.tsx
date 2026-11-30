import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ThemeSelect from './ThemeSelect'
import { ThemeProvider } from '../theme'

describe('ThemeSelect', () => {
  it('switches the document theme and persists the choice', async () => {
    const user = userEvent.setup()
    localStorage.clear()

    render(
      <ThemeProvider>
        <ThemeSelect />
      </ThemeProvider>,
    )

    const select = screen.getByRole('combobox', { name: 'Theme' })

    await user.selectOptions(select, 'paper')
    expect(document.documentElement.dataset.theme).toBe('paper')
    expect(localStorage.getItem('hutter-prize-theme')).toBe('paper')

    await user.selectOptions(select, 'midnight')
    expect(document.documentElement.dataset.theme).toBe('midnight')
    expect(localStorage.getItem('hutter-prize-theme')).toBe('midnight')
  })
})
