export type ResearchLinkKind =
  | 'official'
  | 'benchmark'
  | 'code'
  | 'writeup'
  | 'weights'
  | 'license'
  | 'docs'
  | 'forum'
  | 'group'
  | 'discussion'
  | 'github'
  | 'x'
  | 'linkedin'
  | 'homepage'
  | 'profile'
  | 'paper'
  | 'article'
  | 'video'
  | 'press'

export interface ResearchLink {
  label: string
  url: string
  kind: ResearchLinkKind
  description?: string
  author?: string
}

export interface ResearchCitation {
  id: string
  title: string
  url: string
  /** Short verbatim excerpt or precise passage reference. */
  quote: string
  /** README section, writeup paragraph, source file, thread post, etc. */
  locator: string
  sourceType:
    | 'official'
    | 'benchmark'
    | 'readme'
    | 'writeup'
    | 'code'
    | 'forum'
    | 'paper'
    | 'press'
    | 'docs'
    | 'weights'
  accessed: string
  note?: string
}

export interface ResearchStage {
  name: string
  detail: string
  /** Builder component ids that visualise this stage on the canvas. */
  componentIds?: string[]
  citationIds?: string[]
}

export interface ResearchIdea {
  title: string
  detail: string
  citationIds?: string[]
}

export interface ResearchCodeTarget {
  path: string
  role: string
  /** What to look for when reading this file. */
  focus: string
}

export interface ResearchCommand {
  label: string
  command: string
  note?: string
}

export interface WinnerResearch {
  /** Joins to BuilderTemplate.name / hutterData.enwik9Records[].program. */
  program: string
  templateId: string
  authors: string[]
  date: string
  resultBytes: number
  bpc: number
  compressionFactor: number
  awardEUR: number
  improvementPercent: number
  predecessor: string
  license?: string
  headline: string
  summary: string
  whyItWon: string[]
  architectureSummary: string
  stages: ResearchStage[]
  keyIdeas: ResearchIdea[]
  links: ResearchLink[]
  citations: ResearchCitation[]
  codeMap: ResearchCodeTarget[]
  reproduce: ResearchCommand[]
  openQuestions: string[]
}

export interface ResearchLinkGroup {
  id: string
  title: string
  links: ResearchLink[]
}

const LINK_GROUPS: { id: string; title: string; kinds: ResearchLinkKind[] }[] = [
  {
    id: 'official',
    title: 'Official & benchmark',
    kinds: ['official', 'benchmark'],
  },
  {
    id: 'source',
    title: 'Source & artefacts',
    kinds: ['code', 'writeup', 'weights', 'license', 'docs'],
  },
  {
    id: 'community',
    title: 'Forums & discussion',
    kinds: ['forum', 'group', 'discussion'],
  },
  {
    id: 'people',
    title: 'Authors & profiles',
    kinds: ['github', 'x', 'linkedin', 'homepage', 'profile'],
  },
  {
    id: 'media',
    title: 'Papers & coverage',
    kinds: ['paper', 'article', 'video', 'press'],
  },
]

/** Group flat links into stable, readable sidebar sections. */
export function groupResearchLinks(links: ResearchLink[]): ResearchLinkGroup[] {
  return LINK_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    links: links.filter((link) => group.kinds.includes(link.kind)),
  })).filter((group) => group.links.length > 0)
}

export const winnerResearch: WinnerResearch[] = [
  {
    program: 'fast cmix',
    templateId: 'winner-fast-cmix',
    authors: ['Saurabh Kumar'],
    date: '2023-07-16',
    resultBytes: 114_156_155,
    bpc: 0.913,
    compressionFactor: 8.76,
    awardEUR: 5_187,
    improvementPercent: 1.04,
    predecessor: 'starlit (115,352,938 B)',
    license: 'GPL-3.0',
    headline: 'A pure speed-up of cmix-hp that squeezed the same model inside the 50-hour limit.',
    summary:
      'fast cmix is a performance re-implementation of cmix-hp, itself built on starlit and cmix. The predictor bank is unchanged: order-25 PPMd, PAQ8HP, bracket/word/match/indirect models, a 1×200 LSTM and SSE. The gain came from removing virtual dispatch from the hot path, using cache-friendly containers and faster hash maps, and applying PGO/LTO — roughly 9% less runtime, enough to make a cmix-hp-class result eligible.',
    whyItWon: [
      'cmix-hp already modelled enwik9 slightly better than starlit, but its runtime was too close to the contest limit to be accepted.',
      'fast cmix reports a 9.06% runtime reduction without changing the compressed output in any meaningful way.',
      'The result — 114,156,155 bytes total, 8.4 GB RAM, 43 h — cleared the 1% threshold and fit the single-core budget.',
    ],
    architectureSummary:
      'STARLIT article reordering and HP-2017 preprocessing feed a large context-mixing ensemble. A self-extracting archive9 bundles the executable, English dictionary and article order, so decompression is the same deterministic model run backwards.',
    stages: [
      {
        name: 'Corpus and article order',
        detail:
          'enwik9 is streamed in the STARLIT order: similar articles are adjacent so the bounded context models keep shared material resident longer.',
        componentIds: ['enwik9-raw', 'channel-splitter'],
      },
      {
        name: 'HP-2017 preprocessing',
        detail:
          'The phda9 text transforms and an English dictionary substitution reduce spelling and markup entropy before modelling.',
        componentIds: ['xml-lexer', 'channel-splitter'],
      },
      {
        name: 'Context-mixing predictors',
        detail:
          'Order-25 PPMd with mmap-to-disk, PAQ8HP, bracket, sparse word, match and double-indirect models produce independent bit predictions.',
        componentIds: ['lz-match', 'ctw'],
      },
      {
        name: 'LSTM + mixer + SSE',
        detail:
          'A single 200-neuron LSTM participates in the mixer; layer-1 mixers are disabled and SSE calibrates the final distribution.',
        componentIds: ['byte-rnn', 'context-mixer', 'sse-apm'],
      },
      {
        name: 'Arithmetic coding',
        detail:
          'A bitwise binary arithmetic coder writes the mixed probability stream.',
        componentIds: ['range-coder'],
      },
      {
        name: 'Self-extracting archive9',
        detail:
          'The compressor, dictionary and article-order table are packed into a self-extracting Linux executable; the decoder replays the online model.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Speed is the contribution',
        detail:
          'The model is essentially cmix-hp; the record exists because the implementation became fast enough to satisfy the time rule.',
        citationIds: ['readme-speed', 'benchmark-split'],
      },
      {
        title: 'Remove virtual dispatch from the hot path',
        detail:
          'Making Model non-polymorphic and keeping the hot loop concrete removes indirect calls per predicted bit.',
        citationIds: ['readme-virtual'],
      },
      {
        title: 'Cache locality and faster hash containers',
        detail:
          'Contiguous storage, emhash maps/sets and SmallVector reduce pointer chasing in the predictor bank.',
        citationIds: ['readme-cache'],
      },
      {
        title: 'Profile-guided build',
        detail:
          'PGO, LTO, -O3 and -march=native turn the same algorithms into a materially faster binary.',
        citationIds: ['readme-speed'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official result, RAM, time and award.',
      },
      {
        label: 'LTCB entry #1137',
        url: 'https://mattmahoney.net/dc/text.html#1137',
        kind: 'benchmark',
        description: 'Matt Mahoney’s independent benchmark entry.',
      },
      {
        label: 'saurabhk/fast-cmix',
        url: 'https://github.com/saurabhk/fast-cmix',
        kind: 'code',
        description: 'Source code, GPL-3.0.',
      },
      {
        label: 'fast-cmix README',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/README.md',
        kind: 'writeup',
        description: 'Author’s speed-up notes and build instructions.',
      },
      {
        label: 'Benchmark.md score split',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/Benchmark.md',
        kind: 'docs',
        description: 'S1 + S2 = 114,156,155 bytes; runtime measurements.',
      },
      {
        label: 'Comment period: Fast Cmix',
        url: 'https://groups.google.com/g/hutter-prize/c/GVAWh2t0Rsc',
        kind: 'group',
        description: 'Official 30-day comment thread.',
      },
      {
        label: 'Award announcement',
        url: 'https://groups.google.com/g/Hutter-Prize/c/ROHVm2_Xw0E',
        kind: 'group',
        description: 'Hutter Prize committee announcement.',
      },
      {
        label: 'Hacker News discussion',
        url: 'https://news.ycombinator.com/item?id=36154813',
        kind: 'discussion',
        description: 'Includes gwern’s critique of the speed-only gains.',
      },
      {
        label: 'i-Programmer coverage',
        url: 'https://www.i-programmer.info/news/239-awards-and-prizes/16495-sixth-hutter-prize-.html',
        kind: 'article',
        description: 'Press summary of the win and author background.',
      },
      {
        label: 'byronknoll/cmix-hp',
        url: 'https://github.com/byronknoll/cmix-hp',
        kind: 'code',
        description: 'Intermediate cmix-hp compressor that fast cmix optimises.',
      },
      {
        label: 'byronknoll/cmix',
        url: 'https://github.com/byronknoll/cmix',
        kind: 'code',
        description: 'Base cmix context-mixing compressor.',
      },
      {
        label: 'Saurabh Kumar on GitHub',
        url: 'https://github.com/saurabhk',
        kind: 'github',
        description: 'Author profile; no verified X/Twitter or personal site found.',
      },
    ],
    citations: [
      {
        id: 'readme-speed',
        title: 'fast-cmix README — speed optimisations',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/README.md',
        quote:
          'The fast-cmix is a faster implementation of cmix-hp. It runs faster due to a bunch of different improvements leading to more optimized code.',
        locator: 'README.md, opening section',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'readme-virtual',
        title: 'fast-cmix README — hot path',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/README.md',
        quote: 'Eliminating all the virtual function calls in the fast path.',
        locator: 'README.md, list of speed improvements',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'readme-cache',
        title: 'fast-cmix README — memory layout',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/README.md',
        quote:
          'Improving cache locality of the data structures … Using alternate implementations of hash-maps/hash-sets which are known to be faster.',
        locator: 'README.md, list of speed improvements',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'benchmark-split',
        title: 'fast-cmix Benchmark.md — score split',
        url: 'https://github.com/saurabhk/fast-cmix/blob/main/Benchmark.md',
        quote: 'archive9: 113746218 … Cmix (compressor): 409937 / Total: 114156155',
        locator: 'Benchmark.md, final results table',
        sourceType: 'docs',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Saurabh Kumar | 16.Jul 2023 | fast cmix | 114’156’155 | 8.76 | 8.4GB | 43h | 1.04% | 5’187€',
        locator: 'Record table, fast cmix row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — entry #1137',
        url: 'https://mattmahoney.net/dc/text.html#1137',
        quote:
          'It is a self extracting archive (archive9) for 64 bit Linux, size 113,746,218 bytes, that creates enwik9. Compression was not tested.',
        locator: 'LTCB entry #1137',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'comment-period',
        title: 'Hutter Prize Google Group — Fast Cmix comment period',
        url: 'https://groups.google.com/g/hutter-prize/c/GVAWh2t0Rsc',
        quote:
          'Saurabh Kumar has submitted “Fast Cmix” to The Hutter Prize … The contribution is subject to public comments for a period of at least 30 days before the prize is awarded.',
        locator: 'James Bowery, 2023-06-01',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'src/predictor.cpp',
        role: 'Predictor inventory and mixer topology',
        focus:
          'Find AddPPMD(25, 14000, …), PAQ8HP, the word/match/indirect models and the 1×200 LSTM wiring.',
      },
      {
        path: 'src/models/model.h',
        role: 'Non-virtual model interface',
        focus:
          'Compare with starlit’s polymorphic Model; the removal of virtual Predict/Perceive is the central speed change.',
      },
      {
        path: 'src/ds/emhash_map.hpp',
        role: 'Replacement hash containers',
        focus: 'Inspect the faster maps/sets and how the predictor tables use them.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'Order-25 PPMd with mmap-to-disk',
        focus: 'Look for mmap_to_disk and the ppm.temp backing file.',
      },
      {
        path: 'src/mixer/lstm*.cpp',
        role: 'LSTM mixer',
        focus: 'Trace the 200-neuron layer and how its output enters the mixer.',
      },
      {
        path: 'src/readalike_prepr/article_reorder.h',
        role: 'STARLIT article permutation',
        focus: 'reorder() applies the shipped article order; sort() restores the original order.',
      },
      {
        path: 'src/readalike_prepr/phda9_preprocess.h',
        role: 'HP-2017 text transforms',
        focus: 'The phda9 dictionary and sed-style protection patterns.',
      },
      {
        path: 'makefile',
        role: 'Optimised build',
        focus: 'Find -O3, -march=native, -fprofile-use, -flto and the fast/slow translation-unit split.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://github.com/saurabhk/fast-cmix.git && cd fast-cmix',
      },
      {
        label: 'Install toolchain',
        command: './install_tools/install_clang-12.sh\n./install_tools/install_upx.sh',
      },
      {
        label: 'Build and assemble archive9',
        command: './build_and_construct_comp.sh',
        note: 'Expect roughly 8.5 GB RAM and 30 GB of disk while building and running.',
      },
      {
        label: 'Encode enwik9',
        command: 'cd run && ./cmix -e ../input/enwik9 enwik9.comp',
        note: 'Runtime is roughly 37–43 h on one core in the author’s measurements.',
      },
      {
        label: 'Self-extract',
        command: './archive9',
        note: 'The shipped archive is self-extracting and recreates enwik9.',
      },
    ],
    openQuestions: [
      'The official total is 26,014 bytes larger than cmix-hp v3’s self-reported 114,130,141 bytes; the difference is not documented.',
      'The submission Google Doc is login-gated and could not be read.',
      'The units and limit of AddPPMD(25, 14000, …) are not explained in the README.',
      'No verified X/Twitter, personal site or peer-reviewed paper was found for Saurabh Kumar.',
    ],
  },
  {
    program: 'starlit',
    templateId: 'winner-starlit',
    authors: ['Artemiy Margaritov'],
    date: '2021-05-31',
    resultBytes: 115_352_938,
    bpc: 0.923,
    compressionFactor: 8.67,
    awardEUR: 9_000,
    improvementPercent: 1.13,
    predecessor: 'phda9v1.8 (116,673,681 B)',
    license: 'GPL-3.0',
    headline:
      'Reordered Wikipedia articles by semantic similarity so a bounded-memory cmix reused shared context.',
    summary:
      'STARLIT reorders enwik9’s 243,425 articles so similar articles are adjacent, then compresses the reordered stream with a reduced cmix plus the HP-2017 preprocessor. The decoder recovers the original order by sorting article ids, so the permutation itself is almost free. The idea targets a fundamental limitation of context-mixing compressors: their useful context is bounded, so shared material should be visited before it is evicted.',
    whyItWon: [
      'Article reordering keeps semantically related material close enough for the bounded context models to reuse it.',
      'The inverse permutation is recovered by sorting page ids, so the decoder needs almost no extra code or side information.',
      'cmix was trimmed to a 10 GB / 50 h envelope: PAQ8 disabled, layer-1 mixers disabled, PPMd reduced to 850 MB and the LSTM to one 200-neuron layer.',
    ],
    architectureSummary:
      'STARLIT is a preprocessing idea wrapped around an existing strong compressor: Doc2Vec vectors place similar articles together, the Concorde solver finds the order, HP-2017 normalises the text, and a budget-trimmed cmix does the actual coding.',
    stages: [
      {
        name: 'Article similarity',
        detail:
          'Each Wikipedia article is embedded as a 300-float Doc2Vec vector; the vectors define the travel-cost matrix for ordering.',
        componentIds: ['enwik9-raw', 'xml-lexer'],
      },
      {
        name: 'Doc2Vec + Concorde ordering',
        detail:
          'The offline pipeline solves a TSP over article vectors with Concorde and ships only the resulting permutation.',
        componentIds: ['channel-splitter'],
      },
      {
        name: 'HP-2017 preprocessing',
        detail:
          'The phda9 dictionary and transforms reduce markup and spelling entropy before compression.',
        componentIds: ['wikitext-ast', 'channel-splitter'],
      },
      {
        name: 'Reduced cmix models',
        detail:
          'PAQ8HP, PPMd, word/match/indirect models and a single 200-neuron LSTM adapt online within the 10 GB budget.',
        componentIds: ['lz-match', 'ctw', 'byte-rnn'],
      },
      {
        name: 'Mixer + arithmetic coder',
        detail:
          'Layer-0 mixers and SSE combine the predictions; a bitwise arithmetic coder writes the stream.',
        componentIds: ['context-mixer', 'sse-apm', 'range-coder'],
      },
      {
        name: 'Decode and restore order',
        detail:
          'The decoder replays cmix, then sorts articles back by page id to recover the original enwik9 bytes.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Put similar articles next to each other',
        detail:
          'A bounded context window can only reuse what is still resident; semantic neighbours make that reuse much more likely.',
        citationIds: ['readme-motivation'],
      },
      {
        title: 'TSP over Doc2Vec embeddings',
        detail:
          'The article order is a travelling-salesman tour over 300-dimensional vectors, solved offline with Concorde.',
        citationIds: ['groups-tsp'],
      },
      {
        title: 'The permutation is free to decode',
        detail:
          'Sorting by <id> restores the original order, so the decoder does not need to store the inverse permutation.',
        citationIds: ['readme-motivation'],
      },
      {
        title: 'Fit cmix into the contest budget',
        detail:
          'Disabling PAQ8 and layer-1 mixers, shrinking PPMd to 850 MB and using 1×200 LSTM neurons brought cmix from ~32 GB to ~10 GB.',
        citationIds: ['readme-cmix-cuts'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official result, RAM, time and award.',
      },
      {
        label: 'LTCB entry #1149',
        url: 'https://mattmahoney.net/dc/text.html#1149',
        kind: 'benchmark',
        description: 'Matt Mahoney’s benchmark description and validation.',
      },
      {
        label: 'amargaritov/starlit',
        url: 'https://github.com/amargaritov/starlit',
        kind: 'code',
        description: 'Source code and prebuilt binary, GPL-3.0.',
      },
      {
        label: 'starlit README',
        url: 'https://github.com/amargaritov/starlit#readme',
        kind: 'writeup',
        description: 'Author’s motivation, method and cmix modifications.',
      },
      {
        label: 'Comment period + validation',
        url: 'https://groups.google.com/g/hutter-prize/c/DLLpWZV19Go',
        kind: 'group',
        description: 'Hutter Prize thread with Mahoney’s validation and S2 correction.',
      },
      {
        label: 'Hutter Prize Lineage',
        url: 'https://encode.su/threads/4573-Hutter-Prize-Lineage',
        kind: 'discussion',
        description: 'Community map of the cmix/STARLIT descendant tree.',
      },
      {
        label: 'i-Programmer coverage',
        url: 'https://www.i-programmer.info/news/204-challenges/14775-new-hutter-prize-milestone.html',
        kind: 'article',
        description: 'Press summary of the first €500k-era win.',
      },
      {
        label: 'Slashdot award story',
        url: 'https://hardware.slashdot.org/story/21/07/19/006255/new-hutter-prize-winner-achieves-milestone-for-lossless-compression-of-human-knowledge',
        kind: 'press',
        description: 'Award announcement and time-bonus context.',
      },
      {
        label: 'byronknoll/cmix',
        url: 'https://github.com/byronknoll/cmix',
        kind: 'code',
        description: 'Base compressor trimmed by STARLIT.',
      },
      {
        label: 'Artemiy Margaritov on GitHub',
        url: 'https://github.com/amargaritov',
        kind: 'github',
        description: 'Author profile; no X/Twitter listed.',
      },
      {
        label: 'Artemiy Margaritov on LinkedIn',
        url: 'https://uk.linkedin.com/in/artemiymargaritov',
        kind: 'linkedin',
        description: 'Senior CPU architect; former Edinburgh researcher.',
      },
    ],
    citations: [
      {
        id: 'readme-motivation',
        title: 'starlit README — why reorder articles',
        url: 'https://github.com/amargaritov/starlit#readme',
        quote:
          'state-of-the-art compressors (cmix, phda9, etc) are based on accumulating context information in a memory buffer that is limited in size… it can be beneficial to place similar articles nearby so the context information that they share is reused as much as possible before being evicted…',
        locator: 'README.md, motivation section',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'groups-tsp',
        title: 'Hutter Prize Google Group — STARLIT method',
        url: 'https://groups.google.com/g/hutter-prize/c/DLLpWZV19Go',
        quote:
          'Each article was mapped to a vector of 300 floats. The TSP was solved using the Concorde TSP solver.',
        locator: 'Artemiy Margaritov, 2021-06-14',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — entry #1149',
        url: 'https://mattmahoney.net/dc/text.html#1149',
        quote:
          'starlit compresses by first reordering the articles in enwik9 to maximize mutual information between consecutive articles, then uses the dictionary preprocessor from phda9 and compresses using a reduced version of cmix to decrease memory usage from 32 GB to 10 GB and increase speed.',
        locator: 'LTCB entry #1149',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'readme-cmix-cuts',
        title: 'starlit README — cmix budget cuts',
        url: 'https://github.com/amargaritov/starlit#readme',
        quote:
          'disabling PAQ8 model; disabling all layer1 mixers; reducing the memory budget of PPMD models to 850MB; reducing the number of neurons in the LSTM mixer to 1 layer with 200 neurons',
        locator: 'README.md, changes to cmix',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Artemiy Margaritov | 31.May 2021 | starlit | 115’352’938 | 8.67 | 10GB | ~50h | 1.1% | 9000€',
        locator: 'Record table, starlit row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
      {
        id: 'slashdot-award',
        title: 'Slashdot — STARLIT award and time bonus',
        url: 'https://hardware.slashdot.org/story/21/07/19/006255/new-hutter-prize-winner-achieves-milestone-for-lossless-compression-of-human-knowledge',
        quote:
          'Artemiy Margaritov’s STARLIT algorithm’s 1.13% cleared the 1% improvement hurdle to beat the last benchmark… He receives a bonus in proportion to the time since the last benchmark was set, raising his award by 60% to €9000.',
        locator: 'Slashdot, 2021-07-19',
        sourceType: 'press',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'src/readalike_prepr/article_reorder.h',
        role: 'The core STARLIT idea',
        focus:
          'reorder() applies the shipped permutation; sort() restores order by article id during decode.',
      },
      {
        path: 'src/readalike_prepr/data/new_article_order',
        role: 'Shipped permutation',
        focus: 'The ~1.1 MB article-order table is the only side information for the reordering.',
      },
      {
        path: 'src/readalike_prepr/phda9_preprocess.h',
        role: 'HP-2017 preprocessing',
        focus: 'The phda9 transforms and protection patterns adapted to enwik9.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Model inventory',
        focus:
          'Find PAQ8HP, PPMd and the LSTM; compare with the disabled AddPAQ8() and layer-1 mixers.',
      },
      {
        path: 'src/models/model.h',
        role: 'Polymorphic model base',
        focus: 'The virtual interface that fast cmix later removes.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'PPMd model',
        focus: 'The 850 MB PPMd budget and its adaptation path.',
      },
      {
        path: 'src/mixer/lstm*.cpp',
        role: 'LSTM mixer',
        focus: 'The 1-layer, 200-neuron LSTM and clamped learning-rate decay.',
      },
      {
        path: 'makefile',
        role: 'Budget-conscious build',
        focus: 'clang-12 flags, PGO support and the -Os/-O3 split.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://github.com/amargaritov/starlit.git && cd starlit',
      },
      {
        label: 'Install toolchain',
        command: './install_tools/*.sh',
      },
      {
        label: 'Build',
        command: './build_and_construct_comp.sh',
        note: 'A prebuilt AMD Zen 1 binary is also included under prebuild_binary/.',
      },
      {
        label: 'Encode enwik9',
        command: 'cd run && ./cmix -e ../input/enwik9 enwik9.comp',
        note: 'Budget: ~10 GB RAM, ~48 h single core, ~20 GB disk.',
      },
      {
        label: 'Decode',
        command: './archive9',
      },
    ],
    openQuestions: [
      'The PySpark pipeline that generated the Doc2Vec vectors and Concorde permutation was never published in the repository.',
      'Doc2Vec hyper-parameters, the exact similarity metric and TSP formulation are not documented.',
      'A 694-byte discrepancy exists between the README’s AMD score split and the comment-thread correction.',
      'No X/Twitter account or peer-reviewed paper was found for Artemiy Margaritov.',
    ],
  },
  {
    program: 'cmix-lex',
    templateId: 'winner-cmix-lex',
    authors: ['Ibrahim Marcouch', 'Kaido Orav'],
    date: '2026-06-26',
    resultBytes: 109_671_639,
    bpc: 0.877,
    compressionFactor: 9.11,
    awardEUR: 5_050,
    improvementPercent: 1.01,
    predecessor: 'fx2-cmix (110,793,128 B)',
    license: 'GPL-3.0',
    headline:
      'A reversible lexical reorder of PHDA9 metadata layered on a much larger fxcm_v26 text expert.',
    summary:
      'cmix-lex keeps the cmix/PAQ-family archive9 pipeline and adds two sources of gain. First, Kaido Orav’s fxcm_v26 supplies 560 text predictions with richer sentence, word, table and link contexts. Second, a new reversible payload_lex transform sorts the structured line-oriented tail of the PHDA9 stream so similar metadata clusters under the context models, paying for the inverse permutation in a compact 679 KB side blob. PPMd remains on disk with a stable mapping to stay within 10 GB.',
    whyItWon: [
      'fxcm_v26 exports 560 predictions versus 431 in fx2-cmix, with dictionary-aware word contexts and sentence/table/link structure.',
      'payload_lex sorts the last ~45 MB of structured PHDA9 metadata and encodes the inverse order as a compact Lehmer/Fenwick permutation.',
      'Stable mmap advice and careful pointer handling keep the 14.68 GB PPMd image permissible under the 10 GB RSS limit.',
      'The combined gain of 1.01% barely clears the 1% threshold; the margin, not the technology, shaped the submission timing.',
    ],
    architectureSummary:
      'Article reordering and PHDA9/WRT preprocessing feed a reversible tail transform. The resulting stream is coded by an ensemble of PPMd, match/word/indirect models, a 170-cell byte LSTM and fxcm_v26, mixed and arithmetically coded into a self-extracting archive9.',
    stages: [
      {
        name: 'Article order + PHDA9 + WRT',
        detail:
          'The fx2-cmix preprocessing chain prepares the Wikipedia stream; cmix-lex adopts fxcm_v26’s article order with pages as one block at the end.',
        componentIds: ['enwik9-raw', 'xml-lexer', 'channel-splitter'],
      },
      {
        name: 'payload_lex tail transform',
        detail:
          'The structured metadata tail is lexically reordered by visible payload bytes, with a 679,489-byte side blob encoding the inverse permutation.',
        componentIds: ['channel-splitter'],
      },
      {
        name: 'fxcm_v26 text expert',
        detail:
          '560 predictions cover decoded words, dictionary codewords, sentence memory, text/list/table/link groups and low-value section gating.',
        componentIds: ['lz-match', 'ctw'],
      },
      {
        name: 'PPMd + 170-cell byte LSTM',
        detail:
          'PPMd is order-25 and disk-backed; the online byte LSTM feeds the cmix mixers, not fxcm directly.',
        componentIds: ['byte-rnn', 'sse-apm'],
      },
      {
        name: 'Mixer + arithmetic coder',
        detail:
          'A two-layer mixer and stretched-input LUT combine the predictor bank; the arithmetic coder writes archive9.',
        componentIds: ['context-mixer', 'range-coder'],
      },
      {
        name: 'Self-extracting archive9',
        detail:
          'The compressor and archive remain self-contained; decompression replays the transform and all online model updates.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Model a format regularity, not just text',
        detail:
          'PHDA9 emits metadata blocks in article order; sorting their visible payload makes similar blocks adjacent to the context models.',
        citationIds: ['changes-tail'],
      },
      {
        title: 'Pay for the permutation once',
        detail:
          'The inverse order is encoded as a Lehmer permutation in a 679,489-byte side blob instead of storing an explicit order table.',
        citationIds: ['changes-tail'],
      },
      {
        title: 'Integrate fxcm_v26',
        detail:
          'The text expert grows from 431 to 560 outputs and adds sentence, table, list, link and dictionary-codeword contexts.',
        citationIds: ['readme-overview'],
      },
      {
        title: 'Keep the model inside 10 GB',
        detail:
          'MADV_DONTNEED, MADV_RANDOM, O_NOATIME and a stable ftruncate-backed PPMd file preserve raw pointers without remapping the heap.',
        citationIds: ['readme-overview'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official score, memory, time and award.',
      },
      {
        label: 'LTCB entry #1091',
        url: 'https://mattmahoney.net/dc/text.html#1091',
        kind: 'benchmark',
        description: 'Benchmark summary and official size split.',
      },
      {
        label: 'blahem/cmix-lex',
        url: 'https://github.com/blahem/cmix-lex',
        kind: 'code',
        description: 'Source code, GPL-3.0.',
      },
      {
        label: 'cmix-lex README',
        url: 'https://github.com/blahem/cmix-lex/blob/main/README.md',
        kind: 'writeup',
        description: 'Claim, measurements, build and verification notes.',
      },
      {
        label: 'changes.md — algorithm detail',
        url: 'https://github.com/blahem/cmix-lex/blob/main/changes.md',
        kind: 'docs',
        description: 'The payload_lex transform and fxcm_v26 changes.',
      },
      {
        label: 'Comment period: cmix-lex',
        url: 'https://groups.google.com/g/hutter-prize/c/HTCx_bC9C5M',
        kind: 'group',
        description: 'Official 30-day comment thread and judging numbers.',
      },
      {
        label: 'encode.su announcement',
        url: 'https://encode.su/threads/4512-cmix-lex-(HP-submission)',
        kind: 'forum',
        description: 'Author announcement and community critique.',
      },
      {
        label: 'Hutter Prize Lineage',
        url: 'https://encode.su/threads/4573-Hutter-Prize-Lineage',
        kind: 'discussion',
        description: 'Lineage note documenting the dropped LSTM→fxcm feed.',
      },
      {
        label: 'Marcus Hutter on X — award',
        url: 'https://x.com/mhutter42/status/2105336132779069599',
        kind: 'x',
        description: 'Prize sponsor congratulates the 2026 winners.',
      },
      {
        label: 'Ibrahim Marcouch on GitHub',
        url: 'https://github.com/blahem',
        kind: 'github',
        description: 'Author profile; no personal X/Twitter found.',
      },
      {
        label: 'Ibrahim Marcouch on LinkedIn',
        url: 'https://www.linkedin.com/in/ibrahim-marcouch/',
        kind: 'linkedin',
        description: 'Author profile.',
      },
      {
        label: 'Kaido Orav on GitHub',
        url: 'https://github.com/kaitz',
        kind: 'github',
        description: 'Co-author and fxcm_v26 author; no X/Twitter found.',
      },
    ],
    citations: [
      {
        id: 'readme-overview',
        title: 'cmix-lex README — submission overview',
        url: 'https://github.com/blahem/cmix-lex/blob/main/README.md',
        quote:
          'cmix-lex is a Hutter Prize compressor by Ibrahim Marcouch, derived from fx2-cmix. It keeps the same cmix/PAQ-family self-extracting archive9 pipeline and adds a reversible tail transform specialized for structured PHDA9 metadata.',
        locator: 'README.md, overview',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'changes-tail',
        title: 'cmix-lex changes.md — payload_lex',
        url: 'https://github.com/blahem/cmix-lex/blob/main/changes.md',
        quote:
          'The last 45 MB is not ordinary article text. It is structured line-oriented PHDA9 metadata. … side blob size 679,489 bytes',
        locator: 'changes.md, payload_lex section',
        sourceType: 'docs',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — entry #1091',
        url: 'https://mattmahoney.net/dc/text.html#1091',
        quote:
          'The official size for the Hutter prize is 109,201,040 (archive9) + 470,599 (compressor) = 109,671,639.',
        locator: 'LTCB entry #1091',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'comment-period',
        title: 'Hutter Prize Google Group — cmix-lex comment period',
        url: 'https://groups.google.com/g/hutter-prize/c/HTCx_bC9C5M',
        quote:
          'We are now beginning the 30-day comment and verification period for Ibrahim Marcouch’s submission, cmix-lex, which shares credit with Kaido Orav… S = 470,599 + 109,201,040',
        locator: 'Committee announcement, 2026-06-27',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'credit-discussion',
        title: 'Hutter Prize Google Group — credit discussion',
        url: 'https://groups.google.com/g/hutter-prize/c/HTCx_bC9C5M',
        quote:
          'However, the relevant question is not only legal. It is also about algorithmic contribution. … As things stand, Marcus Hutter and Matt Mahoney are both disposed toward a 50-50 split.',
        locator: 'Comment thread, credit discussion',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Ibrahim Marcouch & Kaido Orav | 26.Jun 2026 | cmix-lex | 109’671’639 | 9.11 | ~10GB | ~50h | 1.01% | 5’050€',
        locator: 'Record table, cmix-lex row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'src/r1_reorder_transform.cpp',
        role: 'payload_lex transform',
        focus:
          'ReorderEncodedTailFile, ExtractSideFromFile, RestoreEncodedTailFile, Lehmer permutation and Fenwick tree.',
      },
      {
        path: 'src/preprocess_roundtrip.cpp',
        role: 'Reversibility harness',
        focus: 'Standalone encode/decode check for the new tail transform.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Predictor assembly',
        focus: 'AddBracket/AddPPMD/AddWord/AddMatch/AddDoubleIndirect/AddMixers and the stretched-input LUT.',
      },
      {
        path: 'src/models/fxcmv1.cpp',
        role: 'fxcm_v26 text expert',
        focus: 'num_models = 560, NumOutputs/RawPredictions/ActivePredictions and the new context groups.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'Disk-backed PPMd',
        focus: 'The order-25 model and its madvise/O_NOATIME/ftruncate mapping logic.',
      },
      {
        path: 'src/mixer/byte-mixer.cpp',
        role: 'Byte LSTM path',
        focus: 'The 170-cell online LSTM and its connection only into the cmix mixers.',
      },
      {
        path: 'src/readalike_prepr/phda9_preprocess.h',
        role: 'PHDA9 preprocessing',
        focus: 'The Wikipedia transform whose metadata tail payload_lex later reorders.',
      },
      {
        path: 'src/runner.cpp',
        role: 'Driver and header',
        focus: 'RunCompression/RunDecompression, embedded dictionary and archive header.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://github.com/blahem/cmix-lex.git && cd cmix-lex',
      },
      {
        label: 'Install toolchain',
        command: 'bash ./install_tools/install_upx.sh\nbash ./install_tools/install_clang-17.sh',
        note: 'README requires UPX 5.1.1 on newer kernels.',
      },
      {
        label: 'Build',
        command: 'bash ./build_and_construct_comp.sh',
        note: 'Produces run/cmix and the self-extracting archive9.',
      },
      {
        label: 'Encode enwik9',
        command: 'cd run && ./cmix -e enwik9 output.cmix',
        note: 'Judging run: ~40.3 h compression, ~40.8 h decompression, ~9.99 GB RSS.',
      },
      {
        label: 'Decode and verify',
        command: 'chmod +x archive9 && ./archive9',
        note: 'README publishes SHA-256 checks for the judged build.',
      },
    ],
    openQuestions: [
      'The final split of the €5,050 award between Marcouch and Orav is not published.',
      'The README build and judged build differ by about 9 KB in archive size and 11 KB in compressor size.',
      'The total model count is inferred from fx2-cmix’s 461 models and fxcm_v26’s 560 outputs; cmix-lex does not publish its own printout.',
      'payload_lex has only been demonstrated on enwik9/PHDA9; no isolated ablation against fxcm_v26 exists.',
      'No personal X/Twitter accounts were found for Ibrahim Marcouch or Kaido Orav.',
    ],
  },
  {
    program: 'fx2-cmix',
    templateId: 'winner-fx2-cmix',
    authors: ['Kaido Orav', 'Byron Knoll'],
    date: '2024-09-03',
    resultBytes: 110_793_128,
    bpc: 0.886,
    compressionFactor: 9.03,
    awardEUR: 7_950,
    improvementPercent: 1.59,
    predecessor: 'fx-cmix (112,578,322 B)',
    license: 'GPL-3.0',
    headline:
      'Semantic article clustering plus a reverse dictionary and four NLP word streams at no extra bit cost.',
    summary:
      'fx2-cmix combines two independent levers. It reorders Wikipedia articles using 1024-dimensional voyage embeddings, t-SNE and k-means so related vocabulary stays inside the models’ context window. It also replaces the shipped English dictionary with an online reverse dictionary transform, so word contexts see decoded text without paying for a separate dictionary, and adds a stemmer with four word streams. Pruning cmix predictors and mixers pays for the extra fxcm complexity.',
    whyItWon: [
      'Article clustering improves locality for every online context model without storing an inverse permutation.',
      'The reverse dictionary transform turns the dictionary into part of the compressed stream, so word contexts get real words for free.',
      'Stemmed NLP word streams and per-context character rules model sentence, paragraph and template structure.',
      'Removing predictors/mixers and skipping low-error weight updates buys the time to run a larger fxcm.',
    ],
    architectureSummary:
      'A cheaper cmix ensemble funds a larger fxcm text expert. Article order is generated offline with voyage embeddings, t-SNE and k-means; the reverse dictionary and four word streams improve the text model, while the existing PPMd/LSTM/mixer stack codes the result.',
    stages: [
      {
        name: 'Voyage embeddings + t-SNE + k-means',
        detail:
          'Each article gets a 1024-dimensional voyage-large-2-instruct embedding; t-SNE reduces it to one dimension, then k-means clusters preserve global order and sort within clusters.',
        componentIds: ['enwik9-raw', 'xml-lexer'],
      },
      {
        name: 'Single-pass PHDA9 transform',
        detail:
          'A single-pass Wikipedia transform cuts preprocessing disk from 18 GB to 7 GB and time from 7 minutes to 3 minutes.',
        componentIds: ['channel-splitter'],
      },
      {
        name: 'Reverse dictionary + WRT',
        detail:
          'The dictionary is decoded from the stream itself, giving word contexts decoded text without shipping english.dic in archive9.',
        componentIds: ['wikitext-ast'],
      },
      {
        name: 'fxcm NLP word streams',
        detail:
          'A stemmer with Article/Conjunction/Adposition/ConjunctiveAdverb classes feeds four word streams at raw, sentence, paragraph and global scope.',
        componentIds: ['lz-match', 'ctw'],
      },
      {
        name: 'Pruned cmix ensemble',
        detail:
          'Seven indirect nonstationary predictors, six match predictors and three mixers are removed; mixers skip updates when error is below a threshold.',
        componentIds: ['context-mixer', 'sse-apm', 'byte-rnn'],
      },
      {
        name: 'archive9',
        detail:
          'A self-extracting archive reproduces enwik9 by replaying the online models and sorting pages back by id.',
        componentIds: ['range-coder', 'archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Cluster semantically similar articles',
        detail:
          'voyage embeddings → t-SNE → k-means produces an order with strong local vocabulary overlap; page-id sorting restores the original order.',
        citationIds: ['readme-order'],
      },
      {
        title: 'Reverse the dictionary',
        detail:
          'Decoding the dictionary from the coded stream removes a separate 400 KB+ dictionary and lets word models see real text.',
        citationIds: ['readme-changes'],
      },
      {
        title: 'Four word streams + stemmer',
        detail:
          'POS-like word classes and sentence/paragraph resets give long-range word contexts without flooding them with low-information tokens.',
        citationIds: ['readme-changes'],
      },
      {
        title: 'Trade cmix breadth for fxcm depth',
        detail:
          'Removing seven indirect predictors, six match predictors and three mixers pays for a slower, larger fxcm.',
        citationIds: ['readme-prune'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official score, memory, time and award.',
      },
      {
        label: 'LTCB entry',
        url: 'https://mattmahoney.net/dc/text.html',
        kind: 'benchmark',
        description: 'Benchmark entry and acceptance date.',
      },
      {
        label: 'kaitz/fx2-cmix',
        url: 'https://github.com/kaitz/fx2-cmix',
        kind: 'code',
        description: 'Source code, GPL-3.0.',
      },
      {
        label: 'Codeberg mirror',
        url: 'https://codeberg.org/kaitz/fx2-cmix',
        kind: 'code',
        description: 'Mirror of the archived repository.',
      },
      {
        label: 'fx2-cmix README',
        url: 'https://github.com/kaitz/fx2-cmix/blob/main/README.md',
        kind: 'writeup',
        description: 'Full change list and expected logs.',
      },
      {
        label: 'Comment period: fx2-cmix',
        url: 'https://groups.google.com/g/Hutter-Prize/c/NcFEFMNMsd8',
        kind: 'group',
        description: 'Official 30-day comment thread.',
      },
      {
        label: 'Award announcement',
        url: 'https://groups.google.com/g/Hutter-Prize/c/pNcHQfyrF3U',
        kind: 'group',
        description: 'Committee announcement with change summary.',
      },
      {
        label: 'encode.su discussion',
        url: 'https://encode.su/threads/4308-fx2-cmix-(HP)',
        kind: 'forum',
        description: 'Community questions and author replies.',
      },
      {
        label: 'Reddit announcement',
        url: 'https://www.reddit.com/r/MachineLearning/comments/1g1l725/',
        kind: 'discussion',
        description: 'r/MachineLearning award thread.',
      },
      {
        label: 'Change timeline Google Doc',
        url: 'https://docs.google.com/document/d/14nNIMAFC11lNFD-WrLQbGLIuRqqcKKBnUtrxy-tc0Rc/',
        kind: 'docs',
        description: 'Author’s design timeline.',
      },
      {
        label: 'Improvement graphs Google Doc',
        url: 'https://docs.google.com/document/d/1DW0Lqr_y-yAIvPpGua56j1Y3gRaMS5yt2RuQy5xgGMk/',
        kind: 'docs',
        description: 'Author’s quantitative improvement trail.',
      },
      {
        label: 'Kaido Orav on GitHub',
        url: 'https://github.com/kaitz',
        kind: 'github',
        description: 'Author profile; no X/Twitter found.',
      },
      {
        label: 'Kaido Orav on Codeberg',
        url: 'https://codeberg.org/kaitz',
        kind: 'github',
        description: 'Codeberg profile and mirrors.',
      },
      {
        label: 'Byron Knoll',
        url: 'https://www.byronknoll.com/',
        kind: 'homepage',
        description: 'Co-author homepage and cmix author.',
      },
      {
        label: 'Byron Knoll on GitHub',
        url: 'https://github.com/byronknoll',
        kind: 'github',
        description: 'Co-author profile; no X/Twitter found.',
      },
      {
        label: 'Byron Knoll’s blog',
        url: 'http://byronknoll.blogspot.com/',
        kind: 'homepage',
        description: 'Project notes and compression writing.',
      },
    ],
    citations: [
      {
        id: 'readme-changes',
        title: 'fx2-cmix README — major changes',
        url: 'https://github.com/kaitz/fx2-cmix/blob/main/README.md',
        quote:
          'This submission contains fallowing major modifications on top of the recent fx-cmix Hutter Prize winner: NLP (Natural language processing); online reverse dictionary transform; single pass wikipedia transform; updated order of articles.',
        locator: 'README.md, submission description',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'readme-order',
        title: 'fx2-cmix README — article order',
        url: 'https://github.com/kaitz/fx2-cmix/blob/main/README.md',
        quote:
          'A 1024-dimension embedding is created for each Wikipedia article using the voyage-large-2-instruct model. … Using t-SNE, the embeddings are reduced to a single dimension.',
        locator: 'README.md, updated article order',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'readme-prune',
        title: 'fx2-cmix README — cmix pruning',
        url: 'https://github.com/kaitz/fx2-cmix/blob/main/README.md',
        quote:
          'Removed 7 indirect nonstationary predictors, 6 match model predictors, 3 mixers. This improves compression time and at the same time allows fxcm to be more complex and slower.',
        locator: 'README.md, cmix changes',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — fx2-cmix entry',
        url: 'https://mattmahoney.net/dc/text.html',
        quote:
          'fx2-cmix … is an update to fx-cmix and a Hutter Prize winner by Byron Knoll and Kaido Orav (Kaitz), submitted Aug. 11, 2024 and accepted Oct. 8, 2024 with a total size of 110,351,665 (self extracting archive) + 441,468 (compressor) = 110,793,128.',
        locator: 'LTCB, fx2-cmix entry',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'award-thread',
        title: 'Hutter Prize Google Group — fx2-cmix award',
        url: 'https://groups.google.com/g/Hutter-Prize/c/pNcHQfyrF3U',
        quote:
          'Kaido Orav and Byron Knoll have improved 1.59% … By embedding entire articles in a large vector and using t-SNE to reduce them to a single dimension, the entire corpus can be rapidly reordered.',
        locator: 'Committee announcement',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Kaido Orav & Byron Knoll | 3.Sep 2024 | fx2-cmix | 110’793’128 | 9.03 | ~9.5GB | ~49.5h | 1.59% | 7’950€',
        locator: 'Record table, fx2-cmix row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'src/article_order/embeddings.ipynb',
        role: 'Article embeddings',
        focus: 'Voyage-large-2-instruct embedding generation and storage.',
      },
      {
        path: 'src/article_order/tsne.ipynb',
        role: 'Dimensionality reduction',
        focus: 'How 1024-dimensional embeddings are reduced to a sortable one-dimensional signal.',
      },
      {
        path: 'src/article_order/kmeans.ipynb',
        role: 'Clustering and ordering',
        focus: 'Cluster creation and the order-preserving rules inside each cluster.',
      },
      {
        path: 'src/preprocess/dictionary.cpp',
        role: 'Reverse dictionary transform',
        focus: 'How the dictionary is decoded from the stream instead of shipped.',
      },
      {
        path: 'src/models/fxcmv1.cpp',
        role: 'fxcm text expert',
        focus: 'Four word streams, stemmer classes and per-context character rules.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Mixer topology',
        focus: 'Where the byte-mixer output is fed into fxcm via lstmpr/lstmex.',
      },
      {
        path: 'src/mixer/mixer.cpp',
        role: 'Weight-update skipping',
        focus: 'The error-threshold rule that avoids low-value mixer updates.',
      },
      {
        path: 'src/readalike_prepr/article_reorder.h',
        role: 'Reorder and restore',
        focus: 'Page-id sorting on decode and the new article order.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://github.com/kaitz/fx2-cmix.git && cd fx2-cmix',
      },
      {
        label: 'Build',
        command: './build_and_construct_comp.sh',
        note: 'Keep mmap_to_disk = true for a prize-compatible run; false is faster for development.',
      },
      {
        label: 'Encode enwik9',
        command: 'cd run && ./cmix -e enwik9 enwik9.comp',
        note: 'Judging run was ~65 h decompression with ~9.5 GB peak RSS on a Xeon c2-standard-4.',
      },
      {
        label: 'Decode',
        command: './archive9',
      },
    ],
    openQuestions: [
      'No per-change ablation isolates the article order, reverse dictionary and NLP word-stream gains.',
      'The README compressor size is 441,463 bytes while LTCB prints 441,468; the 5-byte difference is unexplained.',
      'Byron Knoll’s exact share of the work is not documented by the authors.',
      'No X/Twitter account was found for either author; no peer-reviewed paper exists.',
    ],
  },
  {
    program: 'fx-cmix',
    templateId: 'winner-fx-cmix',
    authors: ['Kaido Orav'],
    date: '2024-02-02',
    resultBytes: 112_578_322,
    bpc: 0.901,
    compressionFactor: 8.88,
    awardEUR: 6_911,
    improvementPercent: 1.38,
    predecessor: 'fast cmix (114,156,155 B)',
    license: 'GPL-3.0',
    headline:
      'Replaced the 2007-era paq8hp expert with fxcmv1, a Wikipedia-aware model with 30 main predictors.',
    summary:
      'fx-cmix keeps the cmix-hp archive9 pipeline but swaps its oldest major text model for Kaido Orav’s fxcmv1. The new model uses multiple state tables per predictor, splits contexts across 30 main predictors for memory efficiency, parses wiki links, HTTP links, tables, lists, quotes and templates, gates predictors by structural mode, and adds a match model. A 170-cell online LSTM and order-25 PPMd remain in the ensemble.',
    whyItWon: [
      'The dominant text expert was replaced with a model that understands Wikipedia markup and structural modes.',
      'Multiple state tables and 30 memory-efficient predictor groups raise the quality of the largest mixer input.',
      'A match model fills a gap in the old paq8hp design, and faster predictors buy room for more contexts.',
      'The time-limit ruling accepted CPU time below the limit even though wall-clock decompression exceeded it.',
    ],
    architectureSummary:
      'A cmix-hp-style self-extracting archive with article reorder, PHDA9 and WRT preprocessing. fxcmv1 exports 425 predictions into the two-layer mixer; PPMd is order-25 and memory-mapped to disk, and a 170-cell byte LSTM adapts online.',
    stages: [
      {
        name: 'Article order + PHDA9 + WRT',
        detail:
          'The inherited STARLIT/cmix-hp preprocessing chain reorders articles, applies the Wikipedia transform and replaces dictionary words.',
        componentIds: ['enwik9-raw', 'channel-splitter', 'xml-lexer'],
      },
      {
        name: 'fxcmv1 structural predictors',
        detail:
          'Thirty predictor groups cover bracket, quote, first-character, paragraph, column, table, template and link contexts, with per-mode gating.',
        componentIds: ['lz-match', 'ctw'],
      },
      {
        name: 'Multiple state tables + match model',
        detail:
          'Two state tables per predictor improve probability estimation, and a match model provides long-range copying absent from paq8hp.',
        componentIds: ['lz-match'],
      },
      {
        name: 'PPMd + 170-cell LSTM',
        detail:
          'Order-25 PPMd is mapped to ppm.temp; a ~0.4M-parameter byte LSTM adapts with the rest of the ensemble.',
        componentIds: ['byte-rnn', 'sse-apm'],
      },
      {
        name: 'Mixer + arithmetic coder',
        detail:
          'A two-layer logistic mixer with SSE/APM combines 425 fxcm outputs plus the cmix models.',
        componentIds: ['context-mixer', 'range-coder'],
      },
      {
        name: 'archive9',
        detail:
          'The self-extracting archive and deterministic decoder reconstruct enwik9 from the same online updates.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Understand Wikipedia structure',
        detail:
          'fxcmv1 parses links, tables, lists, quotes and templates and gates predictors by the current structural mode.',
        citationIds: ['readme-fxcm'],
      },
      {
        title: 'Split memory across 30 predictors',
        detail:
          'Instead of one monolithic context set, contexts are divided among 30 main predictors to use memory more efficiently.',
        citationIds: ['readme-fxcm'],
      },
      {
        title: 'Add a match model',
        detail:
          'A long-range match predictor fills a capability missing from the old paq8hp model.',
        citationIds: ['readme-fxcm'],
      },
      {
        title: 'A larger expert inside the budget',
        detail:
          'PPMd remains disk-backed and the mixer stays two-layer, keeping the bigger fxcm under the 10 GB limit.',
        citationIds: ['official-result'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official score, memory, time and award.',
      },
      {
        label: 'LTCB entry',
        url: 'https://mattmahoney.net/dc/text.html',
        kind: 'benchmark',
        description: 'Benchmark entry and predecessor context.',
      },
      {
        label: 'kaitz/fx-cmix',
        url: 'https://github.com/kaitz/fx-cmix',
        kind: 'code',
        description: 'Archived source code, GPL-3.0.',
      },
      {
        label: 'fx-cmix README',
        url: 'https://github.com/kaitz/fx-cmix#readme',
        kind: 'writeup',
        description: 'Full change list, platform and results.',
      },
      {
        label: 'Comment period: fx-cmix',
        url: 'https://groups.google.com/g/hutter-prize/c/8NpL3N2MgjI',
        kind: 'group',
        description: 'Official comment thread including the time-limit discussion.',
      },
      {
        label: 'Award announcement',
        url: 'https://groups.google.com/g/Hutter-Prize/c/67P2K8Aona0',
        kind: 'group',
        description: 'Committee announcement of the 1.38% gain.',
      },
      {
        label: 'encode.su discussion',
        url: 'https://encode.su/threads/4161-fx-cmix-(HP)',
        kind: 'forum',
        description: 'Author and community discussion.',
      },
      {
        label: 'fxcm model repository',
        url: 'https://github.com/kaitz/fxcm',
        kind: 'code',
        description: 'Standalone experimental text model that became fxcmv1.',
      },
      {
        label: 'encode.su fxcm thread',
        url: 'https://encode.su/threads/4116-fxcm',
        kind: 'forum',
        description: 'Development thread for the fxcm model.',
      },
      {
        label: 'Scanalyst award commentary',
        url: 'https://scanalyst.fourmilab.ch/t/kaido-oravs-fx-cmix-wins-6911-hutter-prize-award/4300',
        kind: 'article',
        description: 'Independent award commentary.',
      },
      {
        label: 'Kaido Orav on GitHub',
        url: 'https://github.com/kaitz',
        kind: 'github',
        description: 'Author profile; no X/Twitter found.',
      },
      {
        label: 'Kaido Orav on Codeberg',
        url: 'https://codeberg.org/kaitz',
        kind: 'github',
        description: 'Codeberg profile and mirrors.',
      },
    ],
    citations: [
      {
        id: 'readme-fxcm',
        title: 'fx-cmix README — fxcmv1 additions',
        url: 'https://github.com/kaitz/fx-cmix#readme',
        quote:
          'paq8hp model is replaced with fxcmv1 model with fallowing notable additions: Multiple state tables are used in predictors, this allows better predictability. Most contexts are divided between 30 main predictors…',
        locator: 'README.md, submission description',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — fx-cmix entry',
        url: 'https://mattmahoney.net/dc/text.html',
        quote:
          'fx-cmix … is an open source Hutter prize submission by Kaitz, Dec. 4, 2023. It is an optimization of the previous submissions cmix-hp, fast-cmix, and starlit.',
        locator: 'LTCB, fx-cmix entry',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'time-limit',
        title: 'Hutter Prize Google Group — time-limit discussion',
        url: 'https://groups.google.com/g/hutter-prize/c/8NpL3N2MgjI',
        quote:
          'Marcus is permitting fx-cmix because the wall clock time does not greatly exceed the allowable time and the CPU time was well below the allowable time.',
        locator: 'James Bowery, comment thread',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'award-thread',
        title: 'Hutter Prize Google Group — fx-cmix award',
        url: 'https://groups.google.com/g/Hutter-Prize/c/67P2K8Aona0',
        quote:
          'Kaido Orav has just improved 1.38% on the Hutter Prize for Lossless Compression of Human Knowledge with his “fx-cmix” entry.',
        locator: 'Committee announcement',
        sourceType: 'forum',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Kaido Orav | 2.Feb 2024 | fx-cmix | 112’578’322 | 8.88 | 8.9GB | ~50h | 1.38% | 6’911€',
        locator: 'Record table, fx-cmix row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'src/models/fxcmv1.cpp',
        role: 'The new text expert',
        focus:
          'Structural parsers, 30 predictor groups, multiple state tables, match model and the 425 exported predictions.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Mixer assembly',
        focus: 'Two-layer mixer, LSTM and byte-model wiring, and how fxcm outputs enter the ensemble.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'Disk-backed PPMd',
        focus: 'mmap_to_disk and the ppm.temp mapping that keeps RSS under 10 GB.',
      },
      {
        path: 'src/mixer/lstm.cpp',
        role: 'Online LSTM',
        focus: 'The 170-cell byte LSTM and its deterministic adaptation.',
      },
      {
        path: 'src/readalike_prepr/phda9_preprocess.h',
        role: 'Wikipedia transform',
        focus: 'The PHDA9 stream and the small change made for fx-cmix.',
      },
      {
        path: 'src/readalike_prepr/article_reorder.h',
        role: 'Article order',
        focus: 'The inherited reorder and page-id restore path.',
      },
      {
        path: 'src/preprocess/dictionary.cpp',
        role: 'WRT dictionary',
        focus: 'Word replacement and the new dictionary used by fx-cmix.',
      },
      {
        path: 'src/readalike_prepr/self_extract.h',
        role: 'archive9 stub',
        focus: 'How the self-extracting archive launches the decoder.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://github.com/kaitz/fx-cmix.git && cd fx-cmix',
      },
      {
        label: 'Install toolchain',
        command: './install_tools/install_upx.sh\n./install_tools/install_clang-17.sh',
      },
      {
        label: 'Build',
        command: './build_and_construct_comp.sh',
      },
      {
        label: 'Encode enwik9',
        command: 'cd run && ./cmix -e enwik9 enwik9.comp',
        note: 'Budget: ~8.9 GB RAM, ~35 GB disk, ~45 h CPU.',
      },
      {
        label: 'Decode',
        command: './archive9',
      },
    ],
    openQuestions: [
      'No ablation isolates fxcmv1 from the new dictionary, two cmix table changes and the PHDA9 tweak.',
      'Three sizes circulate: official 112,578,322; README 112,585,050; LTCB archive-only 112,142,259.',
      'The wall-clock/CPU-time exception is documented only in the Google Group thread.',
      'No X/Twitter account or peer-reviewed paper was found for Kaido Orav.',
    ],
  },
  {
    program: 'fx2-cmix-T',
    templateId: 'winner-fx2-cmix-t',
    authors: ['Vladimir Ivanov'],
    date: '2026-07-24',
    resultBytes: 100_424_672,
    bpc: 0.803,
    compressionFactor: 9.96,
    awardEUR: 37_300,
    improvementPercent: 7.46,
    predecessor: 'cmix-obias (108,521,870 B)',
    license: 'GPL-3.0',
    headline:
      'Moved the LSTM’s learning outside the scored run: a 6M-parameter, 4-bit transformer shipped as 2.9 MB of weights.',
    summary:
      'fx2-cmix-T keeps fx2-cmix’s entire PAQ/cmix pipeline and replaces its 0.4M-parameter online LSTM with a 6M-parameter transformer trained offline on enwik9. The transformer is a 12-layer, 192-wide model: nine layers use Kimi Delta Attention and three use a 1024-token sliding window. It spends 26 hours on eight RTX 5090s, then ships as 4-bit weights with 8-bit activations and custom AVX2 kernels. At runtime it consumes PPMd’s 205-way distribution as a prior and emits the byte distribution that feeds the mixer.',
    whyItWon: [
      'Training time is not scored, but weights are counted; moving learning offline turns 26 GPU-hours into about 2.9 MB per binary.',
      'The quantized transformer reaches 0.911 nats/byte versus 1.23 nats/byte for the online LSTM it replaces — a ~26% loss reduction.',
      'Kimi linear attention in nine layers plus a 1024-token window keeps the 6M-parameter model fast enough on one CPU core.',
      'The gain is large enough to pay for 5.9 MB of duplicated weights and still cut the official score by 8.1 MB versus cmix-obias.',
    ],
    architectureSummary:
      'The inherited fx2-cmix pipeline still does PHDA9 preprocessing, article reordering, WRT dictionary coding, PPMd, fxcm context mixing and arithmetic coding. The transformer only replaces the online LSTM as the byte-level distribution source; PPMd’s distribution is fed in as a prior at every token.',
    stages: [
      {
        name: 'Inherited fx2-cmix preprocessing',
        detail:
          'Article ordering, PHDA9, WRT and the 205-symbol alphabet are unchanged from the previous record codebase.',
        componentIds: ['enwik9-raw', 'xml-lexer', 'channel-splitter'],
      },
      {
        name: 'PPMd order-25 + fxcm ensemble',
        detail:
          'PPMd’s 205-way prediction is both a conventional model and the transformer’s input prior; fxcm supplies the rest of the context-mixing experts.',
        componentIds: ['lz-match', 'ctw', 'sse-apm'],
      },
      {
        name: '6M-parameter transformer',
        detail:
          'V=205, d_model=192, 12 layers, d_mlp=768, ReLU², RoPE, QK-norm and logit softcap 15. Nine Kimi KDA layers plus three 1024-token sliding-window layers.',
        componentIds: ['byte-rnn'],
      },
      {
        name: 'Int4 × int8 AVX2 inference',
        detail:
          'ParetoQ-style 4-bit weights, 8-bit activations, one bf16 scale per input channel and custom GEMV/attention kernels.',
        componentIds: ['byte-rnn'],
      },
      {
        name: 'Mixer + arithmetic coder',
        detail:
          'The transformer distribution replaces the LSTM feed into the byte mixer; SSE and the arithmetic coder are inherited.',
        componentIds: ['context-mixer', 'range-coder'],
      },
      {
        name: 'archive9',
        detail:
          'A ~3.4 MB compressor produces a ~97 MB self-extracting archive; no GPU is needed at decode time.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Externalize the expensive learning',
        detail:
          'Offline pretraining is legal because only the compressor and archive are scored; 26 GPU-hours become 2.9 MB of weights.',
        citationIds: ['faq-externalize'],
      },
      {
        title: 'Replace the online LSTM, not the pipeline',
        detail:
          'Everything except the LSTM is essentially fx2-cmix; the writeup describes three bug fixes and debug-only changes.',
        citationIds: ['writeup-tldr'],
      },
      {
        title: 'Kimi linear attention buys sequence length',
        detail:
          'Nine of twelve layers use Kimi Delta Attention; only three use a 1024-token sliding window, keeping single-core inference tractable.',
        citationIds: ['spec-architecture'],
      },
      {
        title: 'Four-bit weights with int8 kernels',
        detail:
          'ParetoQ quantization stores roughly 3.81 bits per weight and adds only 2.9 MB to each binary; custom AVX2 kernels reach ~6,464 tokens/s.',
        citationIds: ['writeup-loss', 'spec-architecture'],
      },
      {
        title: 'Specialization is explicit',
        detail:
          'The model is trained for enwik9 and the author states it will compress other data badly without retraining.',
        citationIds: ['writeup-specialized'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official 100,424,672-byte record and €37,300 award.',
      },
      {
        label: 'LTCB entry .0969',
        url: 'https://mattmahoney.net/dc/text.html#0969',
        kind: 'benchmark',
        description: 'S1/S2 split, training summary and hardware note.',
      },
      {
        label: 'astOwOlfo/fx2-cmix-transformer-v1',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1',
        kind: 'code',
        description: 'Source code, training recipes and inference engine.',
      },
      {
        label: 'writeup.md',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/writeup.md',
        kind: 'writeup',
        description: 'Design rationale, quantization, training and three bug fixes.',
      },
      {
        label: 'README',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/README.md',
        kind: 'docs',
        description: 'Build, run and retraining instructions.',
      },
      {
        label: 'Inference SPEC',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/cpp_infer/SPEC.md',
        kind: 'docs',
        description: 'Exact architecture, quantization semantics and kernel contract.',
      },
      {
        label: 'Inference performance report',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/cpp_infer/REPORT.md',
        kind: 'docs',
        description: 'Throughput measurements and per-kernel breakdown.',
      },
      {
        label: 'Shipped model weights',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/tree/main/models',
        kind: 'weights',
        description: 'The 2.9 MB int4 weight file and training checkpoints.',
      },
      {
        label: 'Release binaries',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/releases/tag/binaries',
        kind: 'weights',
        description: 'Post-fix archive9 and cmix binaries.',
      },
      {
        label: 'Testing backlog thread',
        url: 'https://groups.google.com/g/Hutter-Prize/c/4R6tfJaDHPo',
        kind: 'group',
        description: 'Committee filing list and confirmed size.',
      },
      {
        label: 'Current record thread',
        url: 'https://groups.google.com/g/Hutter-Prize/c/R7vhqMl6AjY',
        kind: 'group',
        description: 'Record discussion after the 2026 award.',
      },
      {
        label: 'Award press release',
        url: 'https://spasim.org/docs/HutterPrize/TwentyYearBenchmarkShattered.html',
        kind: 'article',
        description: 'Committee framing of the 7.5% jump.',
      },
      {
        label: 'Hutter Prize FAQ — externalized training',
        url: 'http://prize.hutter1.net/hfaq.htm',
        kind: 'official',
        description: 'How offline transformer training fits the rules.',
      },
      {
        label: 'Hacker News discussion',
        url: 'https://news.ycombinator.com/item?id=49927091',
        kind: 'discussion',
        description: 'Community analysis of the transformer record.',
      },
      {
        label: 'Habr technical summary',
        url: 'https://habr.com/ru/articles/1099624/',
        kind: 'article',
        description: 'Russian-language deep dive on the 6M transformer.',
      },
      {
        label: 'Taco Cohen on X',
        url: 'https://x.com/TacoCohen/status/2123388995736338683',
        kind: 'x',
        description: 'Technical summary comparing the offline transformer entry.',
      },
      {
        label: 'Marcus Hutter on X',
        url: 'https://x.com/mhutter42/status/2105336132779069599',
        kind: 'x',
        description: 'Prize sponsor congratulates the 2026 winners.',
      },
      {
        label: 'Vladimir Ivanov on GitHub',
        url: 'https://github.com/astOwOlfo',
        kind: 'github',
        description: 'Author profile; no personal X/Twitter found.',
      },
      {
        label: 'Vladimir Ivanov on LessWrong',
        url: 'https://www.lesswrong.com/users/vladimir-ivanov',
        kind: 'profile',
        description: 'Author profile.',
      },
      {
        label: 'Public CV repository',
        url: 'https://github.com/astOwOlfo/Resume',
        kind: 'profile',
        description: 'Lists GitHub as the only public web profile.',
      },
      {
        label: 'kaitz/fx2-cmix',
        url: 'https://github.com/kaitz/fx2-cmix',
        kind: 'code',
        description: 'Predecessor codebase; only the LSTM was replaced.',
      },
    ],
    citations: [
      {
        id: 'writeup-tldr',
        title: 'fx2-cmix-transformer writeup — TL;DR',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/writeup.md',
        quote:
          'We replace the LSTM with a transformer with 6 million parameters incorporating modern improvements to the transformer architecture. We train it on 8 RTX 5090 GPUs for 26 hours.',
        locator: 'writeup.md, TL;DR',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'writeup-loss',
        title: 'fx2-cmix-transformer writeup — loss',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/writeup.md',
        quote:
          'The final quantized model has a loss of 0.911 nats per byte, compared to the LSTM’s 1.23 nats per byte.',
        locator: 'writeup.md, results',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'writeup-specialized',
        title: 'fx2-cmix-transformer writeup — specialization',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/writeup.md',
        quote:
          'Note that while previous records are general purpose compressors tuned for enwik9, ours is inherently specialized to enwik9 and will compress anything else badly unless one retrains the transformer.',
        locator: 'writeup.md, limitations',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'spec-architecture',
        title: 'C++ inference SPEC — architecture constants',
        url: 'https://github.com/astOwOlfo/fx2-cmix-transformer-v1/blob/main/cpp_infer/SPEC.md',
        quote:
          'vocabulary_size V = 205, d_model D = 192, n_layers = 12, d_mlp = 768 … layers 3, 7, 11 are vanilla sliding-window attention, the other 9 are Kimi linear attention (KDA).',
        locator: 'cpp_infer/SPEC.md §1',
        sourceType: 'docs',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — entry .0969',
        url: 'https://mattmahoney.net/dc/text.html#0969',
        quote:
          'It is derived from fx2-cmix by replacing the LSTM model with a transformer with 6M parameters pre-trained on enwik9 on 8 RTX 5090 GPUs for 26 hours, adding 2.9 MB to the compressor and decompressor. It does not need a GPU to run.',
        locator: 'LTCB entry .0969',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'faq-externalize',
        title: 'Hutter Prize FAQ — externalized compute',
        url: 'http://prize.hutter1.net/hfaq.htm',
        quote:
          'In July 2026, winner Vladimir Ivanov externalized the high compute demand by pre-training a 6M-parameter Transformer fx2-cmix-transformer off-line.',
        locator: 'FAQ, transformer training discussion',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'Vladimir Ivanov | 24.Jul 2026 | fx2-cmix-T | 100’424’672 | 9.96 | ~10GB | ~50h | 7.46% | 37’300€',
        locator: 'Record table, fx2-cmix-T row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'writeup.md',
        role: 'Design rationale',
        focus:
          'Training schedule, Muon optimizer, ParetoQ quantization, three bug fixes and specialization caveat.',
      },
      {
        path: 'cpp_infer/SPEC.md',
        role: 'Single source of truth for inference',
        focus:
          'Layer layout, KDA/window attention, quantization semantics, weight format and per-kernel math.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Transformer integration',
        focus:
          'PredictorOptions, TransformerByteUpdate, article separator detection and the 2¹⁷-token context split.',
      },
      {
        path: 'cpp_infer/src/opt/model_opt.cpp',
        role: 'Optimized CPU model',
        focus: 'begin_article(), step(token, prior_f16, probs_out) and last_logits().',
      },
      {
        path: 'cpp_infer/src/opt/kda.cpp',
        role: 'Kimi Delta Attention kernel',
        focus: 'The fused linear-attention step and its recurrent state.',
      },
      {
        path: 'cpp_infer/src/opt/attn.cpp',
        role: 'Sliding-window attention',
        focus: 'KV ring buffer for the 1024-token window layers.',
      },
      {
        path: 'pysrc/quantization.py',
        role: 'Quantization-aware training',
        focus: 'ParetoQ int4/int8 scheme and scale handling.',
      },
      {
        path: 'training_recipes/train_6m.py',
        role: 'Offline pretraining',
        focus: '320 bf16 epochs, 256 QAT epochs, 16 fp32 cooldown epochs and Muon.',
      },
      {
        path: 'src/models/fxcmv1.cpp',
        role: 'Inherited CM expert',
        focus: 'The fx2-cmix context-mixing model that still surrounds the transformer.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'PPMd prior',
        focus:
          'Order-25 model, 14 GB mmap, MAP_FIXED remap fix and the distribution fed to the transformer.',
      },
    ],
    reproduce: [
      {
        label: 'Clone and setup',
        command: 'git clone https://github.com/astOwOlfo/fx2-cmix-transformer-v1.git && cd fx2-cmix-transformer-v1 && ./setup.sh',
      },
      {
        label: 'Build',
        command: './build_and_construct_comp.sh',
        note: 'Do not change -mrecip=none; otherwise Intel and AMD archives can become mutually undecodable.',
      },
      {
        label: 'Encode enwik9',
        command: './cmix -e enwik9 enwik9.comp',
        note: 'Judging box: ~37 h compression and ~36.5 h decompression, ~9.7 GB RSS on a Ryzen 9 5900X.',
      },
      {
        label: 'Decode',
        command: './archive9',
      },
      {
        label: 'Retrain (optional)',
        command: './make_training_data.sh\nuv run torchrun --nproc_per_node 8 -m training_recipes.train_6m\nuv run torchrun --nproc_per_node 8 -m training_recipes.quantize\nuv run torchrun --nproc_per_node 8 -m training_recipes.cooldown',
        note: '8× RTX 5090 and about 300 GB of scratch were used for the published recipe.',
      },
    ],
    openQuestions: [
      'No dedicated 30-day comment-period thread was found; review ran through the testing backlog and encode.su.',
      'The official name fx2-cmix-T and the repository name fx2-cmix-transformer are not reconciled by the author.',
      'A post-award bug fix produces 100,420,830 bytes, 3,842 bytes better than the awarded build, but the award stands on the original.',
      'The Intel i7-1165G7 run took about 193 h and exceeded the time limit; the record is effectively AMD-specific.',
      'No public ablation separates architecture gains from 592 epochs of enwik9-specific training.',
      'No personal X/Twitter, LinkedIn or website was found for Vladimir Ivanov.',
    ],
  },
  {
    program: 'cmix-obias',
    templateId: 'winner-cmix-obias',
    authors: ['David Freelan'],
    date: '2026-07-19',
    resultBytes: 108_521_870,
    bpc: 0.868,
    compressionFactor: 9.21,
    awardEUR: 5_240,
    improvementPercent: 1.05,
    predecessor: 'cmix-lex (109,671,639 B)',
    license: 'GPL-3.0',
    headline:
      'A 76% speed campaign funds a wider LSTM, then a frozen terminal-bit head and a zero-byte PPMd prior.',
    summary:
      'cmix-obias keeps the cmix-lex pipeline — PHDA9, article reorder, WRT and payload_lex — and attacks the model budget from two directions. Roughly fifteen composed optimisations make the compressor ~76% faster without skipping updates, which funds a 256-cell byte LSTM instead of 170. A frozen 11,489-parameter bitlstm32 head corrects the final coded bit from 92 causal features, and obias injects PPMd’s byte distribution into the LSTM logits through a compiled constant gate, costing zero archive bytes.',
    whyItWon: [
      'The speed campaign makes a 1.5× wider LSTM affordable while keeping runtime below cmix-lex.',
      'bitlstm32 learns systematic residual structure at the terminal binary decision, where arithmetic coding actually spends bits.',
      'obias adds PPMd’s distribution to the LSTM logits at a constant gate of 0.15, with no shipped weights and no archive cost.',
      'PGO, LTO and UPX shrink the compressor to 459,989 bytes, and the whole result stays inside ~10 GB and ~34 h.',
    ],
    architectureSummary:
      'The cmix-lex preprocessing and coding stack is unchanged. New work sits at the model and systems layers: a faster 256-cell online LSTM, a frozen per-bit correction head, a constant-gate PPMd prior, and a reproducible PGO+LTO build.',
    stages: [
      {
        name: 'Inherited cmix-lex pipeline',
        detail:
          'PHDA9, article reordering, WRT dictionary coding, payload_lex tail reordering and archive9 remain unchanged.',
        componentIds: ['enwik9-raw', 'xml-lexer', 'channel-splitter'],
      },
      {
        name: '256-cell byte LSTM',
        detail:
          'Up from cmix-lex’s 170 cells; flat contiguous matrices, fused gate matvecs, fp16 shadows and SIMD-width-aligned loops.',
        componentIds: ['byte-rnn'],
      },
      {
        name: 'bitlstm32 terminal head',
        detail:
          'Eleven thousand parameters and 92 causal features produce a logit-space correction to the final coded bit; state resets every 64 bits.',
        componentIds: ['sse-apm'],
      },
      {
        name: 'obias PPMd prior',
        detail:
          'A compiled constant gate adds 0.15 · ln(PPMd probability) to the byte-LSTM logits, costing no weights in the archive.',
        componentIds: ['ctw', 'context-mixer'],
      },
      {
        name: 'fxcm + PPMd ensemble',
        detail:
          'The fxcm_v26 context-mixing model and order-25 PPMd continue to adapt online alongside the LSTM.',
        componentIds: ['lz-match', 'range-coder'],
      },
      {
        name: 'archive9',
        detail:
          'A single reproducible PGO+LTO build packages the compressor and self-extracting archive; decode replays the online models.',
        componentIds: ['archive-container', 'decoder', 'roundtrip-verifier'],
      },
    ],
    keyIdeas: [
      {
        title: 'Speed without skipping updates',
        detail:
          'About fifteen composed optimisations — fused gates, huge pages, prefetch, branch-free probing, fp16 shadows — buy capacity instead of cutting model work.',
        citationIds: ['hf-readme'],
      },
      {
        title: 'Spend the headroom on a wider LSTM',
        detail:
          'The byte LSTM grows from 170 to 256 cells, and the record build passes -DLSTM_NUM_CELLS=256.',
        citationIds: ['build-256'],
      },
      {
        title: 'Correct the terminal bit, not just the byte',
        detail:
          'bitlstm32 learns from the compressor’s own residual trace and applies a logit delta to the final probability.',
        citationIds: ['bitlstm-spec'],
      },
      {
        title: 'Inject PPMd for free',
        detail:
          'obias adds a scaled log PPMd prior to the LSTM logits; at record settings the gate is a compile-time constant, so no weights ride along.',
        citationIds: ['submission-obias'],
      },
      {
        title: 'Build engineering is part of the result',
        detail:
          'PGO+LTO+UPX and a shipped profile reduce the compressor binary and make the judged build reproducible.',
        citationIds: ['hf-readme'],
      },
    ],
    links: [
      {
        label: 'Hutter Prize record table',
        url: 'https://hutter1.net/prize',
        kind: 'official',
        description: 'Official 108,521,870-byte result and €5,240 award.',
      },
      {
        label: 'LTCB entry #1080',
        url: 'https://mattmahoney.net/dc/text.html#1080',
        kind: 'benchmark',
        description: 'AMD/Intel builds, timing and memory.',
      },
      {
        label: 'dfreelan/cmix-obias',
        url: 'https://huggingface.co/dfreelan/cmix-obias',
        kind: 'code',
        description: 'Hugging Face repository with source, artifacts and datasets.',
      },
      {
        label: 'SUBMISSION.md',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/SUBMISSION.md',
        kind: 'writeup',
        description: 'Algorithmic description and measured result table.',
      },
      {
        label: 'BUILD.md',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/BUILD.md',
        kind: 'docs',
        description: 'Exact defines, toolchain and roundtrip recipe.',
      },
      {
        label: 'BITLSTM32_SPEC.md',
        url: 'https://huggingface.co/dfreelan/cmix-obias/blob/main/cmix-obias/BITLSTM32_SPEC.md',
        kind: 'docs',
        description: 'Feature set, training protocol and head architecture.',
      },
      {
        label: 'Imported speed changes',
        url: 'https://huggingface.co/dfreelan/cmix-obias/blob/main/cmix-obias/IMPORTED_SPEED_CHANGES.md',
        kind: 'docs',
        description: 'Per-step speedup table and rejected optimisations.',
      },
      {
        label: 'Shipped fp16 head weights',
        url: 'https://huggingface.co/dfreelan/cmix-obias/blob/main/cmix-obias/models/bitlstm32/refit_golden256_fp16.blob',
        kind: 'weights',
        description: '23,002-byte bitlstm32 weight blob.',
      },
      {
        label: 'Head training blocks',
        url: 'https://huggingface.co/datasets/dfreelan/cmix-head-blocks',
        kind: 'weights',
        description: 'Dataset used to train the terminal correction head.',
      },
      {
        label: 'Residual blocks dataset',
        url: 'https://huggingface.co/datasets/dfreelan/tte-cmix-residual-blocks',
        kind: 'weights',
        description: 'Compressor residual traces used for offline fitting.',
      },
      {
        label: 'Testing backlog thread',
        url: 'https://groups.google.com/g/Hutter-Prize/c/4R6tfJaDHPo',
        kind: 'group',
        description: 'Committee filing list and author-reported score.',
      },
      {
        label: 'Current record thread',
        url: 'https://groups.google.com/g/Hutter-Prize/c/R7vhqMl6AjY',
        kind: 'group',
        description: 'Record discussion and award context.',
      },
      {
        label: 'Award press release',
        url: 'https://spasim.org/docs/HutterPrize/TwentyYearBenchmarkShattered.html',
        kind: 'article',
        description: 'Committee framing of the three 2026 awards.',
      },
      {
        label: 'Hacker News discussion',
        url: 'https://news.ycombinator.com/item?id=49927091',
        kind: 'discussion',
        description: 'Community analysis of the 2026 records.',
      },
      {
        label: 'Habr technical summary',
        url: 'https://habr.com/ru/articles/1099624/',
        kind: 'article',
        description: 'Secondary deep dive on the 2026 entries.',
      },
      {
        label: 'David Freelan on Hugging Face',
        url: 'https://huggingface.co/dfreelan',
        kind: 'github',
        description: 'Author profile and model/dataset repositories.',
      },
      {
        label: 'David Freelan on GitHub',
        url: 'https://github.com/dfreelan',
        kind: 'github',
        description: 'Author profile.',
      },
      {
        label: 'David Freelan on LinkedIn',
        url: 'https://www.linkedin.com/in/david-freelan-2224081a',
        kind: 'linkedin',
        description: 'Author profile.',
      },
      {
        label: 'Employer profile — NE2NE',
        url: 'https://www.ne2ne.com/press/david-freelan-hutter-prize',
        kind: 'press',
        description: 'Employer announcement; Head of Machine Learning.',
      },
      {
        label: 'blahem/cmix-lex',
        url: 'https://github.com/blahem/cmix-lex',
        kind: 'code',
        description: 'Predecessor pipeline retained by cmix-obias.',
      },
    ],
    citations: [
      {
        id: 'hf-readme',
        title: 'cmix-obias README — what is new',
        url: 'https://huggingface.co/dfreelan/cmix-obias',
        quote:
          'New in this work: a ~+76% CPU speed campaign (~15 composed optimizations, no update-skipping), a 256-cell byte-LSTM mixer funded by that headroom, the “bitlstm32” offline-trained fp16 correction head (23,002 B weights), the “obias” PPMd out…',
        locator: 'Hugging Face README, overview',
        sourceType: 'readme',
        accessed: '2026-12-01',
      },
      {
        id: 'submission-pipeline',
        title: 'cmix-obias SUBMISSION — inherited pipeline',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/SUBMISSION.md',
        quote:
          'The cmix-lex pipeline — PHDA9 preprocessing, article reordering, WRT dictionary transform, payload_lex tail transform, cmix/PAQ CM coder, self-extracting archive9 — is retained unchanged.',
        locator: 'SUBMISSION.md, pipeline',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'submission-obias',
        title: 'cmix-obias SUBMISSION — obias',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/SUBMISSION.md',
        quote:
          'at every byte boundary the byte-LSTM’s output logits receive +0.15 · ln(max(p_PPMd, 1e-6)) — a compiled constant-gate prior that costs ZERO archive bytes and ~256 adds per byte.',
        locator: 'SUBMISSION.md, obias section',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'submission-score',
        title: 'cmix-obias SUBMISSION — score breakdown',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/SUBMISSION.md',
        quote:
          'cmix binary + head weights (S1) 459,989 + 23,002 = 482,991 … S = S1 + S2 = 108,492,825',
        locator: 'SUBMISSION.md, result table',
        sourceType: 'writeup',
        accessed: '2026-12-01',
      },
      {
        id: 'ltcb',
        title: 'Large Text Compression Benchmark — entry #1080',
        url: 'https://mattmahoney.net/dc/text.html#1080',
        quote:
          'cmix-obias is a Hutter prize entry (awarded Sept. 30, 2026) by David Freelan derived from cmix-lex with some optimizations. Two builds were submitted from the same source code as Linux self extracting archives (archive9), one for AMD hardware on July 19 2026 and an update for Intel hardware on Aug. 11, 2026.',
        locator: 'LTCB entry #1080',
        sourceType: 'benchmark',
        accessed: '2026-12-01',
      },
      {
        id: 'build-256',
        title: 'cmix-obias BUILD — LSTM width',
        url: 'https://huggingface.co/dfreelan/cmix-obias/raw/main/BUILD.md',
        quote:
          '256-cell byte-LSTM mixer (-DLSTM_NUM_CELLS=256; cmix-lex uses a smaller LSTM)',
        locator: 'BUILD.md, record build defines',
        sourceType: 'docs',
        accessed: '2026-12-01',
      },
      {
        id: 'bitlstm-spec',
        title: 'BITLSTM32_SPEC — terminal correction head',
        url: 'https://huggingface.co/dfreelan/cmix-obias/blob/main/cmix-obias/BITLSTM32_SPEC.md',
        quote: 'Model: shuffle_v2_lstm32_seq64_all_no_xml (continuous variant), 11,489 parameters.',
        locator: 'BITLSTM32_SPEC.md, model',
        sourceType: 'docs',
        accessed: '2026-12-01',
      },
      {
        id: 'official-result',
        title: '500’000€ Prize — official record table',
        url: 'https://hutter1.net/prize',
        quote:
          'David Freelan | 19.Jul 2026 | cmix-obias | 108’521’870 | 9.21 | ~10GB | ~50h | 1.05% | 5’240€',
        locator: 'Record table, cmix-obias row',
        sourceType: 'official',
        accessed: '2026-12-01',
      },
    ],
    codeMap: [
      {
        path: 'SUBMISSION.md',
        role: 'Algorithmic paper substitute',
        focus:
          'Four changes, measured resources, AMD-build caveat and the score table.',
      },
      {
        path: 'BUILD.md',
        role: 'Record build recipe',
        focus: 'Exact defines, clang 17.0.6, UPX 5.1.1, PGO profile and roundtrip check.',
      },
      {
        path: 'src/predictor.cpp',
        role: 'Model assembly',
        focus:
          'LSTM_NUM_CELLS 170 → 256, AddPPMD(order 25, 14000), AddMixers and Predict.',
      },
      {
        path: 'src/models/bitlstm32-head.cpp',
        role: 'Terminal bit head',
        focus: 'Adjust(base_p, stage1, 25, m1raw, override), Observe(bit) and the 92 features.',
      },
      {
        path: 'src/models/obias-prior.cpp',
        role: 'PPMd prior injection',
        focus: 'Advance(byte, p256/Bias) and the constant-gate path.',
      },
      {
        path: 'src/mixer/lstm.cpp',
        role: '256-cell byte LSTM',
        focus: 'Fused gates, fp16 shadow weights, LLIF12 initialization and BPTT histories.',
      },
      {
        path: 'src/mixer/byte-mixer.cpp',
        role: 'LSTM output injection',
        focus: 'Where the 256-float bias row folds into the byte mixer.',
      },
      {
        path: 'src/coder/encoder.cpp',
        role: 'Coder symmetry',
        focus: 'The head applies only to the coded bit, keeping encode/decode identical.',
      },
      {
        path: 'src/models/ppmd.cpp',
        role: 'PPMd + obias source',
        focus: 'Order-25 PPMd, 14 GB mmap and the distribution fed to obias.',
      },
      {
        path: 'src/r1_reorder_transform.cpp',
        role: 'payload_lex tail transform',
        focus: 'The inherited reversible metadata reorder.',
      },
      {
        path: 'tools/head_refit/refit_continuous_lstm32.py',
        role: 'Offline head fitting',
        focus: 'Feature builder, training protocol and held-out block check.',
      },
      {
        path: 'tools/export_bitlstm32_blob.py',
        role: 'Weight export',
        focus: 'Conversion of the fitted head into the shipped 23,002-byte fp16 blob.',
      },
    ],
    reproduce: [
      {
        label: 'Clone',
        command: 'git clone https://huggingface.co/dfreelan/cmix-obias && cd cmix-obias',
      },
      {
        label: 'Build record configuration',
        command:
          'make cmix KH_BITLSTM32=1 KH_OBIAS=1 KH_BITLSTM32_ARCHIVE=1',
        note:
          'Record defines: SEED=923, UPDATE_LIMIT=3000, LSTM_NUM_CELLS=256, KH_OBIAS_CONST_GATE=0.15f.',
      },
      {
        label: 'Encode enwik9',
        command: './cmix -e enwik9 enwik9.comp',
        note:
          'Judging box: ~33.9 h compression, ~33.3 h decompression, ~9.84 GB RSS on a Ryzen 9 5900X.',
      },
      {
        label: 'Decode',
        command: './archive9',
        note: 'Expected md5: e206c3450ac99950df65bf70ef61a12d.',
      },
      {
        label: 'Estimate-table self-check',
        command: 'tools/estprobe',
        note: 'Fails loudly if rcpps/rsqrtps semantics differ from the judging environment.',
      },
    ],
    openQuestions: [
      'The prize page reports 108,521,870 while the author and LTCB report 108,492,825; the 29,045-byte gap is unexplained.',
      'No public ablation separates the 256-cell LSTM, bitlstm32, obias and PGO/LTO contributions.',
      'BITLSTM32_SPEC describes a 45,980-byte f32 blob while the shipped fp16 blob is 23,002 bytes.',
      'At record settings obias is a compiled constant gate, not the learned-net variant described in parts of the code.',
      'No dedicated 30-day comment-period thread exists for cmix-obias.',
      'No personal X/Twitter account was found for David Freelan.',
    ],
  },
]

export const winnerResearchByProgram: Record<string, WinnerResearch> = winnerResearch.reduce(
  (acc, record) => {
    acc[record.program] = record
    return acc
  },
  {} as Record<string, WinnerResearch>,
)

export function getWinnerResearch(program: string | undefined): WinnerResearch | null {
  if (!program) return null
  return winnerResearchByProgram[program] ?? null
}
