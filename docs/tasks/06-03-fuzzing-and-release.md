# Task 06-03 — Fuzzing & release packaging

- **Topic:** 06-cli-operations · **Phase:** 6 · **Status:** planned
- **Depends on:** 06-02 · **Enables:** — (release)

## Objective

Make the decoder robust against malformed input and ship a slim, self-contained decoder
binary.

## Scope

- Fuzz the lexer/AST/graph/VM/decoder against malformed XML, nested templates, Unicode edge
  cases and very long lines.
- Ensure the decoder never crashes, leaks or hangs (bounded memory/time).
- Build a single small decoder executable (≤2.5 MB) that reproduces `enwik9` unaided.

## Interfaces

```text
fuzz/<target>_fuzzer            # coverage-guided corpus
release/build_decoder.sh        # slim static binary
```

## Budget

- Decoder binary ≤ 2.5 MB (counts into the Hutter Prize score).

## Acceptance criteria

- Fuzzing finds no crashes; all inputs decode or fail cleanly with an error.
- Release decoder reconstructs `enwik9` from `archive.hp` with no external input.

## Risks

- Binary bloat from unused code paths — strip/`-Os`, single-purpose decode path.
