//! Regular-pattern miner (task 02-01).
//!
//! Detects repeated lines and arithmetic line series (lists, tables, coordinate
//! rows) and lowers them into [`Op`] instructions. The greedy encoder always
//! emits a run only when the serialized program beats the direct bytes.

use crate::vm::{Op, Program};

/// A mined regular pattern.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Pattern {
    /// A run of identical lines.
    Repeat {
        /// First line index.
        start_line: usize,
        /// Number of lines.
        line_count: usize,
        /// Repeated bytes.
        value: Vec<u8>,
        /// Repeat count.
        count: u32,
    },
    /// A run of lines with a constant prefix/suffix and arithmetic number.
    Series {
        /// First line index.
        start_line: usize,
        /// Number of lines.
        line_count: usize,
        /// Constant prefix.
        prefix: Vec<u8>,
        /// First value.
        start: i64,
        /// Signed step.
        step: i64,
        /// Constant suffix.
        suffix: Vec<u8>,
        /// Zero-pad width (`0` means natural width).
        width: u8,
    },
}

impl Pattern {
    /// Converts the pattern into a DSL instruction.
    #[must_use]
    pub fn to_op(&self) -> Op {
        match self {
            Self::Repeat { value, count, .. } => Op::Repeat {
                value: value.clone(),
                count: *count,
            },
            Self::Series {
                prefix,
                start,
                step,
                line_count,
                suffix,
                width,
                ..
            } => Op::Series {
                prefix: prefix.clone(),
                start: *start,
                step: *step,
                count: u32::try_from(*line_count).unwrap_or(u32::MAX),
                suffix: suffix.clone(),
                width: *width,
            },
        }
    }
}

#[derive(Debug, Clone)]
struct ParsedLine {
    prefix: Vec<u8>,
    value: i64,
    width: u8,
    suffix: Vec<u8>,
    padded: bool,
}

/// Splits input into lines, keeping each trailing `\n`.
#[must_use]
pub fn split_lines(input: &[u8]) -> Vec<&[u8]> {
    input.split_inclusive(|&byte| byte == b'\n').collect()
}

/// Mines all non-overlapping regular runs.
#[must_use]
pub fn mine(input: &[u8]) -> Vec<Pattern> {
    let lines = split_lines(input);
    let mut patterns = Vec::new();
    let mut index = 0;
    while index < lines.len() {
        if let Some((count, value)) = match_repeat(&lines, index) {
            patterns.push(Pattern::Repeat {
                start_line: index,
                line_count: count,
                value,
                count: u32::try_from(count).unwrap_or(u32::MAX),
            });
            index += count;
            continue;
        }
        if let Some(series) = match_series(&lines, index) {
            patterns.push(series);
            index += match &patterns.last() {
                Some(Pattern::Series { line_count, .. }) => *line_count,
                _ => 1,
            };
            continue;
        }
        index += 1;
    }
    patterns
}

/// Encodes the whole input as a DSL program when it is smaller than the input.
#[must_use]
pub fn encode_best(input: &[u8]) -> Option<Program> {
    let lines = split_lines(input);
    if lines.is_empty() {
        return None;
    }
    let mut ops = Vec::new();
    let mut raw = Vec::new();
    let mut index = 0;

    while index < lines.len() {
        if let Some((count, value)) = match_repeat(&lines, index) {
            flush_raw(&mut raw, &mut ops);
            ops.push(Op::Repeat {
                value,
                count: u32::try_from(count).unwrap_or(u32::MAX),
            });
            index += count;
            continue;
        }
        if let Some(pattern) = match_series(&lines, index) {
            flush_raw(&mut raw, &mut ops);
            let count = match &pattern {
                Pattern::Series { line_count, .. } => *line_count,
                _ => 1,
            };
            ops.push(pattern.to_op());
            index += count;
            continue;
        }
        raw.extend_from_slice(lines[index]);
        index += 1;
    }
    flush_raw(&mut raw, &mut ops);

    let program = Program { ops };
    let has_generator = program.ops.iter().any(|op| !matches!(op, Op::Raw(_)));
    if has_generator && program.encode().len() < input.len() {
        Some(program)
    } else {
        None
    }
}

fn flush_raw(raw: &mut Vec<u8>, ops: &mut Vec<Op>) {
    if !raw.is_empty() {
        ops.push(Op::Raw(std::mem::take(raw)));
    }
}

fn match_repeat(lines: &[&[u8]], start: usize) -> Option<(usize, Vec<u8>)> {
    if start >= lines.len() {
        return None;
    }
    let value = lines[start];
    let mut count = 1;
    while start + count < lines.len() && lines[start + count] == value {
        count += 1;
    }
    (count >= 3).then(|| (count, value.to_vec()))
}

fn match_series(lines: &[&[u8]], start: usize) -> Option<Pattern> {
    if start + 2 >= lines.len() {
        return None;
    }
    let first = parse_series_line(lines[start])?;
    let second = parse_series_line(lines[start + 1])?;
    if first.prefix != second.prefix || first.suffix != second.suffix || first.width != second.width
    {
        return None;
    }
    let step = second.value.checked_sub(first.value)?;
    if step == 0 {
        return None;
    }

    let mut count = 2;
    while start + count < lines.len() {
        let Some(parsed) = parse_series_line(lines[start + count]) else {
            break;
        };
        if parsed.prefix != first.prefix
            || parsed.suffix != first.suffix
            || parsed.width != first.width
        {
            break;
        }
        let expected = first.value.checked_add(step.checked_mul(count as i64)?)?;
        if parsed.value != expected {
            break;
        }
        count += 1;
    }
    if count < 3 {
        return None;
    }
    let width = if first.padded { first.width } else { 0 };
    Some(Pattern::Series {
        start_line: start,
        line_count: count,
        prefix: first.prefix,
        start: first.value,
        step,
        suffix: first.suffix,
        width,
    })
}

fn parse_series_line(line: &[u8]) -> Option<ParsedLine> {
    let mut digits_end = line.len();
    while digits_end > 0 && !line[digits_end - 1].is_ascii_digit() {
        digits_end -= 1;
    }
    if digits_end == 0 {
        return None;
    }
    let mut digits_start = digits_end;
    while digits_start > 0 && line[digits_start - 1].is_ascii_digit() {
        digits_start -= 1;
    }
    let mut number_start = digits_start;
    if number_start > 0 && line[number_start - 1] == b'-' {
        number_start -= 1;
    }
    let raw_number = std::str::from_utf8(&line[number_start..digits_end]).ok()?;
    let value = raw_number.parse::<i64>().ok()?;
    let width = u8::try_from(digits_end - digits_start).ok()?;
    let padded = width as usize != value.unsigned_abs().to_string().len();
    Some(ParsedLine {
        prefix: line[..number_start].to_vec(),
        value,
        width,
        suffix: line[digits_end..].to_vec(),
        padded,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mines_and_encodes_series() {
        let input = b"header\n* Item 1\n* Item 2\n* Item 3\nfooter\n";
        let patterns = mine(input);
        assert_eq!(patterns.len(), 1);
        assert!(matches!(
            patterns[0],
            Pattern::Series {
                start: 1,
                step: 1,
                line_count: 3,
                ..
            }
        ));
        let program = encode_best(input).unwrap();
        assert_eq!(program.execute().unwrap(), input);
        assert!(program.encode().len() < input.len());
    }

    #[test]
    fn mines_repeated_lines() {
        let input = b"same\nsame\nsame\nsame\n";
        let patterns = mine(input);
        assert!(matches!(
            patterns[0],
            Pattern::Repeat {
                line_count: 4,
                count: 4,
                ..
            }
        ));
        let program = encode_best(input).unwrap();
        assert_eq!(program.execute().unwrap(), input);
    }

    #[test]
    fn preserves_zero_padding() {
        let input = b"v=01\nv=02\nv=03\n";
        let program = encode_best(input).unwrap();
        assert_eq!(program.execute().unwrap(), input);
    }

    #[test]
    fn preserves_negative_series() {
        let input = b"n=2\nn=1\nn=0\nn=-1\n";
        let program = encode_best(input).unwrap();
        assert_eq!(program.execute().unwrap(), input);
    }

    #[test]
    fn falls_back_when_not_smaller() {
        assert!(encode_best(b"a\nb\nc\n").is_none());
        assert!(encode_best(b"").is_none());
    }

    #[test]
    fn mixed_series_and_raw_roundtrips() {
        let input = b"raw header\n* 10\n* 11\n* 12\n* 13\n* 14\n* 15\n* 16\n* 17\n* 18\n* 19\nraw footer with text\n";
        let program = encode_best(input).unwrap();
        assert_eq!(program.execute().unwrap(), input);
    }
}
