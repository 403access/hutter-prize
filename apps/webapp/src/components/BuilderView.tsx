import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  BUILDER_DND_MIME,
  BUILDER_GRID,
  BUILDER_NODE_HEIGHT,
  BUILDER_NODE_WIDTH,
  builderCategoryMap,
  builderComponentMap,
  builderTemplates,
  initialBuilderEdges,
  initialBuilderNodes,
  type BuilderEdge,
  type BuilderNode,
  type BuilderTemplate,
  type Viewport,
} from '../data/builder'
import { edgePath, fitNodesViewport, overviewViewport, zoomAtPoint } from '../lib/builder'
import ComponentPalette, { type CategoryFilter } from './builder/ComponentPalette'
import InspectorPanel, { type InspectorConnection } from './builder/InspectorPanel'
import BuilderTemplates from './builder/BuilderTemplates'
import WinnerResearchSidebar from './builder/WinnerResearchSidebar'
import { getWinnerResearch } from '../data/winnerResearch'

type DragState =
  | {
      kind: 'pan'
      startX: number
      startY: number
      originX: number
      originY: number
      pointerId: number
    }
  | {
      kind: 'node'
      nodeId: string
      startX: number
      startY: number
      originX: number
      originY: number
      pointerId: number
    }

export default function BuilderView() {
  const [nodes, setNodes] = useState<BuilderNode[]>(initialBuilderNodes)
  const [edges, setEdges] = useState<BuilderEdge[]>(initialBuilderEdges)
  const [viewport, setViewport] = useState<Viewport>({ x: 48, y: 80, zoom: 1 })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [dragMode, setDragMode] = useState<'pan' | 'node' | null>(null)
  const [activeTemplateId, setActiveTemplateId] = useState(builderTemplates[0].id)
  const [researchCollapsed, setResearchCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1360,
  )

  const canvasRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<DragState | null>(null)
  const nodeSeqRef = useRef(1)
  const edgeSeqRef = useRef(1)
  const didFitRef = useRef(false)

  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes])
  const selectedNode = selectedId ? (nodeMap.get(selectedId) ?? null) : null
  const selectedDef = selectedNode ? (builderComponentMap[selectedNode.defId] ?? null) : null
  const activeTemplate =
    builderTemplates.find((template) => template.id === activeTemplateId) ?? builderTemplates[0]
  const activeResearch =
    activeTemplate.kind === 'winner' ? getWinnerResearch(activeTemplate.program) : null

  const incoming = useMemo<InspectorConnection[]>(() => {
    if (!selectedNode) return []
    return edges.flatMap((edge) => {
      if (edge.to !== selectedNode.id) return []
      const node = nodeMap.get(edge.from)
      return node ? [{ edgeId: edge.id, node }] : []
    })
  }, [edges, nodeMap, selectedNode])

  const outgoing = useMemo<InspectorConnection[]>(() => {
    if (!selectedNode) return []
    return edges.flatMap((edge) => {
      if (edge.from !== selectedNode.id) return []
      const node = nodeMap.get(edge.to)
      return node ? [{ edgeId: edge.id, node }] : []
    })
  }, [edges, nodeMap, selectedNode])

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const element = canvasRef.current
      if (!element) return { x: 0, y: 0 }
      const rect = element.getBoundingClientRect()
      return {
        x: (clientX - rect.left - viewport.x) / viewport.zoom,
        y: (clientY - rect.top - viewport.y) / viewport.zoom,
      }
    },
    [viewport],
  )

  const addComponentAt = useCallback((defId: string, x: number, y: number) => {
    const def = builderComponentMap[defId]
    if (!def) return
    const id = `node-${nodeSeqRef.current++}`
    setNodes((current) => [
      ...current,
      { id, defId, label: def.name, x: Math.round(x), y: Math.round(y) },
    ])
    setSelectedId(id)
  }, [])

  const handleAddComponent = useCallback(
    (defId: string) => {
      const element = canvasRef.current
      if (!element) {
        addComponentAt(defId, 0, 0)
        return
      }
      const rect = element.getBoundingClientRect()
      const centre = screenToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2)
      const cascade = (nodes.length % 6) * 26
      addComponentAt(
        defId,
        centre.x - BUILDER_NODE_WIDTH / 2 + cascade,
        centre.y - BUILDER_NODE_HEIGHT / 2 + cascade,
      )
    },
    [addComponentAt, nodes.length, screenToWorld],
  )

  const connectNodes = useCallback((from: string, to: string) => {
    if (from === to) return
    setEdges((current) => {
      if (current.some((edge) => edge.from === from && edge.to === to)) return current
      return [...current, { id: `edge-${edgeSeqRef.current++}`, from, to }]
    })
    setConnectingFrom(null)
  }, [])

  const removeNodeById = useCallback((nodeId: string) => {
    setNodes((current) => current.filter((node) => node.id !== nodeId))
    setEdges((current) => current.filter((edge) => edge.from !== nodeId && edge.to !== nodeId))
    setSelectedId((current) => (current === nodeId ? null : current))
    setConnectingFrom((current) => (current === nodeId ? null : current))
  }, [])

  const removeEdge = useCallback((edgeId: string) => {
    setEdges((current) => current.filter((edge) => edge.id !== edgeId))
  }, [])

  const fitToContent = useCallback(() => {
    const element = canvasRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const next = fitNodesViewport(nodes, rect.width, rect.height)
    if (next) setViewport(next)
  }, [nodes])

  /**
   * First paint: fit the whole graph when that stays readable, otherwise anchor
   * the pipeline at the top-left at a comfortable zoom (the Fit button reveals
   * everything). This avoids an unreadable 35% overview on narrow screens.
   */
  const initialiseView = useCallback(() => {
    const element = canvasRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const next = overviewViewport(nodes, rect.width, rect.height)
    if (next) setViewport(next)
  }, [nodes])

  const loadTemplate = useCallback((template: BuilderTemplate) => {
    setNodes(template.nodes.map((node) => ({ ...node })))
    setEdges(template.edges.map((edge) => ({ ...edge })))
    setSelectedId(null)
    setConnectingFrom(null)
    setActiveTemplateId(template.id)

    const element = canvasRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const next = overviewViewport(template.nodes, rect.width, rect.height)
    if (next) setViewport(next)
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (didFitRef.current) return
      didFitRef.current = true
      initialiseView()
    })
    return () => cancelAnimationFrame(frame)
  }, [initialiseView])

  // React attaches wheel listeners passively, so use a native non-passive listener
  // to zoom without scrolling the page.
  useEffect(() => {
    const element = canvasRef.current
    if (!element) return
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = element.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const factor = Math.exp(-event.deltaY * 0.0015)
      setViewport((current) => zoomAtPoint(current, current.zoom * factor, px, py))
    }
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (event.key === 'Escape') {
        setConnectingFrom(null)
        setSelectedId(null)
        return
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
        event.preventDefault()
        removeNodeById(selectedId)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [removeNodeById, selectedId])

  const zoomBy = (factor: number) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    const px = rect ? rect.width / 2 : 0
    const py = rect ? rect.height / 2 : 0
    setViewport((current) => zoomAtPoint(current, current.zoom * factor, px, py))
  }

  const resetView = () => setViewport({ x: 48, y: 80, zoom: 1 })

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.button !== 1) return
    const target = event.target as HTMLElement
    if (target.closest('.builder-node') || target.closest('.builder-toolbar')) return

    if (event.button === 1) event.preventDefault()
    if (connectingFrom) {
      setConnectingFrom(null)
      return
    }

    setSelectedId(null)
    dragRef.current = {
      kind: 'pan',
      startX: event.clientX,
      startY: event.clientY,
      originX: viewport.x,
      originY: viewport.y,
      pointerId: event.pointerId,
    }
    setDragMode('pan')
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const handleNodePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    node: BuilderNode,
  ) => {
    if (event.button !== 0) return
    event.stopPropagation()

    if (connectingFrom) {
      connectNodes(connectingFrom, node.id)
      setSelectedId(node.id)
      return
    }

    setSelectedId(node.id)
    dragRef.current = {
      kind: 'node',
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y,
      pointerId: event.pointerId,
    }
    setDragMode('node')
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const handleCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (drag.kind === 'pan') {
      setViewport((current) => ({
        ...current,
        x: drag.originX + dx,
        y: drag.originY + dy,
      }))
    } else {
      setNodes((current) =>
        current.map((node) =>
          node.id === drag.nodeId
            ? {
                ...node,
                x: Math.round(drag.originX + dx / viewport.zoom),
                y: Math.round(drag.originY + dy / viewport.zoom),
              }
            : node,
        ),
      )
    }
  }

  const handleCanvasPointerUp = () => {
    dragRef.current = null
    setDragMode(null)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const defId = event.dataTransfer.getData(BUILDER_DND_MIME)
    if (!defId) return
    const point = screenToWorld(event.clientX, event.clientY)
    addComponentAt(
      defId,
      point.x - BUILDER_NODE_WIDTH / 2,
      point.y - BUILDER_NODE_HEIGHT / 2,
    )
  }

  const focusSelected = () => {
    if (!selectedNode) return
    const element = canvasRef.current
    if (!element) return
    const rect = element.getBoundingClientRect()
    const zoom = Math.max(viewport.zoom, 0.85)
    setViewport({
      zoom,
      x: rect.width / 2 - (selectedNode.x + BUILDER_NODE_WIDTH / 2) * zoom,
      y: rect.height / 2 - (selectedNode.y + BUILDER_NODE_HEIGHT / 2) * zoom,
    })
  }

  const duplicateSelected = () => {
    if (!selectedNode) return
    const id = `node-${nodeSeqRef.current++}`
    setNodes((current) => [
      ...current,
      {
        ...selectedNode,
        id,
        label: `${selectedNode.label} copy`,
        x: selectedNode.x + 36,
        y: selectedNode.y + 36,
      },
    ])
    setSelectedId(id)
  }

  const updateSelectedLabel = (label: string) => {
    if (!selectedId) return
    setNodes((current) =>
      current.map((node) => (node.id === selectedId ? { ...node, label } : node)),
    )
  }

  const connectingNode = connectingFrom ? nodeMap.get(connectingFrom) : null
  const gridSize = BUILDER_GRID * viewport.zoom

  return (
    <>
      <div
        className={`builder-view ${researchCollapsed ? 'research-collapsed' : ''}`}
        data-testid="builder-view"
      >
        <ComponentPalette
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          onAdd={handleAddComponent}
        />

        <section className="builder-stage" aria-label="Pipeline builder canvas">
          <div
            ref={canvasRef}
            className={`builder-canvas ${dragMode === 'pan' ? 'panning' : ''} ${
              connectingFrom ? 'connecting' : ''
            }`}
            data-testid="builder-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            onDragOver={(event) => {
              event.preventDefault()
              event.dataTransfer.dropEffect = 'copy'
            }}
            onDrop={handleDrop}
            style={{
              backgroundSize: `${gridSize}px ${gridSize}px`,
              backgroundPosition: `${viewport.x}px ${viewport.y}px`,
            }}
          >
            <div
              className="builder-world"
              style={{
                transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
              }}
            >
              <svg
                className="builder-edges"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 1,
                  height: 1,
                  overflow: 'visible',
                  pointerEvents: 'none',
                }}
              >
                <defs>
                  <marker
                    id="builder-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" className="builder-arrowhead" />
                  </marker>
                </defs>
                {edges.map((edge) => {
                  const from = nodeMap.get(edge.from)
                  const to = nodeMap.get(edge.to)
                  if (!from || !to) return null
                  const active = selectedId === edge.from || selectedId === edge.to
                  return (
                    <path
                      key={edge.id}
                      className={`builder-edge ${active ? 'active' : ''}`}
                      d={edgePath(from, to)}
                      markerEnd="url(#builder-arrow)"
                    />
                  )
                })}
              </svg>
  
              {nodes.map((node) => {
                const def = builderComponentMap[node.defId]
                if (!def) return null
                const isSelected = selectedId === node.id
                const isSource = connectingFrom === node.id
                const categoryLabel = builderCategoryMap[def.category].shortLabel
                return (
                  <div
                    key={node.id}
                    className={`builder-node ${isSelected ? 'selected' : ''} ${
                      isSource ? 'connecting-source' : ''
                    }`}
                    data-category={def.category}
                    data-testid={`builder-node-${node.id}`}
                    style={{ left: node.x, top: node.y }}
                    tabIndex={0}
                    role="group"
                    aria-label={`Pipeline node ${node.label}`}
                    onPointerDown={(event) => handleNodePointerDown(event, node)}
                    onKeyDown={(event) => {
                      if (
                        (event.key === 'Enter' || event.key === ' ') &&
                        event.target === event.currentTarget
                      ) {
                        event.preventDefault()
                        setSelectedId(node.id)
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="builder-port in"
                      title="Connection input"
                      aria-label={`Connect to ${node.label}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation()
                        if (connectingFrom) connectNodes(connectingFrom, node.id)
                      }}
                    />
                    <div className="builder-node-main">
                      <span className="builder-glyph" aria-hidden="true">
                        {def.glyph}
                      </span>
                      <span className="builder-node-text">
                        <span className="builder-node-label">{node.label}</span>
                        <span className="builder-node-module">{def.module}</span>
                      </span>
                    </div>
                    <div className="builder-node-foot">
                      <span>{categoryLabel}</span>
                      <span>
                        {def.ramGB} GB · {def.cpuH} h
                      </span>
                    </div>
                    <button
                      type="button"
                      className="builder-port out"
                      title="Start a connection"
                      aria-label={`Start connection from ${node.label}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedId(node.id)
                        setConnectingFrom((current) =>
                          current === node.id ? null : node.id,
                        )
                      }}
                    />
                  </div>
                )
              })}
            </div>
  
            <div className="builder-toolbar" onPointerDown={(event) => event.stopPropagation()}>
              <div className="builder-toolbar-meta">
                <span className="builder-toolbar-title">{activeTemplate.name}</span>
                <span className="builder-toolbar-stats" data-testid="builder-node-count">
                  {activeTemplate.kind === 'winner'
                    ? `Winner #${activeTemplate.rank} · `
                    : 'Custom · '}
                  {nodes.length} nodes · {edges.length} links
                </span>
              </div>
              <div className="builder-toolbar-buttons">
                <button
                  type="button"
                  className="builder-icon-btn"
                  onClick={() => zoomBy(1 / 1.2)}
                  aria-label="Zoom out"
                  title="Zoom out"
                >
                  −
                </button>
                <span className="builder-zoom-value" data-testid="builder-zoom">
                  {Math.round(viewport.zoom * 100)}%
                </span>
                <button
                  type="button"
                  className="builder-icon-btn"
                  onClick={() => zoomBy(1.2)}
                  aria-label="Zoom in"
                  title="Zoom in"
                >
                  +
                </button>
                <span className="builder-toolbar-sep" aria-hidden="true" />
                <button type="button" className="builder-btn" onClick={fitToContent}>
                  Fit
                </button>
                <button type="button" className="builder-btn" onClick={resetView}>
                  Reset
                </button>
              </div>
            </div>
  
            {connectingNode ? (
              <div className="builder-connect-banner" role="status">
                <span>
                  Connecting from <strong>{connectingNode.label}</strong> — click a target node.
                </span>
                <button type="button" onClick={() => setConnectingFrom(null)}>
                  Cancel
                </button>
              </div>
            ) : null}
  
            {nodes.length === 0 ? (
              <div className="builder-canvas-empty">
                <h3>Empty canvas</h3>
                <p>Add components from the left sidebar to start building a pipeline.</p>
              </div>
            ) : null}
  
            <p className="builder-hint">
              Drag background to pan · Scroll to zoom · Drag nodes to move · Esc to deselect
            </p>
          </div>
        </section>

        <InspectorPanel
          node={selectedNode}
          def={selectedDef}
          incoming={incoming}
          outgoing={outgoing}
          nodeCount={nodes.length}
          edgeCount={edges.length}
          onLabelChange={updateSelectedLabel}
          onSelectNode={setSelectedId}
          onRemoveEdge={removeEdge}
          onFocusNode={focusSelected}
          onDuplicateNode={duplicateSelected}
          onDeleteNode={() => {
            if (selectedNode) removeNodeById(selectedNode.id)
          }}
        />

        <WinnerResearchSidebar
          template={activeTemplate}
          research={activeResearch}
          collapsed={researchCollapsed}
          onToggle={() => setResearchCollapsed((collapsed) => !collapsed)}
        />
      </div>

      <BuilderTemplates
        templates={builderTemplates}
        activeId={activeTemplateId}
        onSelect={loadTemplate}
      />
    </>
  )
}
