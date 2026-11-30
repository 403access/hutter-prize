import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RecentRecords from './RecentRecords'

describe('RecentRecords', () => {
  it('shows the three most recent record-breaking solutions in order', () => {
    render(<RecentRecords />)

    expect(screen.getByText('Recent record-breaking solutions')).toBeInTheDocument()

    // Ranked most-recent-first.
    expect(screen.getByTestId('recent-1')).toHaveTextContent('fx2-cmix-T')
    expect(screen.getByTestId('recent-2')).toHaveTextContent('cmix-obias')
    expect(screen.getByTestId('recent-3')).toHaveTextContent('cmix-lex')
  })

  it('selects a record and reveals its details', async () => {
    const user = userEvent.setup()
    render(<RecentRecords />)

    // Default selection is the current record.
    expect(screen.getByText('Vladimir Ivanov · 2026-07-24')).toBeInTheDocument()

    await user.click(screen.getByTestId('recent-3'))
    expect(screen.getByText('Ibrahim Marcouch & Kaido Orav · 2026-06-26')).toBeInTheDocument()
    expect(screen.getByText('5,050 €')).toBeInTheDocument()
  })
})
