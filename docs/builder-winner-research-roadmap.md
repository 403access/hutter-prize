# Builder Winner Research Sidebar — Roadmap

> **Goal:** Add a permanent far-right research sidebar to the `/builder` page that fully
> dissects every winning Hutter Prize build: what it is, how it works, why it won, where the
> source code and weights live, where the community discussed it, who built it, and exactly
> which passages support each claim.

This document is the working plan. Each unchecked subtask is committed independently as it
lands.

---

## 1. Research foundation

### 1.1 Verify official results and lineage
- [ ] Capture winner, date, bytes, bpc, factor, award, predecessor and status from the
      official Hutter Prize page.
- [ ] Cross-check each entry against the Large Text Compression Benchmark (LTCB).
- [ ] Map the dependency lineage between winners (`cmix` → `fast cmix` → `fx-cmix` →
      `fx2-cmix` → `cmix-lex` → `cmix-obias` → `fx2-cmix-T`).

### 1.2 Per-winner build dissection
For every winner below, collect architecture, preprocessing, predictor set, mixer,
entropy coder, container, training/online adaptation, memory/CPU budget, and the exact
reason it improved on its predecessor.

- [ ] `fx2-cmix-T` — Vladimir Ivanov
- [ ] `cmix-obias` — David Freelan
- [ ] `cmix-lex` — Ibrahim Marcouch & Kaido Orav
- [ ] `fx2-cmix` — Kaido Orav & Byron Knoll
- [ ] `fx-cmix` — Kaido Orav
- [ ] `fast cmix` — Saurabh Kumar
- [ ] `starlit` — Artemiy Margaritov

### 1.3 Source and community links
- [ ] Source code repositories and mirrors.
- [ ] Submission writeups and README passages.
- [ ] Model weights / checkpoints where published.
- [ ] Official Hutter Prize Google Group comment-period threads.
- [ ] `encode.su` discussion threads.
- [ ] Papers, blog posts, LessWrong, Reddit, Hacker News and press coverage.
- [ ] Author profiles: GitHub, X/Twitter, LinkedIn, personal sites — explicitly mark
      “not found” when no public profile exists.
- [ ] Licences and reproduction commands.

### 1.4 Citation ledger
- [ ] Every high-value claim gets a source title, URL, accessed date and a short exact
      quotation or precise passage reference.
- [ ] Mark inference and open questions separately from cited facts.

---

## 2. Research data layer

### 2.1 Schema
- [ ] Add typed models for winners, sources, citations, code maps and link groups.
- [ ] Include a stable `program` key that joins the research record to
      `builderTemplates` and `hutterData.enwik9Records`.
- [ ] Model link kinds: code, writeup, weights, paper, forum, social, profile, press,
      benchmark.

### 2.2 Dataset
- [ ] Add one fully populated record per winner.
- [ ] Add an explicit empty state for the custom pipeline template.
- [ ] Add source-code reading order: files, functions, classes and what to look for.
- [ ] Add “why it won” and “what to reproduce” summaries.

### 2.3 Integrity
- [ ] Validate that every template with `kind: winner` has a research record.
- [ ] Add unit tests for schema completeness and join integrity.
- [ ] Avoid dead or guessed links; record uncertainty in the data.

---

## 3. Right research sidebar UI

### 3.1 Builder layout
- [ ] Extend the builder to four columns: component palette, canvas, inspector, research.
- [ ] Keep the canvas usable at 1280–1920 px.
- [ ] Preserve the existing stacked responsive layout below 1100 px.
- [ ] Add a collapse/expand control for the research sidebar.

### 3.2 Sidebar shell
- [ ] Header with winner program, author, date and result.
- [ ] Sticky in-panel section navigation (Overview / Architecture / Evidence / Links /
      Reproduce).
- [ ] Scrollable body with keyboard and screen-reader friendly landmarks.
- [ ] Empty state when the custom template is active.

### 3.3 Content sections
- [ ] **Verdict:** result delta, award, predecessor and why it won.
- [ ] **Architecture:** pipeline map linked to the loaded canvas components.
- [ ] **Key ideas:** ranked list of the changes that produced the gain.
- [ ] **Evidence:** citations with exact quoted passages and source links.
- [ ] **Links:** grouped code, writeup, weights, papers, forums, social/profiles and press.
- [ ] **Reproduce:** reading order and commands.
- [ ] **Open questions:** unresolved details and missing public information.

### 3.4 Selection behaviour
- [ ] Selecting a winner template loads its graph and its research sidebar together.
- [ ] Selecting the custom template clears the winner research view.
- [ ] Deep-linkable sources open in a new tab with `rel="noreferrer"`.

---

## 4. Verification and polish

### 4.1 Automated checks
- [ ] Unit tests for research lookup, sidebar rendering, citations and empty state.
- [ ] E2E test: open `/builder`, select a winner, assert research content and links.
- [ ] Build and type-check clean.

### 4.2 UX polish
- [ ] Dark and light theme review.
- [ ] Long-URL and long-quote overflow handling.
- [ ] Accessible link labels and focus states.
- [ ] Responsive screenshots at 1440 px and 1280 px.

---

## Commit plan

| # | Subtask | Commit |
|---|---------|--------|
| 0 | Roadmap | `docs: add winner research sidebar roadmap` |
| 1 | Research schema + dataset | `feat(webapp): add winner research dataset` |
| 2 | Integrity tests | `test(webapp): validate winner research records` |
| 3 | Research sidebar UI | `feat(webapp): add winner research sidebar` |
| 4 | Builder integration + layout | `feat(webapp): wire research sidebar into builder` |
| 5 | E2E + accessibility polish | `test(webapp): cover winner research sidebar` |

## Definition of done

- `/builder` renders a far-right research sidebar for every winner template.
- Every winner has source, writeup, forum and author links where public versions exist.
- Key claims carry citations with exact quoted passages and URLs.
- The custom template shows a clear “select a winner” empty state.
- The sidebar works in both themes, on desktop and stacked layouts.
- Unit, e2e and production build all pass.
