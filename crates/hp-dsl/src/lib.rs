//! `hp-dsl` — pattern and program synthesis.
//!
//! Miner, VM and the emission cost model.

pub mod cost;
pub mod miner;
pub mod vm;

pub use cost::{CostEstimate, CostModel, estimate, should_emit};
pub use miner::{Pattern, encode_best, mine, split_lines};
pub use vm::{MAX_OUTPUT, OP_RAW, OP_REPEAT, OP_SERIES, Op, Program};

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-dsl";

/// Version compiled into the crate (`Cargo.toml`).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Returns the canonical crate identifier.
#[must_use]
pub const fn crate_name() -> &'static str {
    CRATE_NAME
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn identity_is_stable() {
        assert_eq!(crate_name(), "hp-dsl");
        assert!(!hp_core::VERSION.is_empty());
    }
}
