import { test, expect } from '@playwright/test'

test('renders the app and navigates across tabs', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'Hutter Prize — Pipeline Explorer' }),
  ).toBeVisible()
  await expect(page.getByText('Record', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Roadmap' }).click()
  await expect(page.getByText('Foundations & Deterministic Core')).toBeVisible()

  await page.getByRole('button', { name: 'Data & Records' }).click()
  await expect(page.getByText('enwik9 leaderboard')).toBeVisible()
  await expect(page.locator('.recharts-surface').first()).toBeVisible()

  await page.getByRole('button', { name: 'Pipeline' }).click()
  await expect(page.locator('[data-testid="stage-mix"]')).toBeVisible()
  await expect(page.locator('.recharts-surface').first()).toBeVisible()

  await page.getByRole('button', { name: 'Builder' }).click()
  await expect(page).toHaveURL(/\/builder$/)
  await expect(page.getByTestId('builder-canvas')).toBeVisible()
  await expect(page.getByTestId('builder-node-mix')).toBeVisible()
})

test('builder is served at /builder without the explorer shell', async ({ page }) => {
  await page.goto('/builder')
  await expect(page.getByTestId('builder-view')).toBeVisible()
  await expect(page.getByTestId('builder-templates')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(0)
  await expect(
    page.getByRole('heading', { name: 'Hutter Prize — Pipeline Explorer' }),
  ).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Data & Records' })).toHaveCount(0)
})

test('builder adds a component and inspects it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Builder' }).click()
  await page.getByRole('button', { name: 'Fit' }).click()

  await page.getByRole('button', { name: 'Add LZ match model' }).click()
  await expect(page.getByTestId('builder-inspector')).toContainText('LZ match model')
  await expect(page.getByTestId('builder-inspector')).toContainText('hp-model::match')
  await expect(page.getByTestId('builder-node-count')).toContainText('8 nodes')

  await page.getByTestId('builder-node-mix').click()
  await expect(page.getByTestId('builder-inspector')).toContainText('Context mixer')
})

test('builder loads a winner template', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Builder' }).click()

  await expect(page.getByTestId('builder-templates')).toBeVisible()
  await page.getByTestId('builder-template-winner-fx2-cmix-t').click()

  await expect(page.getByTestId('builder-node-count')).toContainText('Winner #1')
  await expect(page.getByTestId('builder-node-count')).toContainText('10 nodes')
  await expect(page.getByTestId('builder-template-winner-fx2-cmix-t')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('builder opens the winner research dossier', async ({ page }) => {
  await page.goto('/builder')

  const expandResearch = page.getByRole('button', {
    name: 'Expand winner research sidebar',
  })
  if (await expandResearch.isVisible()) await expandResearch.click()
  await page.getByTestId('builder-template-winner-cmix-lex').click()

  const research = page.getByTestId('builder-research')
  await expect(research.getByRole('heading', { name: 'cmix-lex' })).toBeVisible()
  await expect(research).toContainText('Why it won')
  await expect(research).toContainText('Evidence & exact passages')
  await expect(research).toContainText('payload_lex')
  await expect(research.getByRole('link', { name: /blahem\/cmix-lex/ })).toBeVisible()
  await expect(research.getByRole('link', { name: /Hutter Prize record table/ })).toBeVisible()
})

test('scenario presets update the verdict', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Scenarios' }).click()

  await expect(page.getByText(/Beats the record by ≥1%/)).toBeVisible()

  await page.getByRole('button', { name: 'Statistical baseline' }).click()
  await expect(page.getByText('Does not beat the record')).toBeVisible()

  await page.getByRole('button', { name: 'Neuro-symbolic (proposed)' }).click()
  await expect(page.getByText(/Beats the record by ≥1%/)).toBeVisible()
})
