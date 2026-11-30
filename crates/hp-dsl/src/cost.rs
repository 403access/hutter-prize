//! Cost model and emission decision (task 02-03).
//!
//! A generator is emitted only when the serialized program is smaller than the
//! direct byte encoding.

use crate::vm::{Op, Program};

/// Cost comparison result.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CostEstimate {
    /// Serialized program size in bytes.
    pub program_bytes: usize,
    /// Direct byte size.
    pub direct_bytes: usize,
    /// Bytes saved when `emit` is true.
    pub savings: usize,
    /// Whether the program should replace the direct encoding.
    pub emit: bool,
}

/// Cost model with an optional minimum saving threshold.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CostModel {
    /// Minimum bytes to save before emitting.
    pub min_savings: usize,
}

impl Default for CostModel {
    fn default() -> Self {
        Self { min_savings: 1 }
    }
}

impl CostModel {
    /// Creates a model with a minimum saving threshold.
    #[must_use]
    pub const fn new(min_savings: usize) -> Self {
        Self { min_savings }
    }

    /// Evaluates a program against the direct encoding.
    #[must_use]
    pub fn estimate(&self, program: &Program, direct_bytes: usize) -> CostEstimate {
        let program_bytes = program.encode().len();
        let has_generator = program.ops.iter().any(|op| !matches!(op, Op::Raw(_)));
        let savings = direct_bytes.saturating_sub(program_bytes);
        CostEstimate {
            program_bytes,
            direct_bytes,
            savings,
            emit: has_generator && program_bytes < direct_bytes && savings >= self.min_savings,
        }
    }

    /// Whether the program should be emitted.
    #[must_use]
    pub fn should_emit(&self, program: &Program, direct_bytes: usize) -> bool {
        self.estimate(program, direct_bytes).emit
    }
}

/// Evaluates with the default model.
#[must_use]
pub fn estimate(program: &Program, direct_bytes: usize) -> CostEstimate {
    CostModel::default().estimate(program, direct_bytes)
}

/// Evaluates with the default model.
#[must_use]
pub fn should_emit(program: &Program, direct_bytes: usize) -> bool {
    estimate(program, direct_bytes).emit
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_raw_only_programs() {
        let program = Program {
            ops: vec![Op::Raw(b"abc".to_vec())],
        };
        let estimate = estimate(&program, 3);
        assert!(!estimate.emit);
        assert_eq!(
            estimate.savings,
            3_usize.saturating_sub(program.encode().len())
        );
    }

    #[test]
    fn accepts_small_generators() {
        let program = Program {
            ops: vec![Op::Repeat {
                value: b"same\n".to_vec(),
                count: 100,
            }],
        };
        let estimate = estimate(&program, 500);
        assert!(estimate.emit);
        assert!(estimate.savings > 0);
    }

    #[test]
    fn respects_minimum_savings() {
        let program = Program {
            ops: vec![Op::Repeat {
                value: b"x".to_vec(),
                count: 10,
            }],
        };
        let model = CostModel::new(1_000);
        assert!(!model.should_emit(&program, 10));
    }
}
