//! `hp-pre` — structure and knowledge decomposition.
//!
//! Lexer, AST, SPO graph, exact patches and lossless channel decomposition.

pub mod canonical;
pub mod channels;
pub mod spo;
pub mod wikitext;
pub mod xml;

pub use canonical::{Canonical, Patch, canonicalize, decode_patches, encode_patches, restore};
pub use channels::{ChannelSet, Mode};
pub use spo::{SpoGraph, Triple, extract, extract_from_mediawiki};
pub use wikitext::{Node, NodeKind, Param, Wikitext};
pub use xml::{TokenKind, XmlLexer, XmlToken, is_mediawiki_xml, tag_name, tokenize};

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
