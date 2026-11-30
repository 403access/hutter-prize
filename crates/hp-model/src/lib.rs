//! `hp-model` — neuro-symbolic prediction and coding.
//!
//! Owns the symbolic graph-prior predictor (task 03-01), the online sequence
//! model (03-02), the context mixer (03-03) and the `rANS` entropy codec
//! (03-04).
//!
//! The crate is a placeholder in milestone M0.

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
