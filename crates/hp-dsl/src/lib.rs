//! `hp-dsl` — pattern and program synthesis.
//!
//! Owns the regular-pattern miner (task 02-01), the bounded DSL bytecode VM
//! (02-02) and the cost model that only emits a generator when it beats a
//! direct encoding (02-03).
//!
//! The crate is a placeholder in milestone M0.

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
