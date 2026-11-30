import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScenarioView from './ScenarioView'

describe('ScenarioView', () => {
  it('renders all swappable component slots', () => {
    render(<ScenarioView />)
    expect(screen.getByText('Symbolic layer')).toBeInTheDocument()
    expect(screen.getByText('Sequence model')).toBeInTheDocument()
    expect(screen.getByText('Context model')).toBeInTheDocument()
    expect(screen.getByText('Context mixer')).toBeInTheDocument()
    expect(screen.getByText('Entropy coder')).toBeInTheDocument()
  })

  it('switches presets and updates the verdict', async () => {
    const user = userEvent.setup()
    render(<ScenarioView />)

    // Default preset is the proposed neuro-symbolic pipeline.
    expect(screen.getByText(/Beats the record by ≥1%/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Statistical baseline' }))
    expect(screen.getByText('Does not beat the record')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Neuro-symbolic (proposed)' }))
    expect(screen.getByText(/Beats the record by ≥1%/)).toBeInTheDocument()
  })

  it('swaps a single component and recomputes the result', async () => {
    const user = userEvent.setup()
    render(<ScenarioView />)

    await user.click(screen.getByRole('button', { name: 'Statistical baseline' }))
    expect(screen.getByText('Does not beat the record')).toBeInTheDocument()

    // Swap only the symbolic layer onto the statistical baseline.
    await user.click(screen.getByRole('button', { name: 'SPO graph + DSL' }))
    expect(screen.getByText(/Beats the record/)).toBeInTheDocument()
  })
})
