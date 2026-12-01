import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BuilderView from './BuilderView'

describe('BuilderView', () => {
  it('renders the palette, canvas and inspector with a reference pipeline', () => {
    render(<BuilderView />)

    expect(screen.getByTestId('builder-palette')).toBeInTheDocument()
    expect(screen.getByTestId('builder-canvas')).toBeInTheDocument()
    expect(screen.getByTestId('builder-inspector')).toBeInTheDocument()

    expect(screen.getByTestId('builder-node-raw')).toBeInTheDocument()
    expect(screen.getByTestId('builder-node-mix')).toBeInTheDocument()
    expect(screen.getByTestId('builder-node-count')).toHaveTextContent('7 nodes · 6 links')
  })

  it('groups components by category and filters them with search', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const palette = within(screen.getByTestId('builder-palette'))
    expect(palette.getByText('Structure & Preprocessing')).toBeInTheDocument()
    expect(palette.getByText('Prediction Models')).toBeInTheDocument()
    expect(palette.getByText('Entropy Coding')).toBeInTheDocument()
    expect(palette.getByText('QA & Gates')).toBeInTheDocument()

    await user.type(
      palette.getByRole('searchbox', { name: 'Search components' }),
      'rnn',
    )

    expect(palette.getByText('Byte-level RNN')).toBeInTheDocument()
    expect(palette.queryByText('enwik9 raw corpus')).not.toBeInTheDocument()
    expect(palette.getByTestId('builder-palette-count')).toHaveTextContent('1')
  })

  it('filters the palette by category', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const palette = within(screen.getByTestId('builder-palette'))
    await user.click(palette.getByRole('button', { name: /Coding/ }))

    expect(palette.getByText('rANS coder')).toBeInTheDocument()
    expect(palette.getByText('Range coder')).toBeInTheDocument()
    expect(palette.queryByText('Context mixer')).not.toBeInTheDocument()
    expect(palette.queryByText('enwik9 raw corpus')).not.toBeInTheDocument()
  })

  it('shows details for the selected canvas node', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    await user.click(screen.getByTestId('builder-node-mix'))

    const inspector = within(screen.getByTestId('builder-inspector'))
    expect(inspector.getByText('Context mixer')).toBeInTheDocument()
    expect(inspector.getByText('hp-mix::mixer')).toBeInTheDocument()
    expect(inspector.getByText('Combines every predictor into one calibrated probability per bit.')).toBeInTheDocument()
    expect(inspector.getByText('0.3 GB')).toBeInTheDocument()
  })

  it('adds a component from the palette and selects it', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const palette = within(screen.getByTestId('builder-palette'))
    await user.click(palette.getByRole('button', { name: 'Add LZ match model' }))

    const inspector = within(screen.getByTestId('builder-inspector'))
    expect(inspector.getByText('LZ match model')).toBeInTheDocument()
    expect(inspector.getByText('hp-model::match')).toBeInTheDocument()
    expect(screen.getByTestId('builder-node-count')).toHaveTextContent('8 nodes')
  })

  it('renders our custom template first, then winners descending', () => {
    render(<BuilderView />)

    const templates = within(screen.getByTestId('builder-templates'))
    const cards = templates.getAllByRole('button', { name: /^Load template/ })

    expect(cards).toHaveLength(8)
    expect(cards[0]).toHaveAccessibleName('Load template Our custom pipeline')
    expect(cards[0]).toHaveAttribute('aria-pressed', 'true')
    expect(cards[1]).toHaveAccessibleName('Load template fx2-cmix-T')
    expect(cards[2]).toHaveAccessibleName('Load template cmix-obias')
    expect(cards[7]).toHaveAccessibleName('Load template starlit')
  })

  it('populates the canvas from the selected template', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    await user.click(screen.getByTestId('builder-template-winner-fx2-cmix-t'))

    const canvas = within(screen.getByTestId('builder-canvas'))
    expect(canvas.getByText('Byte-level RNN')).toBeInTheDocument()
    expect(canvas.queryByText('Channel splitter')).not.toBeInTheDocument()
    expect(screen.queryByTestId('builder-node-raw')).not.toBeInTheDocument()
    expect(screen.getByTestId('builder-template-winner-fx2-cmix-t')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByTestId('builder-node-count')).toHaveTextContent(
      'Winner #1 · 10 nodes · 11 links',
    )

    await user.click(screen.getByTestId('builder-template-custom'))
    expect(screen.getByTestId('builder-node-raw')).toBeInTheDocument()
    expect(screen.getByTestId('builder-node-count')).toHaveTextContent(
      'Custom · 7 nodes · 6 links',
    )
  })

  it('opened research sidebar starts empty on the custom template', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const expand = screen.queryByRole('button', {
      name: 'Expand winner research sidebar',
    })
    if (expand) await user.click(expand)

    const research = within(screen.getByTestId('builder-research'))
    expect(research.getByText('Select a winning build')).toBeInTheDocument()
    expect(research.queryByText('Evidence & exact passages')).not.toBeInTheDocument()
  })

  it('loads the winner dossier together with the selected template', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const expand = screen.queryByRole('button', {
      name: 'Expand winner research sidebar',
    })
    if (expand) await user.click(expand)

    await user.click(screen.getByTestId('builder-template-winner-cmix-lex'))

    const research = within(screen.getByTestId('builder-research'))
    expect(research.getByRole('heading', { name: 'cmix-lex' })).toBeInTheDocument()
    expect(research.getByText('104.59 MB')).toBeInTheDocument()
    expect(research.getByText('0.877')).toBeInTheDocument()
    expect(research.getByText(/structured line-oriented PHDA9 metadata/)).toBeInTheDocument()
    expect(research.getByText('Evidence & exact passages')).toBeInTheDocument()
    expect(research.getByText('Links & artefacts')).toBeInTheDocument()
    expect(research.getByText('Read the source')).toBeInTheDocument()
    expect(research.getAllByRole('link').length).toBeGreaterThan(15)

    const source = research.getByRole('link', { name: /blahem\/cmix-lex/ })
    expect(source).toHaveAttribute('href', 'https://github.com/blahem/cmix-lex')
    expect(source).toHaveAttribute('target', '_blank')
    expect(source).toHaveAttribute('rel', 'noreferrer noopener')
  })

  it('collapses and expands the research sidebar', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    const expand = screen.queryByRole('button', {
      name: 'Expand winner research sidebar',
    })
    if (expand) await user.click(expand)

    await user.click(
      screen.getByRole('button', { name: 'Collapse winner research sidebar' }),
    )
    expect(
      screen.getByRole('button', { name: 'Expand winner research sidebar' }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Expand winner research sidebar' }),
    )
    expect(
      screen.getByRole('button', { name: 'Collapse winner research sidebar' }),
    ).toBeInTheDocument()
  })

  it('zooms the canvas from the toolbar', async () => {
    const user = userEvent.setup()
    render(<BuilderView />)

    expect(screen.getByTestId('builder-zoom')).toHaveTextContent('100%')

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByTestId('builder-zoom')).toHaveTextContent('120%')

    await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByTestId('builder-zoom')).toHaveTextContent('100%')
  })
})
