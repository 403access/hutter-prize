export type TaskStatus = 'planned' | 'in-progress' | 'done'

export interface Topic {
  id: string
  module: string
  phase: number
  milestone: string
  title: string
  purpose: string
  budget?: string
  taskIds: string[]
}

export interface Task {
  id: string
  topicId: string
  phase: number
  title: string
  status: TaskStatus
  dependsOn: string[]
  enables: string[]
  summary: string
}

export const topics: Topic[] = [
  {
    id: '00-foundations',
    module: 'hp-core',
    phase: 0,
    milestone: 'M0 — Foundations',
    title: 'Foundations & Deterministic Core',
    purpose:
      'Establish the byte-exact, deterministic substrate (arenas, I/O, binary formats, codecs, reference harness) every other stage relies on.',
    budget: 'Build-time; shared encoder/decoder',
    taskIds: ['00-01', '00-02', '00-03', '00-04'],
  },
  {
    id: '01-preprocessor',
    module: 'hp-pre',
    phase: 1,
    milestone: 'M1 — Structural parse',
    title: 'Pre-Processor',
    purpose:
      'Break the MediaWiki-XML dump into homogeneous channels (metadata, AST, SPO graph, patches) to lower entropy before any statistical model runs.',
    budget: '≤ 2.5 GB RAM · ~6–10 h CPU',
    taskIds: ['01-01', '01-02', '01-03', '01-04'],
  },
  {
    id: '02-dsl-synthesizer',
    module: 'hp-dsl',
    phase: 2,
    milestone: 'M2 — Program synthesis',
    title: 'DSL Synthesizer',
    purpose:
      'Encapsulate regular structures (lists, tables, series) into compact generator programs, emitted only when they save space.',
    budget: '≤ 1.0 GB RAM · ~3–5 h CPU · ~0.2 MB code',
    taskIds: ['02-01', '02-02', '02-03'],
  },
  {
    id: '03-neuro-symbolic-mixer',
    module: 'hp-mix',
    phase: 3,
    milestone: 'M3 — Core coder',
    title: 'Neuro-Symbolic Mixer',
    purpose:
      'Combine graph priors, a compact online sequence model and a context mixer, then code the result with rANS.',
    budget: '≤ 5.0 GB RAM · ~25–30 h CPU · ~1.5–3.0 MB model',
    taskIds: ['03-01', '03-02', '03-03', '03-04'],
  },
  {
    id: '04-container-decoder',
    module: 'hp-core + decoder',
    phase: 4,
    milestone: 'M4 — Container & decode',
    title: 'Container & Deterministic Decoder',
    purpose:
      'Package the archive and mirror the encoder bit-for-bit; the decoder binary is the only artifact whose size counts into the score.',
    budget: '≤ 6.0 GB RAM · ≤ 35 h CPU · ≤ 2.5 MB binary',
    taskIds: ['04-01', '04-02', '04-03'],
  },
  {
    id: '05-qa-gatekeeping',
    module: 'hp-qa',
    phase: 5,
    milestone: 'M5 — QA gates',
    title: 'QA, Verification & Budget Gatekeeping',
    purpose:
      'Prove bit-exact correctness, isolate the first diverging byte, and enforce every Hutter Prize budget as a hard CI gate.',
    budget: 'Dev/CI only — never shipped',
    taskIds: ['05-01', '05-02', '05-03'],
  },
  {
    id: '06-cli-operations',
    module: 'hp-cli',
    phase: 6,
    milestone: 'M6 — Ship',
    title: 'CLI & Operations',
    purpose:
      'Make the system runnable end-to-end, benchmarkable with a fast loop, and shippable as a slim deterministic decoder binary.',
    budget: 'Release artifact ≤ 2.5 MB',
    taskIds: ['06-01', '06-02', '06-03'],
  },
]

export const tasks: Task[] = [
  {
    id: '00-01',
    topicId: '00-foundations',
    phase: 0,
    title: 'Repository, toolchain & deterministic build',
    status: 'planned',
    dependsOn: [],
    enables: ['00-02', '00-03'],
    summary: 'Monorepo + reproducible, bit-identical toolchain and CI.',
  },
  {
    id: '00-02',
    topicId: '00-foundations',
    phase: 0,
    title: 'Arena allocator & deterministic I/O',
    status: 'planned',
    dependsOn: ['00-01'],
    enables: ['01-01', '03-04'],
    summary: 'Bounded arenas and deterministic bit/byte streams (VarInt, fixed-endian).',
  },
  {
    id: '00-03',
    topicId: '00-foundations',
    phase: 0,
    title: 'Binary formats & codecs',
    status: 'planned',
    dependsOn: ['00-02'],
    enables: ['01-03', '02-02', '04-01'],
    summary: '.hpir / .hpdsl / .hp containers, VarInt and checksums.',
  },
  {
    id: '00-04',
    topicId: '00-foundations',
    phase: 0,
    title: 'Corpus acquisition & reference harness',
    status: 'planned',
    dependsOn: ['00-01'],
    enables: ['01-01', '05-01', '06-02'],
    summary: 'Fetch enwik9/enwik8 + SHA-256 roundtrip scaffolding.',
  },
  {
    id: '01-01',
    topicId: '01-preprocessor',
    phase: 1,
    title: 'Streaming XML/MediaWiki lexer',
    status: 'planned',
    dependsOn: ['00-02', '00-04'],
    enables: ['01-02'],
    summary: 'Zero-copy split of the dump into typed channel events.',
  },
  {
    id: '01-02',
    topicId: '01-preprocessor',
    phase: 1,
    title: 'Wikitext AST builder',
    status: 'planned',
    dependsOn: ['01-01'],
    enables: ['01-03', '02-01'],
    summary: 'Typed AST for templates, links, headings, tables and facts.',
  },
  {
    id: '01-03',
    topicId: '01-preprocessor',
    phase: 1,
    title: 'SPO knowledge-graph extractor',
    status: 'planned',
    dependsOn: ['01-02'],
    enables: ['03-01', '05-03'],
    summary: '(Subject, Predicate, Object) triples + string interning.',
  },
  {
    id: '01-04',
    topicId: '01-preprocessor',
    phase: 1,
    title: 'Canonical normalization & exact patches',
    status: 'planned',
    dependsOn: ['01-02', '01-03'],
    enables: ['02-01', '04-03'],
    summary: 'Canonical form + residual patch stream for byte-exact reconstruction.',
  },
  {
    id: '02-01',
    topicId: '02-dsl-synthesizer',
    phase: 2,
    title: 'Regular-pattern miner',
    status: 'planned',
    dependsOn: ['01-02', '01-04'],
    enables: ['02-03'],
    summary: 'Detect lists, tables, series and repeated template blocks.',
  },
  {
    id: '02-02',
    topicId: '02-dsl-synthesizer',
    phase: 2,
    title: 'DSL bytecode VM',
    status: 'planned',
    dependsOn: ['00-03'],
    enables: ['02-03', '04-02'],
    summary: 'Deterministic bounded VM: OP_CONST_STR, OP_INC_INT, OP_EMIT_TEMPLATE, …',
  },
  {
    id: '02-03',
    topicId: '02-dsl-synthesizer',
    phase: 2,
    title: 'Cost model & emission decision',
    status: 'planned',
    dependsOn: ['02-01', '02-02'],
    enables: ['04-01'],
    summary: 'Emit a generator only if bytecode + residuals < direct encoding.',
  },
  {
    id: '03-01',
    topicId: '03-neuro-symbolic-mixer',
    phase: 3,
    title: 'Symbolic graph-prior predictor',
    status: 'planned',
    dependsOn: ['01-03'],
    enables: ['03-03'],
    summary: 'Fact-conditioned probability priors from the SPO graph + AST context.',
  },
  {
    id: '03-02',
    topicId: '03-neuro-symbolic-mixer',
    phase: 3,
    title: 'Online sequence model (SSM/RNN)',
    status: 'planned',
    dependsOn: ['00-02'],
    enables: ['03-03'],
    summary: 'Linear-time model with deterministic online updates (no checkpoints).',
  },
  {
    id: '03-03',
    topicId: '03-neuro-symbolic-mixer',
    phase: 3,
    title: 'Context mixer',
    status: 'planned',
    dependsOn: ['03-01', '03-02'],
    enables: ['03-04'],
    summary: 'Weighted combination of all signal sources into one distribution.',
  },
  {
    id: '03-04',
    topicId: '03-neuro-symbolic-mixer',
    phase: 3,
    title: 'rANS entropy codec',
    status: 'planned',
    dependsOn: ['00-02'],
    enables: ['04-01'],
    summary: '16/32-bit range asymmetric numeral coder.',
  },
  {
    id: '04-01',
    topicId: '04-container-decoder',
    phase: 4,
    title: 'archive.hp container format',
    status: 'planned',
    dependsOn: ['00-03', '03-04'],
    enables: ['04-02'],
    summary: 'Magic header, TOC, six streams and a footer checksum.',
  },
  {
    id: '04-02',
    topicId: '04-container-decoder',
    phase: 4,
    title: 'Deterministic decoder state machine',
    status: 'planned',
    dependsOn: ['04-01'],
    enables: ['04-03'],
    summary: 'Synchronous replay of every encoder step (same mixer, same updates).',
  },
  {
    id: '04-03',
    topicId: '04-container-decoder',
    phase: 4,
    title: 'Stream stitcher & byte-exact reconstruction',
    status: 'planned',
    dependsOn: ['04-02', '01-04'],
    enables: ['05-01'],
    summary: 'Re-assemble channels + apply patches → enwik9.',
  },
  {
    id: '05-01',
    topicId: '05-qa-gatekeeping',
    phase: 5,
    title: 'Bit-exact roundtrip & bisection',
    status: 'planned',
    dependsOn: ['04-03'],
    enables: ['05-02'],
    summary: 'SHA-256 equality + automatic minimal failing-block isolation.',
  },
  {
    id: '05-02',
    topicId: '05-qa-gatekeeping',
    phase: 5,
    title: 'Profiling & hard budget gates',
    status: 'planned',
    dependsOn: ['05-01'],
    enables: ['05-03'],
    summary: 'Peak RSS / CPU / size enforcement with Pareto auto-rejection.',
  },
  {
    id: '05-03',
    topicId: '05-qa-gatekeeping',
    phase: 5,
    title: 'Ablation & graph pruning',
    status: 'planned',
    dependsOn: ['05-02', '01-03'],
    enables: [],
    summary: 'Per-module entropy attribution + dead-triple removal.',
  },
  {
    id: '06-01',
    topicId: '06-cli-operations',
    phase: 6,
    title: 'CLI (compress/decompress/verify/bench)',
    status: 'planned',
    dependsOn: ['04-01', '04-03'],
    enables: ['06-02'],
    summary: 'Single entry point with machine-readable telemetry.',
  },
  {
    id: '06-02',
    topicId: '06-cli-operations',
    phase: 6,
    title: 'Benchmarking (enwik8 → enwik9)',
    status: 'planned',
    dependsOn: ['06-01'],
    enables: ['06-03'],
    summary: 'Fast feedback loop on enwik8 before full enwik9 runs.',
  },
  {
    id: '06-03',
    topicId: '06-cli-operations',
    phase: 6,
    title: 'Fuzzing & release packaging',
    status: 'planned',
    dependsOn: ['06-02'],
    enables: [],
    summary: 'Malformed-input robustness + slim deterministic decoder binary.',
  },
]

export function topicById(id: string): Topic | undefined {
  return topics.find((t) => t.id === id)
}

export function tasksByTopic(topicId: string): Task[] {
  return tasks.filter((t) => t.topicId === topicId)
}

export function taskById(id: string): Task | undefined {
  return tasks.find((t) => t.id === id)
}
