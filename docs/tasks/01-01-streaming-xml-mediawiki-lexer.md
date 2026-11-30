# Task 01-01 — Streaming XML/MediaWiki lexer

- **Topic:** 01-preprocessor · **Phase:** 1 · **Status:** planned
- **Depends on:** 00-02, 00-04 · **Enables:** 01-02

## Objective

Split the raw MediaWiki-XML dump into **separate, homogeneous token streams** — `<title>`,
`<ns>`, `<id>`, `<timestamp>`, `<contributor>`, `<comment>`, `<text>` — instead of treating
the whole file as one flat byte stream.

## Scope

- Zero-copy, arena-backed streaming lexer over 4 MB chunks (never loads 1 GB at once).
- Recognize the `<page>` / `<revision>` nesting and emit typed channel records.
- Handle XML entities, CDATA, multi-line tags and pathological whitespace losslessly.

## Interfaces

```text
Lexer::feed(chunk: &[u8]) -> Vec<ChannelEvent>
ChannelEvent = Title | Ns | Id | Timestamp | Contributor | Comment | Text
```

## Budget

- Peak RAM ≤ 2.5 GB (streaming); CPU ~1–2 h of the pre-processor budget.

## Acceptance criteria

- Byte-exact: re-serializing channel events reproduces the original stream.
- Timestamps/IDs emitted as deltas where cheap to do so (feeds 01-04).

## Risks

- Malformed/missing closing tags — fall back to a lossless "raw" channel on parse error.
