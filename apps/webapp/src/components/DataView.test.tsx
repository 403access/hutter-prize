import { render, screen } from '@testing-library/react'
import DataView from './DataView'

describe('DataView', () => {
  it('renders stats, chart and the leaderboard with actual record data', () => {
    render(<DataView />)

    expect(screen.getByText('enwik9 record progression (2019–2026)')).toBeInTheDocument()
    expect(screen.getByText('enwik9 leaderboard')).toBeInTheDocument()
    expect(screen.getByText('enwik8 history (100 MB era, 2006–2017)')).toBeInTheDocument()
    expect(screen.getByText('Rules & constraints')).toBeInTheDocument()

    // Current record + leaderboard entries (actual data)
    expect(screen.getAllByText('fx2-cmix-T').length).toBeGreaterThan(0)
    expect(screen.getAllByText('100,424,672').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Vladimir Ivanov').length).toBeGreaterThan(0)
  })
})
