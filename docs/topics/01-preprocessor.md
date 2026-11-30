# Topic 1 — Pre-Processor (`hp-pre`)

> **Phase:** 1 · **Module:** `hp-pre` · **Milestone:** M1 — Structural parse
> **Budget:** ≤ 2.5 GB RAM · ~6–10 h single-core CPU

## Purpose

Break the highly redundant MediaWiki-XML dump into **separate, homogeneous channels**
instead of treating it as one flat byte stream. Equal kinds of data (timestamps, user IDs,
infobox fields, prose) cluster together, which drastically lowers entropy before any
statistical model runs.

The pre-processor outputs the intermediate representation `.hpir` containing a
**symbol table**, a **metadata stream**, a **wikitext AST**, an **SPO knowledge graph** and
an **exact-patch stream** that preserves every non-canonical deviation.

## Scope

- Streaming, zero-copy XML/MediaWiki lexer (arena-backed, 4 MB chunks).
- Typed wikitext AST for templates, internal links, headings, tables and facts.
- SPO (Subject–Predicate–Object) triple extraction plus string interning.
- Canonical normalization with a residual patch channel for byte-exact reconstruction.

## Subtasks

| ID | Subtask | Output channel |
|----|---------|----------------|
| 01-01 | Streaming XML/MediaWiki lexer | token streams (`title`, `ns`, `id`, `timestamp`, `contributor`, `comment`, `text`) |
| 01-02 | Wikitext AST builder | `AstNode` records |
| 01-03 | SPO knowledge-graph extractor | `SpoTriple` records + symbol table |
| 01-04 | Canonical normalization & exact patches | `PatchOp` residual stream |

## Interfaces

- **Input:** raw `enwik9` (MediaWiki-XML), streamed in 4 MB chunks.
- **Output:** `.hpir` — Little-endian typed binary records (see 00-03).
- **Verification:** `reconstruct_from_ir(ir) == original_slice` for every chunk.

## Acceptance criteria

- Deterministic: identical input → identical `.hpir` bytes.
- Every XML tag/entity/whitespace variant round-trips via the canonical form + patches.
- Graph deduplication removes repeated facts without information loss.
