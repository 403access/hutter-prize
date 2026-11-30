# Task 02-02 — DSL bytecode VM

- **Topic:** 02-dsl-synthesizer · **Phase:** 2 · **Status:** planned
- **Depends on:** 00-03 · **Enables:** 02-03, 04-02

## Objective

Implement the **tiny deterministic bytecode VM** shared by encoder and decoder that
materializes generator programs into concrete data.

## Scope

- Opcodes: `OP_CONST_STR(sym_id)`, `OP_INC_INT(start, step, count)`,
  `OP_MAP_LIST(list_id, idx_var)`, `OP_EMIT_TEMPLATE(tpl_id, slot_mask)`,
  `OP_FALLBACK_PATCH(patch_id)`.
- Bounded execution: fixed opcode set, no unbounded loops, iteration capped by `count`.

## Interfaces

```text
Vm::run(program: &[u8], ctx: &Graph) -> Vec<u8>   // deterministic output
```

## Budget

- Decoder VM code ≤ ~0.2 MB; execution linear in emitted bytes.

## Acceptance criteria

- `Vm::run` is deterministic and bounded; identical program → identical bytes.
- VM reproduces a generator's target data exactly (modulo residuals).

## Risks

- Instruction-pointer bugs — cover with golden tests and a bounds-checked interpreter.
