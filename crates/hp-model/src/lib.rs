//! `hp-model` — neuro-symbolic prediction and coding.
//!
//! Milestone M3 starts with the symbolic graph prior.

pub mod graph;

pub use graph::GraphPrior;

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-model";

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
        assert_eq!(crate_name(), "hp-model");
        assert!(!hp_core::VERSION.is_empty());
    }
}
