export type StageGroup = 'input' | 'encode' | 'container' | 'decode' | 'qa'

export interface PipelineStage {
  id: string
  name: string
  module: string
  group: StageGroup
  description: string
  inputSizeMB: number
  outputSizeMB: number
  ramGB?: number
  cpuH?: number
  binaryMB?: number
  details: string[]
}

/** Pipeline stages with illustrative information-content sizes (final = archive). */
export const pipelineStages: PipelineStage[] = [
  {
    id: 'input',
    name: 'enwik9 raw data',
    module: 'input',
    group: 'input',
    description: 'MediaWiki-XML dump, 1,000,000,000 bytes, streamed in 4 MB chunks.',
    inputSizeMB: 1000,
    outputSizeMB: 1000,
    details: [
      'Highly redundant XML tags, timestamps, revisions, infoboxes and prose.',
      'SHA-256 reference hash anchored in the archive header.',
    ],
  },
  {
    id: 'pre',
    name: 'Pre-Processor',
    module: 'hp-pre',
    group: 'encode',
    description:
      'Splits XML/MediaWiki into homogeneous channels (metadata, AST, SPO graph, patches).',
    inputSizeMB: 1000,
    outputSizeMB: 860,
    ramGB: 2.5,
    cpuH: 8,
    details: [
      'Separates <title>/<id>/<timestamp>/<contributor> from article text.',
      'Builds a wikitext AST and extracts (Subject, Predicate, Object) triples.',
      'Writes non-canonical deviations to the exact-patch stream.',
    ],
  },
  {
    id: 'dsl',
    name: 'DSL Synthesizer',
    module: 'hp-dsl',
    group: 'encode',
    description: 'Synthesizes generator programs for regular structures (lists, tables, series).',
    inputSizeMB: 860,
    outputSizeMB: 740,
    ramGB: 1.0,
    cpuH: 4,
    details: [
      'Operators: OP_CONST_STR, OP_INC_INT, OP_MAP_LIST, OP_EMIT_TEMPLATE, OP_FALLBACK_PATCH.',
      'Emits only when sizeof(bytecode + residuals) < direct encoding.',
    ],
  },
  {
    id: 'mix',
    name: 'Neuro-Symbolic Mixer',
    module: 'hp-mix',
    group: 'encode',
    description: 'Graph priors + online SSM/RNN + context mixer + rANS entropy coder.',
    inputSizeMB: 740,
    outputSizeMB: 76,
    ramGB: 5.0,
    cpuH: 28,
    binaryMB: 2.5,
    details: [
      'Linear-time online sequence model (O(1)/step) with deterministic updates.',
      'No weight checkpoints: the decoder replays the same online updates.',
      '16/32-bit rANS coder writes the weighted probabilities to the archive.',
    ],
  },
  {
    id: 'archive',
    name: 'archive.hp',
    module: 'container',
    group: 'container',
    description: 'Self-contained archive: magic header, TOC, six streams, footer checksum.',
    inputSizeMB: 76,
    outputSizeMB: 76,
    details: [
      'Stream 0: symbol & graph table · Stream 1: DSL bytecode · Stream 2: meta & deltas.',
      'Stream 3: AST & markup · Stream 4: prose · Stream 5: exact patches.',
      'Target: < 70–80 MB (record reference: 100.42 MB incl. decoder).',
    ],
  },
  {
    id: 'decoder',
    name: 'Deterministic Decoder',
    module: 'decoder',
    group: 'decode',
    description: 'Synchronous replay + stream stitcher reconstructing enwik9 byte-for-byte.',
    inputSizeMB: 76,
    outputSizeMB: 1000,
    ramGB: 6.0,
    cpuH: 35,
    binaryMB: 2.5,
    details: [
      'Materializes symbol table, graph and DSL programs in bounded arenas.',
      'Replays the exact same deterministic online updates as the encoder.',
      'Applies the exact-patch stream to the canonical reconstruction.',
    ],
  },
  {
    id: 'qa',
    name: 'QA & Budget Gates',
    module: 'hp-qa',
    group: 'qa',
    description: 'Bit-exact verification and hard enforcement of all Hutter Prize limits.',
    inputSizeMB: 1000,
    outputSizeMB: 1000,
    details: [
      'SHA-256(decompressed) === SHA-256(enwik9).',
      'Automatic bisection isolates the first diverging byte/block.',
      'Pareto gate rejects changes that regress size-to-time/RAM.',
    ],
  },
]

export interface ComponentOption {
  id: string
  label: string
  deltaBpc: number
  ramGB: number
  cpuH: number
  sizeMB: number
  note: string
}

export interface ComponentSlot {
  id: string
  label: string
  description: string
  options: ComponentOption[]
}

export const componentSlots: ComponentSlot[] = [
  {
    id: 'symbolic',
    label: 'Symbolic layer',
    description: 'Structural / knowledge extraction ahead of the statistical model.',
    options: [
      {
        id: 'none',
        label: 'None (pure statistical)',
        deltaBpc: 0,
        ramGB: 0,
        cpuH: 0,
        sizeMB: 0,
        note: 'Reference: cmix-style context mixing only.',
      },
      {
        id: 'graph',
        label: 'SPO knowledge graph',
        deltaBpc: -0.05,
        ramGB: 1.5,
        cpuH: 6,
        sizeMB: 0.2,
        note: 'Facts stored once; prose coded as residual against generated form.',
      },
      {
        id: 'dsl',
        label: 'DSL generators',
        deltaBpc: -0.04,
        ramGB: 1.0,
        cpuH: 4,
        sizeMB: 0.2,
        note: 'Compact programs for lists, tables and series.',
      },
      {
        id: 'graph+dsl',
        label: 'SPO graph + DSL',
        deltaBpc: -0.11,
        ramGB: 2.5,
        cpuH: 9,
        sizeMB: 0.4,
        note: 'Full neuro-symbolic front-end (proposed design).',
      },
    ],
  },
  {
    id: 'seqmodel',
    label: 'Sequence model',
    description: 'Online model for long-range semantic context on free prose.',
    options: [
      {
        id: 'rnn',
        label: 'Byte-level RNN (LSTM)',
        deltaBpc: -0.02,
        ramGB: 0.5,
        cpuH: 5,
        sizeMB: 1.5,
        note: 'Small, CPU-friendly; O(1)/step.',
      },
      {
        id: 'ssm',
        label: 'State Space Model (Mamba)',
        deltaBpc: -0.04,
        ramGB: 0.8,
        cpuH: 4,
        sizeMB: 2.0,
        note: 'Linear-time SSM, strong long-range context.',
      },
      {
        id: 'rwkv',
        label: 'RWKV',
        deltaBpc: -0.04,
        ramGB: 0.9,
        cpuH: 5,
        sizeMB: 2.5,
        note: 'Linear-attention RNN hybrid.',
      },
      {
        id: 'blt',
        label: 'Byte-Latent Transformer',
        deltaBpc: -0.05,
        ramGB: 1.5,
        cpuH: 14,
        sizeMB: 3.0,
        note: 'Better bpc, heavier CPU — riskier under the 50 h limit.',
      },
      {
        id: 'none',
        label: 'None (statistical only)',
        deltaBpc: 0,
        ramGB: 0,
        cpuH: 0,
        sizeMB: 0,
        note: 'Relies on context models alone.',
      },
    ],
  },
  {
    id: 'contextmodel',
    label: 'Context model',
    description: 'Statistical context modeling behind the mixer.',
    options: [
      {
        id: 'ppm',
        label: 'Order-N / PPM',
        deltaBpc: 0,
        ramGB: 1.5,
        cpuH: 3,
        sizeMB: 0.1,
        note: 'Reference: cmix-style order-N contexts.',
      },
      {
        id: 'ctw',
        label: 'Context Tree Weighting',
        deltaBpc: -0.01,
        ramGB: 1.0,
        cpuH: 4,
        sizeMB: 0.1,
        note: 'Bayesian mixture over all orders.',
      },
      {
        id: 'lz',
        label: 'LZ dictionary',
        deltaBpc: 0.04,
        ramGB: 2.0,
        cpuH: 2,
        sizeMB: 0.1,
        note: 'Fast but worse on text.',
      },
      {
        id: 'ppm+ctw',
        label: 'Order-N + CTW',
        deltaBpc: -0.015,
        ramGB: 2.0,
        cpuH: 6,
        sizeMB: 0.2,
        note: 'Combined contexts (proposed design).',
      },
    ],
  },
  {
    id: 'mixer',
    label: 'Context mixer',
    description: 'How signal sources are combined into one probability distribution.',
    options: [
      {
        id: 'logistic',
        label: 'Logistic mixing',
        deltaBpc: 0,
        ramGB: 0.2,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'cmix-style logistic weighting (reference).',
      },
      {
        id: 'linear',
        label: 'Linear mixing',
        deltaBpc: 0.02,
        ramGB: 0.1,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'Simpler, slightly worse.',
      },
      {
        id: 'neural',
        label: 'Neural mixer',
        deltaBpc: -0.01,
        ramGB: 0.3,
        cpuH: 2,
        sizeMB: 0.2,
        note: 'Small learned combination weights.',
      },
      {
        id: 'gated',
        label: 'Gated mixing',
        deltaBpc: -0.02,
        ramGB: 0.4,
        cpuH: 2,
        sizeMB: 0.3,
        note: 'Gated weighting per source (proposed design).',
      },
    ],
  },
  {
    id: 'coder',
    label: 'Entropy coder',
    description: 'Codes the mixed distribution into the bit stream.',
    options: [
      {
        id: 'arithmetic',
        label: 'Arithmetic coder',
        deltaBpc: 0,
        ramGB: 0.1,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'Reference; near-optimal.',
      },
      {
        id: 'rans',
        label: 'rANS',
        deltaBpc: -0.004,
        ramGB: 0.1,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'Range asymmetric numeral system (proposed design).',
      },
      {
        id: 'range',
        label: 'Range coder',
        deltaBpc: -0.001,
        ramGB: 0.1,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'Fast variant of arithmetic coding.',
      },
      {
        id: 'tans',
        label: 'tANS',
        deltaBpc: -0.003,
        ramGB: 0.1,
        cpuH: 1,
        sizeMB: 0.1,
        note: 'Table-driven ANS.',
      },
    ],
  },
]

export interface ScenarioPreset {
  id: string
  label: string
  description: string
  selection: Record<string, string>
}

export const scenarioPresets: ScenarioPreset[] = [
  {
    id: 'statistical',
    label: 'Statistical baseline',
    description: 'cmix-like context mixing (reference ≈ the 0.803 bpc record).',
    selection: {
      symbolic: 'none',
      seqmodel: 'none',
      contextmodel: 'ppm',
      mixer: 'logistic',
      coder: 'arithmetic',
    },
  },
  {
    id: 'proposed',
    label: 'Neuro-symbolic (proposed)',
    description: 'The full three-layer pipeline targeting < 70–80 MB.',
    selection: {
      symbolic: 'graph+dsl',
      seqmodel: 'ssm',
      contextmodel: 'ppm+ctw',
      mixer: 'gated',
      coder: 'rans',
    },
  },
  {
    id: 'heavy-dsl',
    label: 'Heavy program synthesis',
    description: 'Aggressive DSL + graph + SSM for maximum structural compression.',
    selection: {
      symbolic: 'graph+dsl',
      seqmodel: 'ssm',
      contextmodel: 'ctw',
      mixer: 'neural',
      coder: 'rans',
    },
  },
  {
    id: 'aggressive',
    label: 'Aggressive (BLT + gated)',
    description: 'Byte-Latent Transformer + gated mixing — best bpc, riskier CPU.',
    selection: {
      symbolic: 'graph+dsl',
      seqmodel: 'blt',
      contextmodel: 'ppm+ctw',
      mixer: 'gated',
      coder: 'rans',
    },
  },
]

export const RECORD_BYTES = 100_424_672
export const ONE_PERCENT_BYTES = 99_420_425
export const CORPUS_BYTES = 1_000_000_000
/** Full-precision bits-per-byte of the official record (0.803397376). */
export const REFERENCE_BPC = (RECORD_BYTES * 8) / CORPUS_BYTES
