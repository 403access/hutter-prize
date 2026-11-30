const RECORD = {
  author: 'Vladimir Ivanov',
  program: 'fx2-cmix-T',
  date: '2026-07-24',
  totalBytes: 100_424_672,
  factor: 9.96,
  bpc: 0.803,
}

const PIPELINE = [
  {
    name: 'hp-pre',
    title: 'Structure & knowledge decomposition',
    body: 'Deterministically split the MediaWiki-XML dump into homogeneous channels — metadata, wikitext AST, SPO knowledge graph and exact patches — so facts are stored once.',
  },
  {
    name: 'hp-dsl',
    title: 'Pattern & program synthesis',
    body: 'Encapsulate regular structures (lists, tables, series) into compact generator bytecode, emitted only when the program plus its residuals is smaller than a direct encoding.',
  },
  {
    name: 'hp-mix',
    title: 'Neuro-symbolic prediction & coding',
    body: 'Combine graph priors, a compact online sequence model and a context mixer, then write the result with a range/arithmetic coder into archive.hp.',
  },
]

export default function App() {
  return (
    <div className="site">
      <header className="nav">
        <div className="nav-inner">
          <span className="logo">hutter-prize</span>
          <nav className="links">
            <a href="#architecture">Architecture</a>
            <a href="#data">Data</a>
            <a href="#roadmap">Roadmap</a>
            <a className="btn" href="#start">
              Explore the pipeline
            </a>
          </nav>
        </div>
      </header>

      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow">Lossless compression of human knowledge</p>
          <h1>
            Compress a gigabyte of Wikipedia <span>below 100 MB</span>
          </h1>
          <p className="lede">
            The Hutter Prize rewards squeezing <code>enwik9</code> — 1,000,000,000 bytes of a
            frozen 2006 Wikipedia dump — into the smallest possible archive, on a single CPU
            core, under 50 hours and 10 GB RAM. Our neuro-symbolic pipeline targets{' '}
            <strong>&lt; 70–80 MB</strong>.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="#start">
              Explore the pipeline →
            </a>
            <a className="btn" href="#data">
              See the data
            </a>
          </div>
        </div>
      </section>

      <section className="stats" id="data">
        <div className="stats-inner">
          <div className="stat">
            <div className="num">{(RECORD.totalBytes / 1024 / 1024).toFixed(1)} MB</div>
            <div className="lbl">current record</div>
          </div>
          <div className="stat">
            <div className="num">{RECORD.factor}×</div>
            <div className="lbl">compression factor</div>
          </div>
          <div className="stat">
            <div className="num">{RECORD.bpc} bpc</div>
            <div className="lbl">bits per byte</div>
          </div>
          <div className="stat">
            <div className="num">€500k</div>
            <div className="lbl">prize pool</div>
          </div>
        </div>
        <p className="stats-note">
          Record by {RECORD.author} · {RECORD.program} · {RECORD.date}. Prize = €500,000 × (1 −
          S/L) per ≥1% gain.
        </p>
      </section>

      <section className="section" id="architecture">
        <div className="section-inner">
          <h2>Three layers, not one big network</h2>
          <p className="section-sub">
            Brute-force transformers can't fit the contest limits — their weights alone exceed
            100 MB. Instead we switch from statistical prediction to structural, symbolic and
            causal knowledge compression.
          </p>
          <div className="cards">
            {PIPELINE.map((p) => (
              <div className="card" key={p.name}>
                <code className="mod">{p.name}</code>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section alt" id="roadmap">
        <div className="section-inner">
          <h2>A modular, byte-exact system design</h2>
          <p className="section-sub">
            Seven topics, twenty-four tasks — from deterministic arenas and I/O, through the
            pre-processor, DSL synthesizer and mixer, to QA gates and release packaging. Every
            stage is mirrored by a deterministic decoder and verified bit-for-bit with SHA-256.
          </p>
        </div>
      </section>

      <section className="cta" id="start">
        <div className="cta-inner">
          <h2>Analyze the pipeline interactively</h2>
          <p>
            Explore the roadmap, visualize the data processing, and swap components of the
            architecture to compare scenarios.
          </p>
          <div className="hero-actions">
            <a className="btn primary" href="../app/">
              Open the pipeline explorer →
            </a>
            <a className="btn" href="../docs/roadmap">
              Read the docs
            </a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <span>Hutter Prize · lossless compression of human knowledge · data from prize.hutter1.net</span>
      </footer>
    </div>
  )
}
