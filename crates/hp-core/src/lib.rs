//! `hp-core` — deterministic substrate shared by every pipeline stage.
//!
//! Provides the bounded arena, deterministic I/O, integrity primitives and the
//! `archive.hp` container.

#![forbid(unsafe_code)]

pub mod arena;
pub mod bitio;
pub mod checksum;
pub mod container;
pub mod error;
pub mod sha256;
pub mod varint;

pub use arena::{Arena, ArenaMark, ArenaSpan};
pub use bitio::{BitReader, BitWriter};
pub use checksum::crc32;
pub use container::{Archive, Stream, archive_digest, codec};
pub use error::{HpError, Result};
pub use sha256::{hex_digest, sha256};
pub use varint::{decode_varint, encode_varint, varint_len};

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
