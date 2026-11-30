# Task 01-02 — Wikitext AST builder

- **Topic:** 01-preprocessor · **Phase:** 1 · **Status:** planned
- **Depends on:** 01-01 · **Enables:** 01-03, 02-01

## Objective

Parse wikitext into a **typed abstract syntax tree** separating structure from prose so
markup syntax (`{{Infobox …}}`, `[[Link|Alias]]`, `== Heading ==`, `{| … |}` tables) is no
longer modelled as raw characters.

## Scope

- Node kinds: `TEXT_SPAN`, `TEMPLATE`, `INTERNAL_LINK`, `HEADING`, `TABLE_BLOCK`,
  `FACT_REF`.
- String interning of titles, template names, links, categories and frequent lexemes.
- Lowercase/label resolution for links (same / lowercase / custom label).

## Interfaces

```text
AstNode { kind: u8, payload: … }
  TEXT_SPAN       { text_sym_or_raw_len, bytes }
  TEMPLATE        { name_sym, param_count, (key_sym, val_ref)* }
  INTERNAL_LINK   { target_sym, label_mode }
  HEADING         { level: 2..6, title_ref }
  TABLE_BLOCK     { row_count, col_count, cells_ref }
```

## Budget

- Part of the ≤2.5 GB / ~6–10 h pre-processor envelope.

## Acceptance criteria

- `reconstruct_from_ast(ast) == wikitext` for every chunk (byte-exact).
- Nested templates and table cells parse and round-trip.

## Risks

- Ambiguous/incomplete markup — fall back to `TEXT_SPAN` raw spans + patches.
