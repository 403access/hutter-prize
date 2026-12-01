import { builderTemplates } from './builder'
import { hutterData } from './hutterPrize'
import {
  getWinnerResearch,
  groupResearchLinks,
  winnerResearch,
  type WinnerResearch,
} from './winnerResearch'

const winnerTemplates = builderTemplates.filter((template) => template.kind === 'winner')
const recordByProgram = new Map(
  hutterData.enwik9Records.map((record) => [record.program, record]),
)

describe('winner research dataset', () => {
  it('has exactly one research record for every winner template', () => {
    expect(winnerResearch).toHaveLength(winnerTemplates.length)

    for (const template of winnerTemplates) {
      expect(getWinnerResearch(template.program)).not.toBeNull()
      expect(template.program).toBeTruthy()
    }
  })

  it('does not contain research for unknown winners', () => {
    const winnerPrograms = new Set(winnerTemplates.map((template) => template.program))
    for (const research of winnerResearch) {
      expect(winnerPrograms.has(research.program)).toBe(true)
      expect(research.templateId).toContain('winner-')
    }
  })

  it.each(winnerResearch.map((research) => [research.program, research] as const))(
    '%s matches the official enwik9 record',
    (program, research) => {
      const record = recordByProgram.get(program)
      expect(record).toBeDefined()
      if (!record) return

      expect(research.resultBytes).toBe(record.totalBytes)
      expect(research.date).toBe(record.date)
      expect(research.awardEUR).toBe(record.awardEUR)
      expect(research.bpc).toBeCloseTo(record.bpc, 3)
      expect(research.compressionFactor).toBeCloseTo(record.compressionFactor, 2)
      expect(research.authors.join(' & ')).toBe(record.author)
    },
  )

  it.each(winnerResearch.map((research) => [research.program, research] as const))(
    '%s has complete, internally consistent evidence',
    (_program, research) => {
      expect(research.headline.trim().length).toBeGreaterThan(20)
      expect(research.summary.trim().length).toBeGreaterThan(80)
      expect(research.predecessor.trim().length).toBeGreaterThan(0)
      expect(research.whyItWon.length).toBeGreaterThanOrEqual(3)
      expect(research.stages.length).toBeGreaterThanOrEqual(4)
      expect(research.keyIdeas.length).toBeGreaterThanOrEqual(3)
      expect(research.codeMap.length).toBeGreaterThanOrEqual(4)
      expect(research.reproduce.length).toBeGreaterThanOrEqual(3)
      expect(research.openQuestions.length).toBeGreaterThanOrEqual(2)
      expect(research.citations.length).toBeGreaterThanOrEqual(4)

      const citationIds = new Set<string>()
      for (const citation of research.citations) {
        expect(citationIds.has(citation.id)).toBe(false)
        citationIds.add(citation.id)
        expect(citation.title.trim().length).toBeGreaterThan(3)
        expect(citation.quote.trim().length).toBeGreaterThan(20)
        expect(citation.locator.trim().length).toBeGreaterThan(0)
        expect(citation.url).toMatch(/^https?:\/\//)
        expect(citation.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }

      for (const stage of research.stages) {
        for (const citationId of stage.citationIds ?? []) {
          expect(citationIds.has(citationId)).toBe(true)
        }
      }

      for (const idea of research.keyIdeas) {
        for (const citationId of idea.citationIds ?? []) {
          expect(citationIds.has(citationId)).toBe(true)
        }
      }
    },
  )

  it.each(winnerResearch.map((research) => [research.program, research] as const))(
    '%s exposes actionable links',
    (_program, research) => {
      expect(research.links.length).toBeGreaterThanOrEqual(5)
      expect(
        research.links.some(
          (link) => link.kind === 'official' || link.kind === 'benchmark',
        ),
      ).toBe(true)
      expect(research.links.some((link) => link.kind === 'code')).toBe(true)
      expect(
        research.links.some((link) =>
          ['forum', 'group', 'discussion'].includes(link.kind),
        ),
      ).toBe(true)

      const urls = new Set<string>()
      for (const link of research.links) {
        expect(link.label.trim().length).toBeGreaterThan(0)
        expect(link.url).toMatch(/^https?:\/\//)
        expect(urls.has(link.url)).toBe(false)
        urls.add(link.url)
      }

      const grouped = groupResearchLinks(research.links).flatMap((group) => group.links)
      expect(grouped).toHaveLength(research.links.length)
    },
  )

  it('every winner exposes source-code reading order', () => {
    const programs = winnerResearch.map((research: WinnerResearch) => research.program)
    expect(programs).toEqual(
      expect.arrayContaining([
        'fx2-cmix-T',
        'cmix-obias',
        'cmix-lex',
        'fx2-cmix',
        'fx-cmix',
        'fast cmix',
        'starlit',
      ]),
    )

    for (const research of winnerResearch) {
      for (const target of research.codeMap) {
        expect(target.path.trim().length).toBeGreaterThan(0)
        expect(target.role.trim().length).toBeGreaterThan(0)
        expect(target.focus.trim().length).toBeGreaterThan(10)
      }
    }
  })
})
