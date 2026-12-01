import { hutterData } from './hutterPrize'

export type BuilderCategoryId = 'input' | 'preprocess' | 'model' | 'coding' | 'container' | 'qa'

export interface BuilderCategory {
  id: BuilderCategoryId
  label: string
  shortLabel: string
  description: string
}

export interface BuilderComponentDef {
  id: string
  name: string
  module: string
  category: BuilderCategoryId
  glyph: string
  description: string
  tags: string[]
  ramGB: number
  cpuH: number
  outputMB: number
  details: string[]
}

export interface BuilderNode {
  id: string
  defId: string
  label: string
  x: number
  y: number
}

export interface BuilderEdge {
  id: string
  from: string
  to: string
}

export interface Viewport {
  x: number
  y: number
  zoom: number
}

export const BUILDER_GRID = 24
export const BUILDER_NODE_WIDTH = 220
export const BUILDER_NODE_HEIGHT = 112
export const BUILDER_MIN_ZOOM = 0.25
export const BUILDER_MAX_ZOOM = 2.5
export const BUILDER_DND_MIME = 'application/x-hutter-builder-component'

export const builderCategories: BuilderCategory[] = [
  {
    id: 'input',
    label: 'Input & Parsing',
    shortLabel: 'Input',
    description: 'Corpus sources and streaming tokenizers.',
  },
  {
    id: 'preprocess',
    label: 'Structure & Preprocessing',
    shortLabel: 'Structure',
    description: 'Decompose the dump into homogeneous channels.',
  },
  {
    id: 'model',
    label: 'Prediction Models',
    shortLabel: 'Models',
    description: 'Symbolic, statistical and neural predictors.',
  },
  {
    id: 'coding',
    label: 'Entropy Coding',
    shortLabel: 'Coding',
    description: 'Turn mixed probabilities into a bit stream.',
  },
  {
    id: 'container',
    label: 'Container & Decoder',
    shortLabel: 'Container',
    description: 'Archive layout and deterministic replay.',
  },
  {
    id: 'qa',
    label: 'QA & Gates',
    shortLabel: 'QA',
    description: 'Bit-exact verification and hard limits.',
  },
]

export const builderCategoryMap: Record<BuilderCategoryId, BuilderCategory> = builderCategories.reduce(
  (acc, category) => {
    acc[category.id] = category
    return acc
  },
  {} as Record<BuilderCategoryId, BuilderCategory>,
)

export const builderComponents: BuilderComponentDef[] = [
  {
    id: 'enwik9-raw',
    name: 'enwik9 raw corpus',
    module: 'input',
    category: 'input',
    glyph: 'EN',
    description: 'Frozen 1 GB 2006 Wikipedia XML dump, streamed in 4 MB chunks.',
    tags: ['corpus', 'source', 'xml', 'enwik9'],
    ramGB: 0.1,
    cpuH: 0,
    outputMB: 1000,
    details: [
      'Highly redundant XML, timestamps, revisions, infoboxes and prose.',
      'SHA-256 reference hash is anchored in the archive header.',
      'Read once, sequentially — the contest forbids network access.',
    ],
  },
  {
    id: 'xml-lexer',
    name: 'MediaWiki XML lexer',
    module: 'hp-pre::xml',
    category: 'input',
    glyph: 'LX',
    description: 'Streaming tokenizer for pages, revisions, titles, ids and timestamps.',
    tags: ['xml', 'lexer', 'tokens', 'streaming'],
    ramGB: 0.4,
    cpuH: 1,
    outputMB: 1000,
    details: [
      'Zero-copy token spans over a bounded 4 MB read window.',
      'Separates metadata fields from article text before AST construction.',
    ],
  },
  {
    id: 'wikitext-ast',
    name: 'Wikitext AST builder',
    module: 'hp-pre::ast',
    category: 'preprocess',
    glyph: 'AST',
    description: 'Typed AST for templates, links, headings, lists and tables.',
    tags: ['ast', 'wikitext', 'templates', 'markup'],
    ramGB: 1.2,
    cpuH: 3,
    outputMB: 640,
    details: [
      'Normalizes equivalent markup into a canonical tree form.',
      'Preserves source offsets so non-canonical details stay patchable.',
      'Feeds AST context to the mixer as a symbolic prior.',
    ],
  },
  {
    id: 'spo-graph',
    name: 'SPO knowledge graph',
    module: 'hp-pre::graph',
    category: 'preprocess',
    glyph: 'SPO',
    description: 'Extracts (subject, predicate, object) triples; stores each fact once.',
    tags: ['graph', 'facts', 'knowledge', 'triples'],
    ramGB: 1.5,
    cpuH: 4,
    outputMB: 90,
    details: [
      'Facts are interned and referenced by id from prose residuals.',
      'Graph priors give the mixer long-range semantic context.',
      'Bounded arenas keep the decoder under the 10 GB RAM limit.',
    ],
  },
  {
    id: 'patch-stream',
    name: 'Exact patch stream',
    module: 'hp-pre::patch',
    category: 'preprocess',
    glyph: 'PAT',
    description: 'Non-canonical deviations, replayed to recover the input byte-for-byte.',
    tags: ['patches', 'residual', 'exact', 'lossless'],
    ramGB: 0.3,
    cpuH: 1,
    outputMB: 70,
    details: [
      'Only deviations from the canonical reconstruction are stored.',
      'Applied last, so decoding is a byte-exact inverse of encoding.',
    ],
  },
  {
    id: 'channel-splitter',
    name: 'Channel splitter',
    module: 'hp-pre::channels',
    category: 'preprocess',
    glyph: 'CH',
    description: 'Splits the dump into homogeneous metadata, AST, graph and patch channels.',
    tags: ['channels', 'decompose', 'pipeline', 'separation'],
    ramGB: 2.5,
    cpuH: 8,
    outputMB: 860,
    details: [
      'Homogeneous channels let each model see cleaner statistics.',
      'Channel sizes and byte ranges are recorded for the container TOC.',
      'Decoder runs the same splitter over reconstructed channels.',
    ],
  },
  {
    id: 'dsl-synth',
    name: 'DSL synthesizer',
    module: 'hp-dsl::synth',
    category: 'preprocess',
    glyph: 'DSL',
    description: 'Synthesizes generator bytecode for lists, tables and coordinate series.',
    tags: ['dsl', 'program synthesis', 'bytecode', 'patterns'],
    ramGB: 1,
    cpuH: 4,
    outputMB: 740,
    details: [
      'Ops: OP_CONST_STR, OP_INC_INT, OP_MAP_LIST, OP_EMIT_TEMPLATE, OP_FALLBACK_PATCH.',
      'Emits a program only when bytecode + residuals beats a direct encoding.',
      'Programs are deterministic and replayed by a small bytecode VM.',
    ],
  },
  {
    id: 'context-mixer',
    name: 'Context mixer',
    module: 'hp-mix::mixer',
    category: 'model',
    glyph: 'MX',
    description: 'Combines every predictor into one calibrated probability per bit.',
    tags: ['mixer', 'logistic', 'probability', 'ensemble'],
    ramGB: 0.3,
    cpuH: 2,
    outputMB: 76,
    details: [
      'Logistic mixing weights adapt online with deterministic integer updates.',
      'No model checkpoints: the decoder replays the exact same weights.',
      'Output is a 12-bit probability handed to the entropy coder.',
    ],
  },
  {
    id: 'lz-match',
    name: 'LZ match model',
    module: 'hp-model::match',
    category: 'model',
    glyph: 'LZ',
    description: 'Long-range match predictor for repeated passages and boilerplate.',
    tags: ['lz', 'match', 'long-range', 'dictionary'],
    ramGB: 2,
    cpuH: 2,
    outputMB: 76,
    details: [
      'Keeps a rolling history window and predicts the next byte after the longest match.',
      'Match length and distance feed the mixer as confidence signals.',
    ],
  },
  {
    id: 'sse-apm',
    name: 'SSE / APM calibrator',
    module: 'hp-model::sse',
    category: 'model',
    glyph: 'SSE',
    description: 'Refines the mixer output with context-specific probability maps.',
    tags: ['sse', 'apm', 'calibration', 'secondary estimation'],
    ramGB: 0.2,
    cpuH: 2,
    outputMB: 76,
    details: [
      'Secondary symbol estimation corrects systematic mixer bias.',
      'Adaptive probability maps are indexed by match state and context.',
    ],
  },
  {
    id: 'byte-rnn',
    name: 'Byte-level RNN',
    module: 'hp-model::rnn',
    category: 'model',
    glyph: 'RNN',
    description: 'Small online LSTM with O(1) per-byte cost and deterministic updates.',
    tags: ['rnn', 'lstm', 'online', 'neural'],
    ramGB: 0.5,
    cpuH: 5,
    outputMB: 76,
    details: [
      'Runs on a single CPU core with fixed-size integer weights.',
      'State is never stored; it is replayed identically during decoding.',
    ],
  },
  {
    id: 'ssm',
    name: 'State-space model',
    module: 'hp-model::ssm',
    category: 'model',
    glyph: 'SSM',
    description: 'Linear-time sequence model for long-range semantic context.',
    tags: ['ssm', 'mamba', 'sequence', 'long-range'],
    ramGB: 0.8,
    cpuH: 4,
    outputMB: 76,
    details: [
      'Linear recurrence keeps memory bounded as context grows.',
      'Strong on prose spans that exceed the match model window.',
    ],
  },
  {
    id: 'ctw',
    name: 'Context tree weighting',
    module: 'hp-model::ctw',
    category: 'model',
    glyph: 'CTW',
    description: 'Bayesian mixture over all context orders, with no explicit model selection.',
    tags: ['ctw', 'bayesian', 'context', 'tree'],
    ramGB: 1,
    cpuH: 4,
    outputMB: 76,
    details: [
      'Mixes every context order with a switching prior.',
      'Complements order-N / PPM statistics on structured text.',
    ],
  },
  {
    id: 'range-coder',
    name: 'Range coder',
    module: 'hp-mix::range',
    category: 'coding',
    glyph: 'RC',
    description: 'Arithmetic range coder with 16-bit renormalization.',
    tags: ['range', 'arithmetic', 'entropy', 'coding'],
    ramGB: 0.1,
    cpuH: 1,
    outputMB: 76,
    details: [
      'Near-optimal for the mixer probabilities, with a tiny state.',
      'Carry handling is branch-predictable and deterministic.',
    ],
  },
  {
    id: 'rans-coder',
    name: 'rANS coder',
    module: 'hp-mix::rans',
    category: 'coding',
    glyph: 'rANS',
    description: 'Range asymmetric numeral system — near-optimal and fast.',
    tags: ['rans', 'ans', 'entropy', 'coding'],
    ramGB: 0.1,
    cpuH: 1,
    outputMB: 76,
    details: [
      'Static frequency tables are emitted once per stream.',
      'Encoding is an exact inverse of the decoding state machine.',
    ],
  },
  {
    id: 'tans-coder',
    name: 'tANS coder',
    module: 'hp-mix::tans',
    category: 'coding',
    glyph: 'tANS',
    description: 'Table-driven ANS with a small, cache-friendly decode table.',
    tags: ['tans', 'ans', 'table', 'entropy'],
    ramGB: 0.1,
    cpuH: 1,
    outputMB: 76,
    details: [
      'Trades a small table for branch-free decoding.',
      'Useful when decode speed matters more than the last fraction of a percent.',
    ],
  },
  {
    id: 'archive-container',
    name: 'archive.hp container',
    module: 'hp-core::archive',
    category: 'container',
    glyph: 'HP',
    description: 'Self-contained archive: magic header, TOC, six streams and footer checksum.',
    tags: ['container', 'archive', 'streams', 'format'],
    ramGB: 0.1,
    cpuH: 0,
    outputMB: 76,
    details: [
      'Stream 0: symbol & graph table · Stream 1: DSL bytecode · Stream 2: meta & deltas.',
      'Stream 3: AST & markup · Stream 4: prose · Stream 5: exact patches.',
      'Target: < 70–80 MB (record reference: 100.42 MB incl. decoder).',
    ],
  },
  {
    id: 'stream-toc',
    name: 'Stream table of contents',
    module: 'hp-core::toc',
    category: 'container',
    glyph: 'TOC',
    description: 'Byte ranges and lengths for every stream in the archive.',
    tags: ['toc', 'index', 'offsets', 'manifest'],
    ramGB: 0.05,
    cpuH: 0,
    outputMB: 0.1,
    details: [
      'Allows the decoder to mount streams lazily and in bounded memory.',
      'A compact delta encoding keeps the directory under a few kilobytes.',
    ],
  },
  {
    id: 'decoder',
    name: 'Deterministic decoder',
    module: 'hp-pipeline::decode',
    category: 'container',
    glyph: 'DEC',
    description: 'Replays the exact online updates and stitches streams byte-for-byte.',
    tags: ['decoder', 'replay', 'mirror', 'deterministic'],
    ramGB: 6,
    cpuH: 35,
    outputMB: 1000,
    details: [
      'Materializes the symbol table, graph and DSL programs in bounded arenas.',
      'Replays the same deterministic updates as the encoder.',
      'Applies the patch stream to recover the original enwik9 bytes.',
    ],
  },
  {
    id: 'roundtrip-verifier',
    name: 'Round-trip verifier',
    module: 'hp-qa::roundtrip',
    category: 'qa',
    glyph: 'QA',
    description: 'Asserts SHA-256(decompressed) === SHA-256(enwik9).',
    tags: ['sha256', 'verify', 'roundtrip', 'bit-exact'],
    ramGB: 0.1,
    cpuH: 1,
    outputMB: 1000,
    details: [
      'Blocks release on any single-bit divergence.',
      'Runs the decoder in the same budget envelope as the final submission.',
    ],
  },
  {
    id: 'bisection',
    name: 'First-divergence bisection',
    module: 'hp-qa::bisect',
    category: 'qa',
    glyph: 'BIS',
    description: 'Binary search isolates the first differing byte or block.',
    tags: ['debug', 'bisect', 'deterministic', 'diagnostics'],
    ramGB: 0.2,
    cpuH: 2,
    outputMB: 1000,
    details: [
      'Narrows a failed round-trip to the first bad block in O(log n) runs.',
      'Emits the encoder/decoder context window at the divergence point.',
    ],
  },
  {
    id: 'budget-gate',
    name: 'Budget gate',
    module: 'hp-qa::budget',
    category: 'qa',
    glyph: 'GATE',
    description: 'Rejects changes that breach RAM, CPU, HDD or archive-size limits.',
    tags: ['budget', 'pareto', 'limits', 'gate'],
    ramGB: 0.05,
    cpuH: 0.5,
    outputMB: 0.01,
    details: [
      'Hard limits: ≤ 50 h CPU, < 10 GB RAM, < 100 GB HDD, single core, no GPU.',
      'Pareto gate rejects changes that regress size-to-time or size-to-RAM.',
    ],
  },
  {
    id: 'fuzzer',
    name: 'Differential fuzzer',
    module: 'hp-qa::fuzz',
    category: 'qa',
    glyph: 'FUZZ',
    description: 'Randomized inputs compare the pipeline against a reference implementation.',
    tags: ['fuzz', 'differential', 'safety', 'robustness'],
    ramGB: 0.3,
    cpuH: 8,
    outputMB: 0.01,
    details: [
      'Covers malformed XML, pathological templates and deep nesting.',
      'Any mismatch fails the build with a minimized reproducer.',
    ],
  },
]

export const builderComponentMap: Record<string, BuilderComponentDef> = builderComponents.reduce(
  (acc, component) => {
    acc[component.id] = component
    return acc
  },
  {} as Record<string, BuilderComponentDef>,
)

/** Reference pipeline loaded onto the canvas on first open. */
export const initialBuilderNodes: BuilderNode[] = [
  { id: 'raw', defId: 'enwik9-raw', label: 'enwik9 raw corpus', x: 0, y: 0 },
  { id: 'pre', defId: 'channel-splitter', label: 'Channel splitter', x: 290, y: 0 },
  { id: 'dsl', defId: 'dsl-synth', label: 'DSL synthesizer', x: 580, y: 0 },
  { id: 'mix', defId: 'context-mixer', label: 'Context mixer', x: 870, y: 0 },
  { id: 'archive', defId: 'archive-container', label: 'archive.hp container', x: 1160, y: 0 },
  { id: 'decoder', defId: 'decoder', label: 'Deterministic decoder', x: 1450, y: 0 },
  { id: 'qa', defId: 'roundtrip-verifier', label: 'Round-trip verifier', x: 1450, y: 220 },
]

export const initialBuilderEdges: BuilderEdge[] = [
  { id: 'edge-raw-pre', from: 'raw', to: 'pre' },
  { id: 'edge-pre-dsl', from: 'pre', to: 'dsl' },
  { id: 'edge-dsl-mix', from: 'dsl', to: 'mix' },
  { id: 'edge-mix-archive', from: 'mix', to: 'archive' },
  { id: 'edge-archive-decoder', from: 'archive', to: 'decoder' },
  { id: 'edge-decoder-qa', from: 'decoder', to: 'qa' },
]

export interface BuilderTemplate {
  id: string
  kind: 'custom' | 'winner'
  name: string
  subtitle: string
  rank?: number
  author?: string
  date?: string
  program?: string
  totalBytes?: number
  bpc?: number
  compressionFactor?: number
  nodes: BuilderNode[]
  edges: BuilderEdge[]
}

interface WinnerGraphSpec {
  preprocess?: string
  predictors: string[]
  calibrator?: string
  mixer: string
  coder: string
}

/**
 * Compact four-column winner layout:
 *   source → predictors → mixer/calibrator/coder → archive/decoder/verifier.
 * This keeps a representative architecture visible in the canvas at once.
 */
function buildWinnerGraph(
  prefix: string,
  spec: WinnerGraphSpec,
): { nodes: BuilderNode[]; edges: BuilderEdge[] } {
  const nodes: BuilderNode[] = []
  const edges: BuilderEdge[] = []

  const addNode = (key: string, defId: string, x: number, y: number) => {
    const id = `${prefix}-${key}`
    nodes.push({
      id,
      defId,
      label: builderComponentMap[defId]?.name ?? defId,
      x,
      y,
    })
    return id
  }

  const link = (from: string, to: string) => {
    edges.push({ id: `${prefix}-edge-${edges.length + 1}`, from, to })
  }

  const raw = addNode('raw', 'enwik9-raw', 0, spec.preprocess ? 0 : 150)
  let source = raw

  if (spec.preprocess) {
    const pre = addNode('pre', spec.preprocess, 0, 190)
    link(raw, pre)
    source = pre
  }

  const count = spec.predictors.length
  const predictorIds = spec.predictors.map((defId, index) => {
    const y = 150 + (index - (count - 1) / 2) * 150
    const id = addNode(`p${index + 1}`, defId, 280, y)
    link(source, id)
    return id
  })

  const mixer = addNode('mixer', spec.mixer, 560, spec.calibrator ? 20 : 110)
  predictorIds.forEach((id) => link(id, mixer))

  let signal = mixer
  if (spec.calibrator) {
    signal = addNode('sse', spec.calibrator, 560, 160)
    link(mixer, signal)
  }

  const coder = addNode('coder', spec.coder, 560, spec.calibrator ? 300 : 250)
  link(signal, coder)

  const archive = addNode('archive', 'archive-container', 840, 0)
  const decoder = addNode('decoder', 'decoder', 840, 150)
  const verifier = addNode('verify', 'roundtrip-verifier', 840, 300)

  link(coder, archive)
  link(archive, decoder)
  link(decoder, verifier)

  return { nodes, edges }
}

const WINNER_ARCHITECTURES: Record<string, WinnerGraphSpec> = {
  'fx2-cmix-T': {
    predictors: ['lz-match', 'ctw', 'byte-rnn'],
    calibrator: 'sse-apm',
    mixer: 'context-mixer',
    coder: 'rans-coder',
  },
  'cmix-obias': {
    predictors: ['lz-match', 'ctw'],
    calibrator: 'sse-apm',
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
  'cmix-lex': {
    preprocess: 'xml-lexer',
    predictors: ['lz-match', 'ctw'],
    calibrator: 'sse-apm',
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
  'fx2-cmix': {
    predictors: ['lz-match', 'ctw'],
    calibrator: 'sse-apm',
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
  'fx-cmix': {
    predictors: ['lz-match', 'ctw'],
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
  'fast cmix': {
    predictors: ['lz-match', 'ctw'],
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
  starlit: {
    preprocess: 'xml-lexer',
    predictors: ['lz-match', 'ctw'],
    mixer: 'context-mixer',
    coder: 'range-coder',
  },
}

const DEFAULT_WINNER_ARCHITECTURE: WinnerGraphSpec = {
  predictors: ['lz-match', 'ctw'],
  mixer: 'context-mixer',
  coder: 'range-coder',
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const customBuilderTemplate: BuilderTemplate = {
  id: 'custom',
  kind: 'custom',
  name: 'Our custom pipeline',
  subtitle: 'Neuro-symbolic design',
  nodes: initialBuilderNodes,
  edges: initialBuilderEdges,
}

/** Our custom template first, then every awarded record newest → oldest. */
export const builderTemplates: BuilderTemplate[] = [
  customBuilderTemplate,
  ...hutterData.enwik9Records
    .filter((record) => record.status !== 'pre-prize baseline')
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((record, index) => {
      const slug = slugify(record.program)
      const graph = buildWinnerGraph(
        `tpl-${slug}`,
        WINNER_ARCHITECTURES[record.program] ?? DEFAULT_WINNER_ARCHITECTURE,
      )
      return {
        id: `winner-${slug}`,
        kind: 'winner' as const,
        name: record.program,
        subtitle: record.author,
        rank: index + 1,
        author: record.author,
        date: record.date,
        program: record.program,
        totalBytes: record.totalBytes,
        bpc: record.bpc,
        compressionFactor: record.compressionFactor,
        nodes: graph.nodes,
        edges: graph.edges,
      }
    }),
]

export function matchesComponentQuery(def: BuilderComponentDef, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  const haystack = [def.name, def.module, def.category, def.description, ...def.tags]
    .join(' ')
    .toLowerCase()
  return needle.split(/\s+/).every((term) => haystack.includes(term))
}
