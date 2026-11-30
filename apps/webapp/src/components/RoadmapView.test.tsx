import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RoadmapView from './RoadmapView'

describe('RoadmapView', () => {
  it('renders topics and their tasks, and shows task details on selection', async () => {
    const user = userEvent.setup()
    render(<RoadmapView />)

    expect(screen.getByText('Foundations & Deterministic Core')).toBeInTheDocument()
    expect(screen.getByText('24/24 tasks done')).toBeInTheDocument()
    expect(screen.getByText('Select a task to inspect its dependencies and outputs.')).toBeInTheDocument()

    // Phase 0 is expanded by default.
    const task = screen.getByTestId('task-00-01')
    expect(task).toBeInTheDocument()

    await user.click(task)
    expect(screen.getByText(/Monorepo \+ reproducible/)).toBeInTheDocument()
    expect(screen.getByText('Repository, toolchain & deterministic build')).toBeInTheDocument()
  })
})
