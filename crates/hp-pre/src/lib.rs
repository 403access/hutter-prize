//! `hp-pre` — structure and knowledge decomposition.
//!
//! Owns the streaming XML/MediaWiki lexer (task 01-01), the wikitext AST
//! builder (01-02), the SPO knowledge-graph extractor (01-03) and the
//! canonicalisation / exact-patch stream (01-04).
//!
//! The crate is a placeholder in milestone M0; the deterministic I/O it will
//! build on lands in `hp-core` first.

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-pre";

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
        assert_eq!(crate_name(), "hp-pre");
        assert!(!hp_core::VERSION.is_empty());
    }
}
