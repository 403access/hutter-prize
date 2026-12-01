import {
  builderCategoryMap,
  builderComponentMap,
  type BuilderCategoryId,
  type BuilderTemplate,
} from '../../data/builder'
import { formatBpc, formatBytes } from '../../lib/format'

interface BuilderTemplatesProps {
  templates: BuilderTemplate[]
  activeId: string
  onSelect: (template: BuilderTemplate) => void
}

function templateCategories(template: BuilderTemplate): BuilderCategoryId[] {
  return Array.from(
    new Set(
      template.nodes
        .map((node) => builderComponentMap[node.defId]?.category)
        .filter((category): category is BuilderCategoryId => Boolean(category)),
    ),
  )
}

export default function BuilderTemplates({
  templates,
  activeId,
  onSelect,
}: BuilderTemplatesProps) {
  return (
    <footer
      className="builder-templates"
      data-testid="builder-templates"
      aria-label="Pipeline templates"
    >
      <header className="builder-templates-head">
        <div>
          <h2>Templates</h2>
          <p>Start from our custom design or load a record-breaking winner.</p>
        </div>
        <span className="builder-templates-hint" aria-hidden="true">
          Scroll to browse →
        </span>
      </header>

      <div className="builder-template-track">
        {templates.map((template) => {
          const active = template.id === activeId
          const categories = templateCategories(template)
          return (
            <button
              key={template.id}
              type="button"
              className={`builder-template-card ${active ? 'active' : ''}`}
              data-kind={template.kind}
              data-testid={`builder-template-${template.id}`}
              aria-pressed={active}
              aria-label={`Load template ${template.name}`}
              onClick={() => onSelect(template)}
            >
              <span className="builder-template-top">
                <span className={`builder-template-rank ${template.kind}`}>
                  {template.kind === 'custom' ? 'Custom' : `#${template.rank}`}
                </span>
                <span className="builder-template-date">
                  {template.kind === 'custom' ? 'Default' : template.date}
                </span>
              </span>

              <span className="builder-template-name">{template.name}</span>
              <span className="builder-template-sub">{template.subtitle}</span>

              <span className="builder-template-metrics">
                {template.kind === 'custom' ? (
                  <>
                    <span>
                      <strong>{template.nodes.length}</strong> nodes
                    </span>
                    <span>
                      <strong>{template.edges.length}</strong> links
                    </span>
                    <span>Target &lt; 80 MB</span>
                  </>
                ) : (
                  <>
                    <span>
                      <strong>{formatBpc(template.bpc ?? 0)}</strong> bpc
                    </span>
                    <span>
                      <strong>{formatBytes(template.totalBytes ?? 0)}</strong>
                    </span>
                    <span>{template.compressionFactor?.toFixed(2)}×</span>
                  </>
                )}
              </span>

              <span className="builder-template-dots" aria-hidden="true">
                {categories.map((category) => (
                  <span
                    key={category}
                    data-category={category}
                    title={builderCategoryMap[category].label}
                  />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </footer>
  )
}
