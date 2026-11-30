# Task 03-04 — rANS entropy codec

- **Topic:** 03-neuro-symbolic-mixer · **Phase:** 3 · **Status:** planned
- **Depends on:** 00-02 · **Enables:** 04-01

## Objective

Write the mixer's probability distribution into the bit stream with a **range asymmetric
numeral system** (rANS) coder, minimizing framing overhead.

## Scope

- 16-bit / 32-bit rANS encoder/decoder operating on quantized symbol frequencies.
- Bit-exact, symmetric encode/decode; flush/renormalize semantics documented.

## Interfaces

```text
Rans::encode(sym, freq_table) -> bytes
Rans::decode(freq_table) -> sym
```

## Budget

- Framing overhead negligible; state is a fixed-width integer.

## Acceptance criteria

- `decode(encode(seq)) == seq` for arbitrary symbol sequences and frequency tables.
- Reaches within a few bytes of the empirical entropy on `enwik8` slices.

## Risks

- Renormalization off-by-one — cover with exhaustive small-state tests.
