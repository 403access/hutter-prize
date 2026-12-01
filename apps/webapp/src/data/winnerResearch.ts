export type ResearchLinkKind =
  | 'official'
  | 'benchmark'
  | 'code'
  | 'writeup'
  | 'weights'
  | 'license'
  | 'docs'
  | 'forum'
  | 'group'
  | 'discussion'
  | 'github'
  | 'x'
  | 'linkedin'
  | 'homepage'
  | 'profile'
  | 'paper'
  | 'article'
  | 'video'
  | 'press'

export interface ResearchLink {
  label: string
  url: string
  kind: ResearchLinkKind
  description?: string
  author?: string
}

export interface ResearchCitation {
  id: string
  title: string
  url: string
  /** Short verbatim excerpt or precise passage reference. */
  quote: string
  /** README section, writeup paragraph, source file, thread post, etc. */
  locator: string
  sourceType:
    | 'official'
    | 'benchmark'
    | 'readme'
    | 'writeup'
    | 'code'
    | 'forum'
    | 'paper'
    | 'press'
    | 'docs'
    | 'weights'
  accessed: string
  note?: string
}

export interface ResearchStage {
  name: string
  detail: string
  /** Builder component ids that visualise this stage on the canvas. */
  componentIds?: string[]
  citationIds?: string[]
}

export interface ResearchIdea {
  title: string
  detail: string
  citationIds?: string[]
}

export interface ResearchCodeTarget {
  path: string
  role: string
  /** What to look for when reading this file. */
  focus: string
}

export interface ResearchCommand {
  label: string
  command: string
  note?: string
}

export interface WinnerResearch {
  /** Joins to BuilderTemplate.name / hutterData.enwik9Records[].program. */
  program: string
  templateId: string
  authors: string[]
  date: string
  resultBytes: number
  bpc: number
  compressionFactor: number
  awardEUR: number
  improvementPercent: number
  predecessor: string
  license?: string
  headline: string
  summary: string
  whyItWon: string[]
  architectureSummary: string
  stages: ResearchStage[]
  keyIdeas: ResearchIdea[]
  links: ResearchLink[]
  citations: ResearchCitation[]
  codeMap: ResearchCodeTarget[]
  reproduce: ResearchCommand[]
  openQuestions: string[]
}

export interface ResearchLinkGroup {
  id: string
  title: string
  links: ResearchLink[]
}

const LINK_GROUPS: { id: string; title: string; kinds: ResearchLinkKind[] }[] = [
  {
    id: 'official',
    title: 'Official & benchmark',
    kinds: ['official', 'benchmark'],
  },
  {
    id: 'source',
    title: 'Source & artefacts',
    kinds: ['code', 'writeup', 'weights', 'license', 'docs'],
  },
  {
    id: 'community',
    title: 'Forums & discussion',
    kinds: ['forum', 'group', 'discussion'],
  },
  {
    id: 'people',
    title: 'Authors & profiles',
    kinds: ['github', 'x', 'linkedin', 'homepage', 'profile'],
  },
  {
    id: 'media',
    title: 'Papers & coverage',
    kinds: ['paper', 'article', 'video', 'press'],
  },
]

/** Group flat links into stable, readable sidebar sections. */
export function groupResearchLinks(links: ResearchLink[]): ResearchLinkGroup[] {
  return LINK_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    links: links.filter((link) => group.kinds.includes(link.kind)),
  })).filter((group) => group.links.length > 0)
}

export const winnerResearch: WinnerResearch[] = []

export const winnerResearchByProgram: Record<string, WinnerResearch> = winnerResearch.reduce(
  (acc, record) => {
    acc[record.program] = record
    return acc
  },
  {} as Record<string, WinnerResearch>,
)

export function getWinnerResearch(program: string | undefined): WinnerResearch | null {
  if (!program) return null
  return winnerResearchByProgram[program] ?? null
}
