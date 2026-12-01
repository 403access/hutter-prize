import type { ReactNode } from 'react'
import { builderComponentMap, type BuilderTemplate } from '../../data/builder'
import {
  groupResearchLinks,
  type ResearchCitation,
  type ResearchLinkKind,
  type WinnerResearch,
} from '../../data/winnerResearch'
import { formatBpc, formatBytes, formatEUR, formatPercent } from '../../lib/format'

interface WinnerResearchSidebarProps {
  template: BuilderTemplate
  research: WinnerResearch | null
  collapsed: boolean
  onToggle: () => void
}

const LINK_KIND_LABELS: Record<ResearchLinkKind, string> = {
  official: 'Official',
  benchmark: 'Benchmark',
  code: 'Code',
  writeup: 'Writeup',
  weights: 'Weights',
  license: 'License',
  docs: 'Docs',
  forum: 'Forum',
  group: 'Google Group',
  discussion: 'Discussion',
  github: 'GitHub',
  x: 'X',
  linkedin: 'LinkedIn',
  homepage: 'Homepage',
  profile: 'Profile',
  paper: 'Paper',
  article: 'Article',
  video: 'Video',
  press: 'Press',
}

const CITATION_SOURCE_LABELS: Record<ResearchCitation['sourceType'], string> = {
  official: 'Official',
  benchmark: 'Benchmark',
  readme: 'README',
  writeup: 'Writeup',
  code: 'Code',
  forum: 'Forum',
  paper: 'Paper',
  press: 'Press',
  docs: 'Docs',
  weights: 'Weights',
}

function researchAnchor(program: string, key: string): string {
  return `research-${program.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${key}`
}

function ExternalLink({
  href,
  children,
  className,
}: {
  href: string
  children: ReactNode
  className?: string
}) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noreferrer noopener"
    >
      {children}
    </a>
  )
}

function ResearchEmptyState() {
  return (
    <div className="builder-research-empty">
      <span className="builder-research-placeholder" aria-hidden="true">
        ⌕
      </span>
      <h3>Select a winning build</h3>
      <p>
        Pick a winner from the template footer to open its dossier: source code, architecture,
        exact citations, forum threads, author profiles and reproduction notes.
      </p>
      <ul className="builder-research-empty-list">
        <li>What changed and why it won</li>
        <li>How the pipeline is assembled</li>
        <li>Quoted passages with source links</li>
        <li>Where to read, run and verify the code</li>
      </ul>
    </div>
  )
}

export default function WinnerResearchSidebar({
  template,
  research,
  collapsed,
  onToggle,
}: WinnerResearchSidebarProps) {
  if (collapsed) {
    return (
      <aside
        className="builder-panel builder-research collapsed"
        data-testid="builder-research"
      >
        <button
          type="button"
          className="builder-research-rail"
          onClick={onToggle}
          aria-label="Expand winner research sidebar"
          title="Expand research"
        >
          <span className="builder-research-rail-label">Research</span>
          <span aria-hidden="true">‹</span>
        </button>
      </aside>
    )
  }

  return (
    <aside className="builder-panel builder-research" data-testid="builder-research">
      <header className="builder-research-head">
        <div>
          <span className="builder-research-eyebrow">Winner dossier</span>
          <h2>{research?.program ?? 'Research'}</h2>
          <p className="builder-research-sub">
            {research
              ? `${research.authors.join(' · ')} · ${research.date}`
              : 'Source, evidence and dissection notes'}
          </p>
        </div>
        <button
          type="button"
          className="builder-research-collapse"
          onClick={onToggle}
          aria-label="Collapse winner research sidebar"
          title="Collapse research"
        >
          ›
        </button>
      </header>

      {research ? (
        <nav className="builder-research-jump" aria-label="Research sections">
          {[
            ['summary', 'Summary'],
            ['architecture', 'Build'],
            ['ideas', 'Ideas'],
            ['evidence', 'Evidence'],
            ['links', 'Links'],
            ['code', 'Code'],
            ['reproduce', 'Run'],
          ].map(([key, label]) => (
            <a key={key} href={`#${researchAnchor(research.program, key)}`}>
              {label}
            </a>
          ))}
        </nav>
      ) : null}

      <div className="builder-panel-body builder-research-body">
        {!research ? (
          <ResearchEmptyState />
        ) : (
          <>
            <section
              className="builder-research-section"
              aria-label="Winner summary"
              id={researchAnchor(research.program, 'summary')}
            >
              <div className="builder-research-verdict">
                <span className="builder-research-verdict-badge">
                  Winner #{template.rank ?? '—'}
                </span>
                <p className="builder-research-headline">{research.headline}</p>
              </div>

              <dl className="builder-research-metrics">
                <div>
                  <dt>Score</dt>
                  <dd>{formatBytes(research.resultBytes)}</dd>
                </div>
                <div>
                  <dt>bpc</dt>
                  <dd>{formatBpc(research.bpc)}</dd>
                </div>
                <div>
                  <dt>Factor</dt>
                  <dd>{research.compressionFactor.toFixed(2)}×</dd>
                </div>
                <div>
                  <dt>Gain</dt>
                  <dd>{formatPercent(research.improvementPercent, 2)}</dd>
                </div>
                <div>
                  <dt>Award</dt>
                  <dd>{formatEUR(research.awardEUR)}</dd>
                </div>
              </dl>

              <p className="builder-research-summary">{research.summary}</p>

              <div className="builder-research-block">
                <h3>Why it won</h3>
                <ul className="builder-research-bullets">
                  {research.whyItWon.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>

              <p className="builder-research-predecessor">
                Predecessor: <strong>{research.predecessor}</strong>
                {research.license ? (
                  <>
                    {' '}
                    · License: <strong>{research.license}</strong>
                  </>
                ) : null}
              </p>
            </section>

            <section
              className="builder-research-section"
              aria-label="Architecture"
              id={researchAnchor(research.program, 'architecture')}
            >
              <h3>How it is built</h3>
              <p className="builder-research-muted">{research.architectureSummary}</p>
              <ol className="builder-research-stages">
                {research.stages.map((stage, index) => (
                  <li key={`${stage.name}-${index}`}>
                    <div className="builder-research-stage-head">
                      <span className="builder-research-stage-index">{index + 1}</span>
                      <strong>{stage.name}</strong>
                      {stage.citationIds?.map((citationId) => {
                        const citationIndex = research.citations.findIndex(
                          (citation) => citation.id === citationId,
                        )
                        if (citationIndex < 0) return null
                        return (
                          <a
                            key={citationId}
                            className="builder-research-cite-ref"
                            href={`#${researchAnchor(research.program, `cite-${citationId}`)}`}
                          >
                            [{citationIndex + 1}]
                          </a>
                        )
                      })}
                    </div>
                    <p>{stage.detail}</p>
                    {stage.componentIds?.length ? (
                      <div className="builder-research-components">
                        {stage.componentIds.map((componentId) => {
                          const component = builderComponentMap[componentId]
                          return component ? (
                            <span
                              key={componentId}
                              className="builder-research-component"
                              data-category={component.category}
                            >
                              {component.name}
                            </span>
                          ) : null
                        })}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>

            <section
              className="builder-research-section"
              aria-label="Key ideas"
              id={researchAnchor(research.program, 'ideas')}
            >
              <h3>Key ideas that created the gain</h3>
              <div className="builder-research-ideas">
                {research.keyIdeas.map((idea, index) => (
                  <article className="builder-research-idea" key={idea.title}>
                    <span className="builder-research-idea-number">{index + 1}</span>
                    <div>
                      <h4>{idea.title}</h4>
                      <p>{idea.detail}</p>
                      {idea.citationIds?.length ? (
                        <p className="builder-research-refs">
                          Evidence:{' '}
                          {idea.citationIds.map((citationId) => {
                            const citationIndex = research.citations.findIndex(
                              (citation) => citation.id === citationId,
                            )
                            if (citationIndex < 0) return null
                            return (
                              <a
                                key={citationId}
                                className="builder-research-cite-ref"
                                href={`#${researchAnchor(
                                  research.program,
                                  `cite-${citationId}`,
                                )}`}
                              >
                                [{citationIndex + 1}]
                              </a>
                            )
                          })}
                        </p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section
              className="builder-research-section"
              aria-label="Citations"
              id={researchAnchor(research.program, 'evidence')}
            >
              <h3>Evidence &amp; exact passages</h3>
              <ol className="builder-research-citations">
                {research.citations.map((citation, index) => (
                  <li
                    key={citation.id}
                    id={researchAnchor(research.program, `cite-${citation.id}`)}
                  >
                    <div className="builder-research-citation-head">
                      <span className="builder-research-citation-index">[{index + 1}]</span>
                      <ExternalLink href={citation.url} className="builder-research-citation-title">
                        {citation.title}
                      </ExternalLink>
                      <span className="builder-research-citation-kind">
                        {CITATION_SOURCE_LABELS[citation.sourceType]}
                      </span>
                    </div>
                    <blockquote className="builder-research-quote">
                      “{citation.quote}”
                    </blockquote>
                    <p className="builder-research-citation-meta">
                      {citation.locator} · accessed {citation.accessed}
                      {citation.note ? ` · ${citation.note}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section
              className="builder-research-section"
              aria-label="Links"
              id={researchAnchor(research.program, 'links')}
            >
              <h3>Links &amp; artefacts</h3>
              <div className="builder-research-link-groups">
                {groupResearchLinks(research.links).map((group) => (
                  <div className="builder-research-link-group" key={group.id}>
                    <h4>{group.title}</h4>
                    <div className="builder-research-links">
                      {group.links.map((link) => (
                        <ExternalLink
                          key={`${link.kind}-${link.url}`}
                          href={link.url}
                          className="builder-research-link"
                        >
                          <span
                            className="builder-research-link-kind"
                            data-kind={link.kind}
                          >
                            {LINK_KIND_LABELS[link.kind]}
                          </span>
                          <span className="builder-research-link-main">
                            <span className="builder-research-link-label">{link.label}</span>
                            {link.description ? (
                              <span className="builder-research-link-desc">
                                {link.description}
                              </span>
                            ) : null}
                          </span>
                          <span className="builder-research-link-arrow" aria-hidden="true">
                            ↗
                          </span>
                        </ExternalLink>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section
              className="builder-research-section"
              aria-label="Source reading order"
              id={researchAnchor(research.program, 'code')}
            >
              <h3>Read the source</h3>
              <p className="builder-research-muted">
                Suggested reading order for dissecting the implementation.
              </p>
              <ol className="builder-research-code-map">
                {research.codeMap.map((target) => (
                  <li key={target.path}>
                    <code>{target.path}</code>
                    <p>
                      <strong>{target.role}</strong> — {target.focus}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section
              className="builder-research-section"
              aria-label="Reproduction"
              id={researchAnchor(research.program, 'reproduce')}
            >
              <h3>Reproduce</h3>
              <div className="builder-research-commands">
                {research.reproduce.map((command) => (
                  <div className="builder-research-command" key={command.label}>
                    <span>{command.label}</span>
                    <pre>
                      <code>{command.command}</code>
                    </pre>
                    {command.note ? <p>{command.note}</p> : null}
                  </div>
                ))}
              </div>
            </section>

            <section className="builder-research-section" aria-label="Open questions">
              <h3>Open questions</h3>
              <ul className="builder-research-bullets">
                {research.openQuestions.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </aside>
  )
}
