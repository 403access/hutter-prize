# Task 01-03 — SPO knowledge-graph extractor

- **Topic:** 01-preprocessor · **Phase:** 1 · **Status:** planned
- **Depends on:** 01-02 · **Enables:** 03-01, 05-03

## Objective

Extract explicit **facts** — `(Subject, Predicate, Object)` triples — from infoboxes,
categories and clear pattern sentences, and store them in a compact knowledge graph so each
fact is stored **once** rather than repeated across intro, infobox, categories and linked
articles.

## Scope

- Triples from `{{Infobox …}}` fields, category membership, and head-pattern sentences.
- String interning of entities/predicates (`sym_id:u32`) with a literal-vs-symbol flag.
- Incremental deduplication of repeated triples.

## Interfaces

```text
SpoTriple { subject_sym: u32, predicate_sym: u32, object_sym_or_lit: u32, source: u8 }
Graph { triples: Vec<SpoTriple>, string_table: SymbolTable }
```

## Budget

- Graph tables stored as compact adjacency/columns; sized by dedup, not by occurrence.

## Acceptance criteria

- Identical facts deduplicated to a single triple (no information loss).
- Graph serialization round-trips (feeds `.hpir`).

## Risks

- Over-extraction inflates the graph — prune low-reuse triples later (05-03).
