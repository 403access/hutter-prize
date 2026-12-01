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
- [x] Capture winner, date, bytes, bpc, factor, award, predecessor and status from the
      official Hutter Prize page.
- [x] Cross-check each entry against the Large Text Compression Benchmark (LTCB).
- [x] Map the dependency lineage between winners (`cmix` → `fast cmix` → `fx-cmix` →
      `fx2-cmix` → `cmix-lex` → `cmix-obias` → `fx2-cmix-T`).

### 1.2 Per-winner build dissection
For every winner below, collect architecture, preprocessing, predictor set, mixer,
entropy coder, container, training/online adaptation, memory/CPU budget, and the exact
reason it improved on its predecessor.

- [x] `fx2-cmix-T` — Vladimir Ivanov
- [x] `cmix-obias` — David Freelan
- [x] `cmix-lex` — Ibrahim Marcouch & Kaido Orav
- [x] `fx2-cmix` — Kaido Orav & Byron Knoll
- [x] `fx-cmix` — Kaido Orav
- [x] `fast cmix` — Saurabh Kumar
- [x] `starlit` — Artemiy Margaritov

### 1.3 Source and community links
- [x] Source code repositories and mirrors.
- [x] Submission writeups and README passages.
- [x] Model weights / checkpoints where published.
- [x] Official Hutter Prize Google Group comment-period threads.
- [x] `encode.su` discussion threads.
- [x] Papers, blog posts, LessWrong, Reddit, Hacker News and press coverage.
- [x] Author profiles: GitHub, X/Twitter, LinkedIn, personal sites — explicitly mark
      “not found” when no public profile exists.
- [x] Licences and reproduction commands.

### 1.4 Citation ledger
- [x] Every high-value claim gets a source title, URL, accessed date and a short exact
      quotation or precise passage reference.
- [x] Mark inference and open questions separately from cited facts.

---

## 2. Research data layer

### 2.1 Schema
- [x] Add typed models for winners, sources, citations, code maps and link groups.
- [x] Include a stable `program` key that joins the research record to
      `builderTemplates` and `hutterData.enwik9Records`.
- [x] Model link kinds: code, writeup, weights, paper, forum, social, profile, press,
      benchmark.

### 2.2 Dataset
- [x] Add one fully populated record per winner.
- [x] Add an explicit empty state for the custom pipeline template.
- [x] Add source-code reading order: files, functions, classes and what to look for.
- [x] Add “why it won” and “what to reproduce” summaries.

### 2.3 Integrity
- [x] Validate that every template with `kind: winner` has a research record.
- [x] Add unit tests for schema completeness and join integrity.
- [x] Avoid dead or guessed links; record uncertainty in the data.

---

## 3. Right research sidebar UI

### 3.1 Builder layout
- [x] Extend the builder to four columns: component palette, canvas, inspector, research.
- [x] Keep the canvas usable at 1280–1920 px.
- [x] Preserve the existing stacked responsive layout below 1100 px.
- [x] Add a collapse/expand control for the research sidebar.

### 3.2 Sidebar shell
- [x] Header with winner program, author, date and result.
- [x] Sticky in-panel section navigation (Overview / Architecture / Evidence / Links /
      Reproduce).
- [x] Scrollable body with keyboard and screen-reader friendly landmarks.
- [x] Empty state when the custom template is active.

### 3.3 Content sections
- [x] **Verdict:** result delta, award, predecessor and why it won.
- [x] **Architecture:** pipeline map linked to the loaded canvas components.
- [x] **Key ideas:** ranked list of the changes that produced the gain.
- [x] **Evidence:** citations with exact quoted passages and source links.
- [x] **Links:** grouped code, writeup, weights, papers, forums, social/profiles and press.
- [x] **Reproduce:** reading order and commands.
- [x] **Open questions:** unresolved details and missing public information.

### 3.4 Selection behaviour
- [x] Selecting a winner template loads its graph and its research sidebar together.
- [x] Selecting the custom template clears the winner research view.
- [x] Deep-linkable sources open in a new tab with `rel="noreferrer"`.

---

## 4. Verification and polish

### 4.1 Automated checks
- [x] Unit tests for research lookup, sidebar rendering, citations and empty state.
- [x] E2E test: open `/builder`, select a winner, assert research content and links.
- [x] Build and type-check clean.

### 4.2 UX polish
- [x] Dark and light theme review.
- [x] Long-URL and long-quote overflow handling.
- [x] Accessible link labels and focus states.
- [x] Responsive screenshots at 1440 px and 1280 px.

---

## Commit plan

| # | Subtask | Commit |
|---|---------|--------|
| 0 | Roadmap | `7e3b340 docs: add winner research sidebar roadmap` |
| 1 | Research schema | `07a18fb feat(webapp): add winner research schema` |
| 2 | Sidebar shell | `7771ef6 feat(webapp): add winner research sidebar shell` |
| 3 | Builder integration + layout | `1f5263a feat(webapp): integrate winner research sidebar` |
| 4 | Research dataset | `c5c7884 feat(webapp): add winner research dataset` |
| 5 | Integrity tests | `eeee0f8 test(webapp): validate winner research records` |
| 6 | Component tests | `c162432 test(webapp): cover winner research sidebar` |
| 7 | E2E coverage | `bf82161 test(webapp): e2e cover winner research sidebar` |

## Definition of done

- `/builder` renders a far-right research sidebar for every winner template.
- Every winner has source, writeup, forum and author links where public versions exist.
- Key claims carry citations with exact quoted passages and URLs.
- The custom template shows a clear “select a winner” empty state.
- The sidebar works in both themes, on desktop and stacked layouts.
- Unit, e2e and production build all pass.
