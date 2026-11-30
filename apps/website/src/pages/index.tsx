import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Heading from '@theme/Heading';
import styles from './index.module.css';

const STATS = [
  { value: '100.4 MB', label: 'current record (fx2-cmix-T)' },
  { value: '9.96×', label: 'compression factor' },
  { value: '0.803', label: 'bits per byte' },
  { value: '€500k', label: 'prize pool' },
];

const LAYERS = [
  {
    module: 'hp-pre',
    title: 'Structure & knowledge decomposition',
    body: 'Split MediaWiki-XML into homogeneous channels — metadata, wikitext AST, SPO knowledge graph and exact patches.',
  },
  {
    module: 'hp-dsl',
    title: 'Pattern & program synthesis',
    body: 'Encapsulate regular structures into compact generator bytecode, emitted only when it saves space.',
  },
  {
    module: 'hp-mix',
    title: 'Neuro-symbolic prediction & coding',
    body: 'Combine graph priors, an online sequence model and a context mixer, then code with rANS.',
  },
];

function HomepageHeader() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <header className={styles.hero}>
      <div className="container">
        <Heading as="h1" className={styles.heroTitle}>
          Compress human knowledge below 100 MB
        </Heading>
        <p className={styles.heroSubtitle}>{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          <Link className="button button--primary button--lg" to="/docs/roadmap">
            Read the roadmap
          </Link>
          <Link className="button button--secondary button--lg" to="/app/">
            Open the pipeline explorer
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home() {
  return (
    <Layout title="Home" description="Neuro-symbolic lossless compression of enwik9 for the Hutter Prize.">
      <HomepageHeader />
      <main>
        <section className={styles.stats}>
          <div className="container">
            <div className={styles.statGrid}>
              {STATS.map((s) => (
                <div className={styles.stat} key={s.label}>
                  <div className={styles.statValue}>{s.value}</div>
                  <div className={styles.statLabel}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className="container">
            <Heading as="h2" className={styles.sectionTitle}>
              Three layers, not one big network
            </Heading>
            <div className={styles.cardGrid}>
              {LAYERS.map((l) => (
                <div className={styles.card} key={l.module}>
                  <code className={styles.module}>{l.module}</code>
                  <h3>{l.title}</h3>
                  <p>{l.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
