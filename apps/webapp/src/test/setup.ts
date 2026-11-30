import '@testing-library/jest-dom/vitest'

// jsdom does not implement ResizeObserver, which Recharts' ResponsiveContainer uses.
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  ;(globalThis as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver =
    ResizeObserverMock
}
