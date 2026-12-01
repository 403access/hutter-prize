import {
  BUILDER_MAX_ZOOM,
  BUILDER_MIN_ZOOM,
  BUILDER_NODE_HEIGHT,
  BUILDER_NODE_WIDTH,
  type BuilderNode,
  type Viewport,
} from '../data/builder'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Zoom around a point given in canvas-local pixels (e.g. the cursor). */
export function zoomAtPoint(viewport: Viewport, nextZoom: number, px: number, py: number): Viewport {
  const zoom = clamp(nextZoom, BUILDER_MIN_ZOOM, BUILDER_MAX_ZOOM)
  if (zoom === viewport.zoom) return viewport
  const ratio = zoom / viewport.zoom
  return {
    zoom,
    x: px - (px - viewport.x) * ratio,
    y: py - (py - viewport.y) * ratio,
  }
}

export interface NodeBounds {
  minX: number
  minY: number
  contentWidth: number
  contentHeight: number
}

export function nodeBounds(nodes: BuilderNode[]): NodeBounds | null {
  if (nodes.length === 0) return null
  const minX = Math.min(...nodes.map((node) => node.x))
  const minY = Math.min(...nodes.map((node) => node.y))
  const maxX = Math.max(...nodes.map((node) => node.x + BUILDER_NODE_WIDTH))
  const maxY = Math.max(...nodes.map((node) => node.y + BUILDER_NODE_HEIGHT))
  return {
    minX,
    minY,
    contentWidth: maxX - minX,
    contentHeight: maxY - minY,
  }
}

/** Viewport that centres and fits every node inside the canvas. */
export function fitNodesViewport(
  nodes: BuilderNode[],
  width: number,
  height: number,
  padding = 56,
): Viewport | null {
  if (width <= 0 || height <= 0) return null
  const bounds = nodeBounds(nodes)
  if (!bounds) return null

  const { minX, minY, contentWidth, contentHeight } = bounds
  if (contentWidth <= 0 || contentHeight <= 0) return null

  const zoom = clamp(
    Math.min(
      (width - padding * 2) / contentWidth,
      (height - padding * 2) / contentHeight,
    ),
    BUILDER_MIN_ZOOM,
    1.15,
  )

  return {
    zoom,
    x: (width - contentWidth * zoom) / 2 - minX * zoom,
    y: (height - contentHeight * zoom) / 2 - minY * zoom,
  }
}

/** Cubic Bézier between the output port of one node and the input port of another. */
export function edgePath(from: BuilderNode, to: BuilderNode): string {
  const x1 = from.x + BUILDER_NODE_WIDTH
  const y1 = from.y + BUILDER_NODE_HEIGHT / 2
  const x2 = to.x
  const y2 = to.y + BUILDER_NODE_HEIGHT / 2
  const curve = Math.max(40, Math.abs(x2 - x1) * 0.5)
  return `M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`
}

/**
 * Fit the graph when that remains readable; otherwise anchor it at the top-left
 * at a comfortable zoom so text stays legible and the user can pan from there.
 */
export function overviewViewport(
  nodes: BuilderNode[],
  width: number,
  height: number,
  minReadableZoom = 0.6,
  padding = 56,
): Viewport | null {
  const fit = fitNodesViewport(nodes, width, height, padding)
  if (!fit) return null
  if (fit.zoom >= minReadableZoom) return fit

  const bounds = nodeBounds(nodes)
  if (!bounds) return null
  const zoom = minReadableZoom
  return {
    zoom,
    x: padding - bounds.minX * zoom,
    y: (height - bounds.contentHeight * zoom) / 2 - bounds.minY * zoom,
  }
}
