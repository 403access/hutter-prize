//! Canonical normalization with an exact residual patch stream (task 01-04).
//!
//! The canonical form removes redundant line-ending bytes and trailing
//! horizontal whitespace. Every removed byte is recorded as a patch keyed by
//! its position in the canonical output, so reconstruction is byte-exact.

use hp_core::{BitReader, BitWriter, HpError, Result};

/// A byte insertion needed to restore the original stream.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Patch {
    /// Offset in the canonical byte stream.
    pub offset: usize,
    /// Original bytes to insert at `offset`.
    pub original: Vec<u8>,
}

/// Canonical bytes plus the patches needed to restore the input.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Canonical {
    /// Normalized bytes.
    pub data: Vec<u8>,
    /// Residual patches, ordered by offset.
    pub patches: Vec<Patch>,
}

/// Normalizes line endings and trailing whitespace.
#[must_use]
pub fn canonicalize(input: &[u8]) -> Canonical {
    let mut data = Vec::with_capacity(input.len());
    let mut patches = Vec::new();
    let mut index = 0;

    while index < input.len() {
        let line_start = index;
        let newline = input[index..]
            .iter()
            .position(|&byte| byte == b'\n')
            .map(|offset| index + offset);

        match newline {
            Some(newline) => {
                let mut content_end = newline;
                if content_end > line_start && input[content_end - 1] == b'\r' {
                    content_end -= 1;
                }
                let mut trimmed = content_end;
                while trimmed > line_start && matches!(input[trimmed - 1], b' ' | b'\t') {
                    trimmed -= 1;
                }
                data.extend_from_slice(&input[line_start..trimmed]);
                let removed = &input[trimmed..newline];
                if !removed.is_empty() {
                    patches.push(Patch {
                        offset: data.len(),
                        original: removed.to_vec(),
                    });
                }
                data.push(b'\n');
                index = newline + 1;
            }
            None => {
                let mut trimmed = input.len();
                while trimmed > line_start && matches!(input[trimmed - 1], b' ' | b'\t') {
                    trimmed -= 1;
                }
                data.extend_from_slice(&input[line_start..trimmed]);
                if trimmed < input.len() {
                    patches.push(Patch {
                        offset: data.len(),
                        original: input[trimmed..].to_vec(),
                    });
                }
                index = input.len();
            }
        }
    }

    Canonical { data, patches }
}

/// Re-applies patches to a canonical stream.
///
/// # Errors
///
/// Returns [`HpError::InvalidData`] when a patch offset is out of order or out
/// of range.
pub fn restore(canonical: &[u8], patches: &[Patch]) -> Result<Vec<u8>> {
    let mut out = Vec::with_capacity(
        canonical.len() + patches.iter().map(|p| p.original.len()).sum::<usize>(),
    );
    let mut last = 0;
    for patch in patches {
        if patch.offset < last || patch.offset > canonical.len() {
            return Err(HpError::InvalidData(format!(
                "patch offset {} out of range (last {last}, len {})",
                patch.offset,
                canonical.len()
            )));
        }
        out.extend_from_slice(&canonical[last..patch.offset]);
        out.extend_from_slice(&patch.original);
        last = patch.offset;
    }
    out.extend_from_slice(&canonical[last..]);
    Ok(out)
}

/// Encodes patches deterministically.
#[must_use]
pub fn encode_patches(patches: &[Patch]) -> Vec<u8> {
    let mut writer = BitWriter::new();
    writer.put_varint(patches.len() as u64);
    for patch in patches {
        writer.put_varint(patch.offset as u64);
        writer.put_varint(patch.original.len() as u64);
        writer.put_bytes(&patch.original);
    }
    writer.finish()
}

/// Decodes patches produced by [`encode_patches`].
///
/// # Errors
///
/// Returns an error for truncated or out-of-range patches.
pub fn decode_patches(bytes: &[u8], canonical_len: usize) -> Result<Vec<Patch>> {
    let mut reader = BitReader::new(bytes);
    let count = usize::try_from(reader.get_varint()?)
        .map_err(|_| HpError::InvalidData("patch count too large".into()))?;
    let mut patches = Vec::with_capacity(count);
    let mut last = 0;
    for _ in 0..count {
        let offset = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("patch offset too large".into()))?;
        let len = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("patch length too large".into()))?;
        if offset < last || offset > canonical_len {
            return Err(HpError::InvalidData("patch offset out of range".into()));
        }
        patches.push(Patch {
            offset,
            original: reader.get_bytes(len)?,
        });
        last = offset;
    }
    Ok(patches)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lf_input_is_already_canonical() {
        let input = b"line one\nline two\n";
        let canonical = canonicalize(input);
        assert_eq!(canonical.data, input);
        assert!(canonical.patches.is_empty());
        assert_eq!(restore(&canonical.data, &canonical.patches).unwrap(), input);
    }

    #[test]
    fn restores_crlf_and_trailing_whitespace() {
        let input = b"line one  \r\nline two\t\r\nline three\nlast  ";
        let canonical = canonicalize(input);
        assert_eq!(canonical.data, b"line one\nline two\nline three\nlast");
        assert_eq!(canonical.patches.len(), 3);
        assert_eq!(restore(&canonical.data, &canonical.patches).unwrap(), input);
    }

    #[test]
    fn patches_roundtrip() {
        let input = b"a \r\nb\r\nc";
        let canonical = canonicalize(input);
        let encoded = encode_patches(&canonical.patches);
        let decoded = decode_patches(&encoded, canonical.data.len()).unwrap();
        assert_eq!(decoded, canonical.patches);
        assert_eq!(restore(&canonical.data, &decoded).unwrap(), input);
    }

    #[test]
    fn rejects_bad_offsets() {
        let patches = vec![Patch {
            offset: 9,
            original: b"x".to_vec(),
        }];
        assert!(matches!(
            restore(b"abc", &patches),
            Err(HpError::InvalidData(_))
        ));

        let mut writer = BitWriter::new();
        writer.put_varint(1);
        writer.put_varint(9);
        writer.put_varint(1);
        writer.put_bytes(b"x");
        let bytes = writer.finish();
        assert!(matches!(
            decode_patches(&bytes, 3),
            Err(HpError::InvalidData(_))
        ));
    }

    #[test]
    fn handles_empty_input() {
        let canonical = canonicalize(b"");
        assert!(canonical.data.is_empty());
        assert!(canonical.patches.is_empty());
        assert!(
            restore(&canonical.data, &canonical.patches)
                .unwrap()
                .is_empty()
        );
    }
}
