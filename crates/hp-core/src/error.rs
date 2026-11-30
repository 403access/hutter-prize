//! Error types shared by the native pipeline.

use std::fmt;

/// Errors produced by deterministic core primitives.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum HpError {
    /// An arena allocation exceeded its hard capacity.
    ArenaFull { requested: usize, remaining: usize },
    /// A bit/byte reader ran past the end of its buffer.
    Truncated { needed: usize, available: usize },
    /// A LEB128 varint was malformed or too large.
    VarIntOverflow,
    /// The container magic did not match `HPK1`.
    InvalidMagic([u8; 4]),
    /// The container version is not supported.
    UnsupportedVersion(u8),
    /// A checksum did not match the stored value.
    ChecksumMismatch { expected: u32, actual: u32 },
    /// A SHA-256 digest did not match the stored value.
    DigestMismatch,
    /// A stream id was referenced twice or was unknown.
    InvalidStream(u8),
    /// The archive or token stream is structurally invalid.
    InvalidData(String),
    /// An I/O failure (only used by the CLI / harness).
    Io(String),
}

impl fmt::Display for HpError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::ArenaFull {
                requested,
                remaining,
            } => write!(
                f,
                "arena capacity exceeded: requested {requested} bytes, {remaining} remaining"
            ),
            Self::Truncated { needed, available } => {
                write!(f, "truncated input: needed {needed}, available {available}")
            }
            Self::VarIntOverflow => f.write_str("varint overflow"),
            Self::InvalidMagic(magic) => write!(f, "invalid magic: {magic:02x?}"),
            Self::UnsupportedVersion(version) => write!(f, "unsupported version {version}"),
            Self::ChecksumMismatch { expected, actual } => {
                write!(
                    f,
                    "checksum mismatch: expected {expected:08x}, got {actual:08x}"
                )
            }
            Self::DigestMismatch => f.write_str("sha-256 digest mismatch"),
            Self::InvalidStream(id) => write!(f, "invalid stream {id}"),
            Self::InvalidData(message) => write!(f, "invalid data: {message}"),
            Self::Io(message) => write!(f, "io error: {message}"),
        }
    }
}

impl std::error::Error for HpError {}

impl From<std::io::Error> for HpError {
    fn from(value: std::io::Error) -> Self {
        Self::Io(value.to_string())
    }
}

/// Convenient result alias.
pub type Result<T> = std::result::Result<T, HpError>;
