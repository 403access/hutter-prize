//! Bounded DSL bytecode VM (task 02-02).

use hp_core::{BitReader, BitWriter, HpError, Result};

/// Emit a literal byte string.
pub const OP_RAW: u8 = 1;
/// Emit the same byte string multiple times.
pub const OP_REPEAT: u8 = 2;
/// Emit an arithmetic integer series inside a constant prefix/suffix.
pub const OP_SERIES: u8 = 3;

/// Default safety ceiling for VM output (16 GiB).
pub const MAX_OUTPUT: usize = 16 * 1024 * 1024 * 1024;

/// One DSL instruction.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Op {
    /// Literal bytes.
    Raw(Vec<u8>),
    /// Repeat `value` `count` times.
    Repeat { value: Vec<u8>, count: u32 },
    /// Emit `count` lines `prefix + number + suffix`.
    Series {
        /// Constant prefix.
        prefix: Vec<u8>,
        /// First integer.
        start: i64,
        /// Signed step.
        step: i64,
        /// Number of lines.
        count: u32,
        /// Constant suffix (usually the newline).
        suffix: Vec<u8>,
        /// Zero-pad width; `0` means no padding.
        width: u8,
    },
}

/// A sequence of DSL instructions.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct Program {
    /// Instructions in execution order.
    pub ops: Vec<Op>,
}

impl Program {
    /// Creates an empty program.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Appends an instruction.
    pub fn push(&mut self, op: Op) {
        self.ops.push(op);
    }

    /// Number of instructions.
    #[must_use]
    pub fn len(&self) -> usize {
        self.ops.len()
    }

    /// Whether the program is empty.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.ops.is_empty()
    }

    /// Encodes the program into `.hpdsl` bytes.
    #[must_use]
    pub fn encode(&self) -> Vec<u8> {
        let mut writer = BitWriter::new();
        writer.put_varint(self.ops.len() as u64);
        for op in &self.ops {
            match op {
                Op::Raw(bytes) => {
                    writer.put_u8(OP_RAW);
                    put_bytes(&mut writer, bytes);
                }
                Op::Repeat { value, count } => {
                    writer.put_u8(OP_REPEAT);
                    put_bytes(&mut writer, value);
                    writer.put_varint(u64::from(*count));
                }
                Op::Series {
                    prefix,
                    start,
                    step,
                    count,
                    suffix,
                    width,
                } => {
                    writer.put_u8(OP_SERIES);
                    put_bytes(&mut writer, prefix);
                    writer.put_varint(zigzag(*start));
                    writer.put_varint(zigzag(*step));
                    writer.put_varint(u64::from(*count));
                    put_bytes(&mut writer, suffix);
                    writer.put_u8(*width);
                }
            }
        }
        writer.finish()
    }

    /// Decodes `.hpdsl` bytes.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::InvalidData`] for unknown opcodes or oversized fields.
    pub fn decode(bytes: &[u8]) -> Result<Self> {
        let mut reader = BitReader::new(bytes);
        let count = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("op count too large".into()))?;
        let mut ops = Vec::with_capacity(count.min(1_000_000));
        for _ in 0..count {
            let tag = reader.get_u8()?;
            let op = match tag {
                OP_RAW => Op::Raw(get_bytes(&mut reader)?),
                OP_REPEAT => Op::Repeat {
                    value: get_bytes(&mut reader)?,
                    count: u32::try_from(reader.get_varint()?)
                        .map_err(|_| HpError::InvalidData("repeat count too large".into()))?,
                },
                OP_SERIES => Op::Series {
                    prefix: get_bytes(&mut reader)?,
                    start: unzigzag(reader.get_varint()?),
                    step: unzigzag(reader.get_varint()?),
                    count: u32::try_from(reader.get_varint()?)
                        .map_err(|_| HpError::InvalidData("series count too large".into()))?,
                    suffix: get_bytes(&mut reader)?,
                    width: reader.get_u8()?,
                },
                _ => return Err(HpError::InvalidData(format!("unknown DSL opcode {tag}"))),
            };
            ops.push(op);
        }
        Ok(Self { ops })
    }

    /// Executes the program with the default output ceiling.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::InvalidData`] for output overflow.
    pub fn execute(&self) -> Result<Vec<u8>> {
        self.execute_limited(MAX_OUTPUT)
    }

    /// Executes the program with a hard output ceiling.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::InvalidData`] for output overflow.
    pub fn execute_limited(&self, limit: usize) -> Result<Vec<u8>> {
        let mut out = Vec::new();
        for op in &self.ops {
            match op {
                Op::Raw(bytes) => push_bytes(&mut out, bytes, limit)?,
                Op::Repeat { value, count } => {
                    if *count > 100_000_000 {
                        return Err(HpError::InvalidData("repeat count too large".into()));
                    }
                    for _ in 0..*count {
                        push_bytes(&mut out, value, limit)?;
                    }
                }
                Op::Series {
                    prefix,
                    start,
                    step,
                    count,
                    suffix,
                    width,
                } => {
                    if *count > 100_000_000 {
                        return Err(HpError::InvalidData("series count too large".into()));
                    }
                    for index in 0..*count {
                        push_bytes(&mut out, prefix, limit)?;
                        let value = start
                            .checked_add(step.saturating_mul(i64::from(index)))
                            .ok_or_else(|| HpError::InvalidData("series overflow".into()))?;
                        push_bytes(&mut out, format_int(value, *width).as_bytes(), limit)?;
                        push_bytes(&mut out, suffix, limit)?;
                    }
                }
            }
        }
        Ok(out)
    }
}

fn push_bytes(out: &mut Vec<u8>, bytes: &[u8], limit: usize) -> Result<()> {
    let next = out
        .len()
        .checked_add(bytes.len())
        .ok_or_else(|| HpError::InvalidData("output length overflow".into()))?;
    if next > limit {
        return Err(HpError::InvalidData(format!(
            "DSL output exceeds limit {limit}"
        )));
    }
    out.extend_from_slice(bytes);
    Ok(())
}

fn put_bytes(writer: &mut BitWriter, bytes: &[u8]) {
    writer.put_varint(bytes.len() as u64);
    writer.put_bytes(bytes);
}

fn get_bytes(reader: &mut BitReader<'_>) -> Result<Vec<u8>> {
    let len = usize::try_from(reader.get_varint()?)
        .map_err(|_| HpError::InvalidData("byte length too large".into()))?;
    reader.get_bytes(len)
}

fn zigzag(value: i64) -> u64 {
    ((value as u64) << 1) ^ ((value >> 63) as u64)
}

fn unzigzag(value: u64) -> i64 {
    ((value >> 1) as i64) ^ -((value & 1) as i64)
}

fn format_int(value: i64, width: u8) -> String {
    let negative = value < 0;
    let magnitude = value.unsigned_abs().to_string();
    let width = usize::from(width);
    let digits = if width > magnitude.len() {
        format!("{magnitude:0>width$}")
    } else {
        magnitude
    };
    if negative {
        format!("-{digits}")
    } else {
        digits
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrips_program_bytes() {
        let program = Program {
            ops: vec![
                Op::Raw(b"header\n".to_vec()),
                Op::Repeat {
                    value: b"same\n".to_vec(),
                    count: 3,
                },
                Op::Series {
                    prefix: b"* Item ".to_vec(),
                    start: 1,
                    step: 1,
                    count: 4,
                    suffix: b"\n".to_vec(),
                    width: 2,
                },
                Op::Series {
                    prefix: b"n=".to_vec(),
                    start: 5,
                    step: -2,
                    count: 3,
                    suffix: b";".to_vec(),
                    width: 0,
                },
            ],
        };
        let bytes = program.encode();
        let decoded = Program::decode(&bytes).unwrap();
        assert_eq!(decoded, program);

        let expected =
            b"header\nsame\nsame\nsame\n* Item 01\n* Item 02\n* Item 03\n* Item 04\nn=5;n=3;n=1;";
        assert_eq!(program.execute().unwrap(), expected);
    }

    #[test]
    fn executes_negative_and_padded_values() {
        let program = Program {
            ops: vec![Op::Series {
                prefix: b"v=".to_vec(),
                start: -2,
                step: 1,
                count: 5,
                suffix: b"\n".to_vec(),
                width: 3,
            }],
        };
        assert_eq!(
            String::from_utf8(program.execute().unwrap()).unwrap(),
            "v=-002\nv=-001\nv=000\nv=001\nv=002\n"
        );
    }

    #[test]
    fn rejects_unknown_opcode() {
        let mut writer = BitWriter::new();
        writer.put_varint(1);
        writer.put_u8(99);
        assert!(matches!(
            Program::decode(&writer.finish()),
            Err(HpError::InvalidData(_))
        ));
    }

    #[test]
    fn enforces_output_limit() {
        let program = Program {
            ops: vec![Op::Repeat {
                value: b"x".to_vec(),
                count: 100,
            }],
        };
        assert!(program.execute_limited(10).is_err());
    }
}
