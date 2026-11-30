import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const sidebars: SidebarsConfig = {
  docsSidebar: [
    'roadmap',
    {
      type: 'category',
      label: 'Topics',
      items: [
        'topics/00-foundations',
        'topics/01-preprocessor',
        'topics/02-dsl-synthesizer',
        'topics/03-neuro-symbolic-mixer',
        'topics/04-container-decoder',
        'topics/05-qa-gatekeeping',
        'topics/06-cli-operations',
      ],
    },
    {
      type: 'category',
      label: 'Tasks',
      items: [
        'tasks/00-01-repo-and-toolchain',
        'tasks/00-02-arena-allocator-and-io',
        'tasks/00-03-binary-formats-and-codecs',
        'tasks/00-04-data-acquisition-and-reference-harness',
        'tasks/01-01-streaming-xml-mediawiki-lexer',
        'tasks/01-02-wikitext-ast-builder',
        'tasks/01-03-spo-knowledge-graph-extractor',
        'tasks/01-04-canonical-normalization-and-patches',
        'tasks/02-01-regular-pattern-miner',
        'tasks/02-02-dsl-bytecode-vm',
        'tasks/02-03-cost-model-and-emission',
        'tasks/03-01-symbolic-graph-prior',
        'tasks/03-02-online-sequence-model',
        'tasks/03-03-context-mixer',
        'tasks/03-04-rans-entropy-codec',
        'tasks/04-01-archive-container',
        'tasks/04-02-deterministic-decoder-state-machine',
        'tasks/04-03-stream-stitcher',
        'tasks/05-01-bit-exact-roundtrip-and-bisection',
        'tasks/05-02-profiling-and-budget-gates',
        'tasks/05-03-ablation-and-graph-pruning',
        'tasks/06-01-cli',
        'tasks/06-02-benchmarking',
        'tasks/06-03-fuzzing-and-release',
      ],
    },
  ],
};

export default sidebars;
