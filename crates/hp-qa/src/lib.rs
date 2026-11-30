//! `hp-qa` — verification, bisection, budget gates, ablation and fuzzing (topic 5).

pub mod ablation;
pub mod bisect;
pub mod budgets;
pub mod fuzz;
pub mod roundtrip;

pub use ablation::{AblationResult, default_variants, run_ablation};
pub use bisect::{bisect, bisect_roundtrip};
pub use budgets::{BudgetLimits, BudgetMetrics, Violation, check_budgets};
pub use fuzz::fuzz;
pub use roundtrip::{RoundtripReport, first_difference, roundtrip};

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-qa";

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
        assert_eq!(crate_name(), "hp-qa");
        assert!(!VERSION.is_empty());
    }
}
