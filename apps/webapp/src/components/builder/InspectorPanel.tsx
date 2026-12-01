import {
  builderCategoryMap,
  builderComponentMap,
  BUILDER_NODE_HEIGHT,
  BUILDER_NODE_WIDTH,
  type BuilderComponentDef,
  type BuilderNode,
} from '../../data/builder'

export interface InspectorConnection {
  edgeId: string
  node: BuilderNode
}

interface InspectorPanelProps {
  node: BuilderNode | null
  def: BuilderComponentDef | null
  incoming: InspectorConnection[]
  outgoing: InspectorConnection[]
  nodeCount: number
  edgeCount: number
  onLabelChange: (label: string) => void
  onSelectNode: (nodeId: string) => void
  onRemoveEdge: (edgeId: string) => void
  onFocusNode: () => void
  onDuplicateNode: () => void
  onDeleteNode: () => void
}

function ConnectionList({
  title,
  connections,
  emptyLabel,
  onSelectNode,
  onRemoveEdge,
}: {
  title: string
  connections: InspectorConnection[]
  emptyLabel: string
  onSelectNode: (nodeId: string) => void
  onRemoveEdge: (edgeId: string) => void
}) {
  return (
    <div className="builder-connection-group">
      <h4>{title}</h4>
      {connections.length === 0 ? (
        <p className="builder-muted-small">{emptyLabel}</p>
      ) : (
        <ul className="builder-connections">
          {connections.map((connection) => {
            const def = builderComponentMap[connection.node.defId]
            return (
              <li key={connection.edgeId}>
                <button
                  type="button"
                  className="builder-connection-node"
                  onClick={() => onSelectNode(connection.node.id)}
                  title={`Select ${connection.node.label}`}
                >
                  <span
                    className="builder-glyph builder-glyph-sm"
                    data-category={def?.category}
                    aria-hidden="true"
                  >
                    {def?.glyph ?? '?'}
                  </span>
                  <span>{connection.node.label}</span>
                </button>
                <button
                  type="button"
                  className="builder-connection-remove"
                  onClick={() => onRemoveEdge(connection.edgeId)}
                  aria-label={`Remove link to ${connection.node.label}`}
                  title="Remove link"
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function InspectorPanel({
  node,
  def,
  incoming,
  outgoing,
  nodeCount,
  edgeCount,
  onLabelChange,
  onSelectNode,
  onRemoveEdge,
  onFocusNode,
  onDuplicateNode,
  onDeleteNode,
}: InspectorPanelProps) {
  return (
    <aside className="builder-panel builder-inspector" data-testid="builder-inspector">
      <header className="builder-panel-head">
        <div>
          <h2>Inspector</h2>
          <p className="builder-panel-sub">
            {node ? 'Selected component' : 'Nothing selected'}
          </p>
        </div>
        <span className="builder-count">{node ? 1 : 0}</span>
      </header>

      <div className="builder-panel-body">
        {!node || !def ? (
          <div className="builder-inspector-empty">
            <div className="builder-inspector-placeholder" aria-hidden="true">
              ◇
            </div>
            <h3>Select a component</h3>
            <p>
              Click any node on the canvas to inspect its module, cost profile, notes and
              connections.
            </p>

            <dl className="builder-canvas-stats">
              <div>
                <dt>Nodes</dt>
                <dd>{nodeCount}</dd>
              </div>
              <div>
                <dt>Links</dt>
                <dd>{edgeCount}</dd>
              </div>
            </dl>

            <div className="builder-tips">
              <h4>Canvas controls</h4>
              <ul>
                <li>
                  <span>Scroll</span> zoom at the cursor
                </li>
                <li>
                  <span>Drag background</span> pan the canvas
                </li>
                <li>
                  <span>Drag node</span> move it
                </li>
                <li>
                  <span>Delete</span> remove the selected node
                </li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="builder-inspector-content" data-testid="builder-inspector-detail">
            <div className="builder-inspector-heading" data-category={def.category}>
              <span className="builder-glyph" aria-hidden="true">
                {def.glyph}
              </span>
              <div>
                <span className="builder-category-badge" data-category={def.category}>
                  {builderCategoryMap[def.category].label}
                </span>
                <h3>{node.label}</h3>
                <code className="builder-module">{def.module}</code>
              </div>
            </div>

            <p className="builder-description">{def.description}</p>

            <label className="builder-field">
              <span>Display name</span>
              <input
                type="text"
                value={node.label}
                onChange={(event) => onLabelChange(event.target.value)}
                aria-label="Node display name"
              />
            </label>

            <dl className="builder-metrics">
              <div>
                <dt>RAM</dt>
                <dd>{def.ramGB} GB</dd>
              </div>
              <div>
                <dt>CPU</dt>
                <dd>{def.cpuH} h</dd>
              </div>
              <div>
                <dt>Output</dt>
                <dd>{def.outputMB} MB</dd>
              </div>
            </dl>

            <div className="builder-tags" aria-label="Component tags">
              {def.tags.map((tag) => (
                <span className="builder-tag" key={tag}>
                  #{tag}
                </span>
              ))}
            </div>

            <section className="builder-inspector-section">
              <h4>Implementation notes</h4>
              <ul className="builder-notes">
                {def.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </section>

            <section className="builder-inspector-section">
              <h4>Connections</h4>
              <ConnectionList
                title="Inputs"
                connections={incoming}
                emptyLabel="No incoming links."
                onSelectNode={onSelectNode}
                onRemoveEdge={onRemoveEdge}
              />
              <ConnectionList
                title="Outputs"
                connections={outgoing}
                emptyLabel="No outgoing links."
                onSelectNode={onSelectNode}
                onRemoveEdge={onRemoveEdge}
              />
            </section>

            <section className="builder-inspector-section">
              <h4>Position</h4>
              <p className="builder-position">
                x {Math.round(node.x)} · y {Math.round(node.y)} · {BUILDER_NODE_WIDTH}×
                {BUILDER_NODE_HEIGHT} px
              </p>
            </section>

            <div className="builder-inspector-actions">
              <button type="button" className="builder-btn" onClick={onFocusNode}>
                Focus
              </button>
              <button type="button" className="builder-btn" onClick={onDuplicateNode}>
                Duplicate
              </button>
              <button type="button" className="builder-btn danger" onClick={onDeleteNode}>
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
