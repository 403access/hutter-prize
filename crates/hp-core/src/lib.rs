//! `hp-core` — deterministic substrate shared by every pipeline stage.
//!
//! This crate is intentionally dependency-free. It will grow the bounded
//! arenas, deterministic bit/byte I/O and the `.hpir` / `.hpdsl` / `.hp`
//! codecs described in tasks 00-02 and 00-03.
//!
//! The only thing it exposes today is a stable identity so the CLI and the CI
//! telemetry can prove the native workspace is wired together.

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-core";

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
        assert_eq!(crate_name(), "hp-core");
        assert!(!VERSION.is_empty());
    }
}
