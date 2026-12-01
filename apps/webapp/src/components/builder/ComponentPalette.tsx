import { useMemo, type DragEvent } from 'react'
import {
  BUILDER_DND_MIME,
  builderCategories,
  builderComponents,
  matchesComponentQuery,
  type BuilderCategoryId,
  type BuilderComponentDef,
} from '../../data/builder'

export type CategoryFilter = BuilderCategoryId | 'all'

interface ComponentPaletteProps {
  query: string
  onQueryChange: (query: string) => void
  category: CategoryFilter
  onCategoryChange: (category: CategoryFilter) => void
  onAdd: (defId: string) => void
}

export default function ComponentPalette({
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onAdd,
}: ComponentPaletteProps) {
  const queryMatches = useMemo(
    () => builderComponents.filter((def) => matchesComponentQuery(def, query)),
    [query],
  )

  const groups = useMemo(
    () =>
      builderCategories
        .map((group) => ({
          category: group,
          items: queryMatches.filter(
            (def) => def.category === group.id && (category === 'all' || category === group.id),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [category, queryMatches],
  )

  const resultCount = groups.reduce((total, group) => total + group.items.length, 0)
  const filtersActive = query.trim().length > 0 || category !== 'all'

  const handleDragStart = (def: BuilderComponentDef, event: DragEvent<HTMLButtonElement>) => {
    event.dataTransfer.setData(BUILDER_DND_MIME, def.id)
    event.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <aside className="builder-panel builder-palette" data-testid="builder-palette">
      <header className="builder-panel-head">
        <div>
          <h2>Components</h2>
          <p className="builder-panel-sub">Drag onto the canvas, or click to add.</p>
        </div>
        <span className="builder-count" data-testid="builder-palette-count">
          {resultCount}
        </span>
      </header>

      <div className="builder-palette-controls">
        <div className="builder-search">
          <span className="builder-search-icon" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search components…"
            aria-label="Search components"
          />
          {query ? (
            <button
              type="button"
              className="builder-search-clear"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
            >
              ×
            </button>
          ) : null}
        </div>

        <div className="builder-chips" role="group" aria-label="Filter components by category">
          <button
            type="button"
            className={`builder-chip ${category === 'all' ? 'active' : ''}`}
            onClick={() => onCategoryChange('all')}
            aria-pressed={category === 'all'}
          >
            All
          </button>
          {builderCategories.map((group) => {
            const count = queryMatches.filter((def) => def.category === group.id).length
            return (
              <button
                key={group.id}
                type="button"
                className={`builder-chip ${category === group.id ? 'active' : ''}`}
                data-category={group.id}
                onClick={() => onCategoryChange(group.id)}
                aria-pressed={category === group.id}
                title={group.description}
              >
                {group.shortLabel}
                <span className="builder-chip-count">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="builder-palette-body">
        {groups.length === 0 ? (
          <div className="builder-empty">
            <p>No components match this search.</p>
            {filtersActive ? (
              <button
                type="button"
                className="builder-link-button"
                onClick={() => {
                  onQueryChange('')
                  onCategoryChange('all')
                }}
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : (
          groups.map((group) => (
            <section
              className="builder-group"
              key={group.category.id}
              data-category={group.category.id}
              aria-label={group.category.label}
            >
              <header className="builder-group-head">
                <span className="builder-dot" aria-hidden="true" />
                <h3>{group.category.label}</h3>
                <span className="builder-group-count">{group.items.length}</span>
              </header>
              <div className="builder-palette-items">
                {group.items.map((def) => (
                  <button
                    key={def.id}
                    type="button"
                    className="builder-palette-item"
                    data-category={def.category}
                    draggable
                    onDragStart={(event) => handleDragStart(def, event)}
                    onClick={() => onAdd(def.id)}
                    aria-label={`Add ${def.name}`}
                    title={def.description}
                  >
                    <span className="builder-glyph" aria-hidden="true">
                      {def.glyph}
                    </span>
                    <span className="builder-palette-item-main">
                      <span className="builder-palette-item-name">{def.name}</span>
                      <span className="builder-palette-item-meta">
                        {def.module} · {def.ramGB} GB
                      </span>
                    </span>
                    <span className="builder-palette-add" aria-hidden="true">
                      +
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </aside>
  )
}
