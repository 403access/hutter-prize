//! Bit-exact round-trip verification (task 05-01).

use hp_core::{Result, hex_digest, sha256};
use hp_pipeline::decompress;

/// Result of a round-trip verification.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RoundtripReport {
    /// Archive size.
    pub archive_bytes: usize,
    /// Original size.
    pub original_bytes: usize,
    /// Decoded size.
    pub decoded_bytes: usize,
    /// Whether the bytes match exactly.
    pub matches: bool,
    /// SHA-256 of the original.
    pub original_digest: String,
    /// SHA-256 of the decoded bytes.
    pub decoded_digest: String,
    /// First differing offset, if any.
    pub first_diff: Option<usize>,
}

/// Decodes `archive` and compares it with `original`.
///
/// # Errors
///
/// Returns an error if the archive cannot be decoded.
pub fn roundtrip(original: &[u8], archive: &[u8]) -> Result<RoundtripReport> {
    let decoded = decompress(archive)?;
    let first_diff = first_difference(original, &decoded);
    Ok(RoundtripReport {
        archive_bytes: archive.len(),
        original_bytes: original.len(),
        decoded_bytes: decoded.len(),
        matches: first_diff.is_none(),
        original_digest: hex_digest(&sha256(original)),
        decoded_digest: hex_digest(&sha256(&decoded)),
        first_diff,
    })
}

/// Returns the first differing byte offset, including a length mismatch.
#[must_use]
pub fn first_difference(expected: &[u8], actual: &[u8]) -> Option<usize> {
    let common = expected.len().min(actual.len());
    for index in 0..common {
        if expected[index] != actual[index] {
            return Some(index);
        }
    }
    (expected.len() != actual.len()).then_some(common)
}

#[cfg(test)]
mod tests {
    use super::*;
    use hp_pipeline::{PipelineConfig, compress};

    #[test]
    fn finds_first_difference() {
        assert_eq!(first_difference(b"abc", b"abc"), None);
        assert_eq!(first_difference(b"abc", b"abd"), Some(2));
        assert_eq!(first_difference(b"abc", b"ab"), Some(2));
        assert_eq!(first_difference(b"", b"a"), Some(0));
    }

    #[test]
    fn roundtrip_report_matches() {
        let input = b"roundtrip me".repeat(10);
        let archive = compress(&input, PipelineConfig::fast()).unwrap();
        let report = roundtrip(&input, &archive).unwrap();
        assert!(report.matches);
        assert_eq!(report.first_diff, None);
        assert_eq!(report.original_digest, report.decoded_digest);
    }
}
