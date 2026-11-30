# Task 00-03 — Binary formats & codecs

- **Topic:** 00-foundations · **Phase:** 0 · **Status:** planned
- **Depends on:** 00-02 · **Enables:** 01-03, 02-02, 04-01

## Objective

Define the three binary containers — **`.hpir`** (intermediate representation),
**`.hpdsl`** (DSL bytecode) and **`.hp`** (final archive) — plus the shared codecs
(VarInt, checksums) used across them.

## Formats

- **`.hpir`** records: `SymbolTable` (`sym_id:u32 → [len][utf8]`), `MetaRecord`,
  `AstNode`, `SpoTriple`, `PatchOp`.
- **`.hpdsl`** bytecode: fixed opcode set with varint operands (see 02-02).
- **`.hp`** container: magic `"HP26\0\x01"`, flags/version, original length `u64`,
  original SHA-256 (32 B), seed `u64`, TOC, six streams, footer CRC32/BLAKE3.

## Codecs

- LEB128 VarInt for all length/prefixed fields.
- SHA-256 (verification) + CRC32/BLAKE3 (framing).
- Per-stream codec flag: `RAW`, `RANS`, `DELTA_VARINT`.

## Budget

- Framing overhead < 0.1% of payload; no JSON/XML intermediates.

## Acceptance criteria

- Each format round-trips through its own serializer/deserializer.
- TOC lists `stream_id`, `codec_type`, `uncompressed_len`, `compressed_len`, `checksum`.

## Risks

- Version skew between encoder and decoder — enforce via the magic/version field.
