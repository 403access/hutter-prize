//! The `archive.hp` container: magic header, TOC, streams and SHA-256 footer.

use crate::checksum::crc32;
use crate::error::{HpError, Result};
use crate::sha256::{hex_digest, sha256};

/// Container magic bytes.
pub const MAGIC: [u8; 4] = *b"HPK1";
/// Current container version.
pub const VERSION: u8 = 1;
/// Length of the trailing SHA-256 digest.
pub const FOOTER_LEN: usize = 32;

/// Stream codec identifiers.
pub mod codec {
    /// Raw bytes, no compression.
    pub const STORED: u8 = 0;
    /// `hp-model` context-mixing coder.
    pub const CONTEXT_MIXER: u8 = 1;
    /// LZ77 + order-0 rANS (fast fallback).
    pub const LZ_RANS: u8 = 2;
}

/// One payload stream.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Stream {
    /// Stable stream id.
    pub id: u8,
    /// Codec id.
    pub codec: u8,
    /// Length after decompression.
    pub raw_len: u64,
    /// Encoded bytes.
    pub data: Vec<u8>,
}

impl Stream {
    /// Creates a stream.
    #[must_use]
    pub fn new(id: u8, codec: u8, raw_len: u64, data: Vec<u8>) -> Self {
        Self {
            id,
            codec,
            raw_len,
            data,
        }
    }
}

/// A decoded `.hp` archive.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Archive {
    /// Input mode (`0` raw, `1` structured XML).
    pub mode: u8,
    /// Feature flags.
    pub flags: u16,
    /// Original uncompressed length.
    pub original_len: u64,
    /// Payload streams.
    pub streams: Vec<Stream>,
}

impl Archive {
    /// Creates an empty archive.
    #[must_use]
    pub fn new(mode: u8, original_len: u64) -> Self {
        Self {
            mode,
            flags: 0,
            original_len,
            streams: Vec::new(),
        }
    }

    /// Appends a stream.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::InvalidStream`] for duplicate ids.
    pub fn push(&mut self, stream: Stream) -> Result<()> {
        if self.streams.iter().any(|existing| existing.id == stream.id) {
            return Err(HpError::InvalidStream(stream.id));
        }
        self.streams.push(stream);
        Ok(())
    }

    /// Returns a stream by id.
    #[must_use]
    pub fn stream(&self, id: u8) -> Option<&Stream> {
        self.streams.iter().find(|stream| stream.id == id)
    }

    /// Serializes the archive.
    #[must_use]
    pub fn encode(&self) -> Vec<u8> {
        let mut out = Vec::new();
        out.extend_from_slice(&MAGIC);
        out.push(VERSION);
        out.push(self.mode);
        out.extend_from_slice(&self.flags.to_le_bytes());
        out.extend_from_slice(&self.original_len.to_le_bytes());
        out.extend_from_slice(&(self.streams.len() as u16).to_le_bytes());

        for stream in &self.streams {
            out.push(stream.id);
            out.push(stream.codec);
            out.extend_from_slice(&stream.raw_len.to_le_bytes());
            out.extend_from_slice(&(stream.data.len() as u64).to_le_bytes());
            out.extend_from_slice(&crc32(&stream.data).to_le_bytes());
        }
        for stream in &self.streams {
            out.extend_from_slice(&stream.data);
        }
        let digest = sha256(&out);
        out.extend_from_slice(&digest);
        out
    }

    /// Parses and verifies an archive.
    ///
    /// # Errors
    ///
    /// Returns a specific [`HpError`] for bad magic, truncation, checksum or digest mismatches.
    pub fn decode(bytes: &[u8]) -> Result<Self> {
        if bytes.len() < MAGIC.len() + 1 + 1 + 2 + 8 + 2 + FOOTER_LEN {
            return Err(HpError::Truncated {
                needed: MAGIC.len() + 1 + 1 + 2 + 8 + 2 + FOOTER_LEN,
                available: bytes.len(),
            });
        }
        if bytes[..4] != MAGIC[..] {
            return Err(HpError::InvalidMagic(
                bytes[..4].try_into().expect("4-byte slice"),
            ));
        }
        let mut pos = 4;
        let version = take_u8(bytes, &mut pos)?;
        if version != VERSION {
            return Err(HpError::UnsupportedVersion(version));
        }
        let mode = take_u8(bytes, &mut pos)?;
        let flags = take_u16(bytes, &mut pos)?;
        let original_len = take_u64(bytes, &mut pos)?;
        let count = take_u16(bytes, &mut pos)? as usize;

        let mut entries = Vec::with_capacity(count);
        for _ in 0..count {
            let id = take_u8(bytes, &mut pos)?;
            let codec = take_u8(bytes, &mut pos)?;
            let raw_len = take_u64(bytes, &mut pos)?;
            let data_len = take_u64(bytes, &mut pos)?;
            let checksum = take_u32(bytes, &mut pos)?;
            entries.push((id, codec, raw_len, data_len, checksum));
        }

        let payload_start = pos;
        let mut payload_len = 0_u64;
        for &(_, _, _, data_len, _) in &entries {
            payload_len = payload_len
                .checked_add(data_len)
                .ok_or_else(|| HpError::InvalidData("payload length overflow".into()))?;
        }
        let expected = payload_start as u64 + payload_len + FOOTER_LEN as u64;
        if expected != bytes.len() as u64 {
            return Err(HpError::InvalidData(format!(
                "container length mismatch: expected {expected}, got {}",
                bytes.len()
            )));
        }

        let footer_start = bytes.len() - FOOTER_LEN;
        let expected_digest = sha256(&bytes[..footer_start]);
        if bytes[footer_start..] != expected_digest[..] {
            return Err(HpError::DigestMismatch);
        }

        let mut streams = Vec::with_capacity(count);
        let mut offset = payload_start;
        for (id, codec, raw_len, data_len, checksum) in entries {
            let data_len = usize::try_from(data_len)
                .map_err(|_| HpError::InvalidData("stream length too large".into()))?;
            let end = offset
                .checked_add(data_len)
                .ok_or_else(|| HpError::InvalidData("stream offset overflow".into()))?;
            if end > footer_start {
                return Err(HpError::Truncated {
                    needed: data_len,
                    available: footer_start.saturating_sub(offset),
                });
            }
            let data = bytes[offset..end].to_vec();
            let actual = crc32(&data);
            if actual != checksum {
                return Err(HpError::ChecksumMismatch {
                    expected: checksum,
                    actual,
                });
            }
            if streams.iter().any(|stream: &Stream| stream.id == id) {
                return Err(HpError::InvalidStream(id));
            }
            streams.push(Stream {
                id,
                codec,
                raw_len,
                data,
            });
            offset = end;
        }

        Ok(Self {
            mode,
            flags,
            original_len,
            streams,
        })
    }
}

fn take_u8(bytes: &[u8], pos: &mut usize) -> Result<u8> {
    let value = *bytes.get(*pos).ok_or(HpError::Truncated {
        needed: 1,
        available: bytes.len().saturating_sub(*pos),
    })?;
    *pos += 1;
    Ok(value)
}

fn take_u16(bytes: &[u8], pos: &mut usize) -> Result<u16> {
    let slice = bytes.get(*pos..*pos + 2).ok_or(HpError::Truncated {
        needed: 2,
        available: bytes.len().saturating_sub(*pos),
    })?;
    *pos += 2;
    Ok(u16::from_le_bytes([slice[0], slice[1]]))
}

fn take_u32(bytes: &[u8], pos: &mut usize) -> Result<u32> {
    let slice = bytes.get(*pos..*pos + 4).ok_or(HpError::Truncated {
        needed: 4,
        available: bytes.len().saturating_sub(*pos),
    })?;
    *pos += 4;
    Ok(u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

fn take_u64(bytes: &[u8], pos: &mut usize) -> Result<u64> {
    let slice = bytes.get(*pos..*pos + 8).ok_or(HpError::Truncated {
        needed: 8,
        available: bytes.len().saturating_sub(*pos),
    })?;
    *pos += 8;
    Ok(u64::from_le_bytes([
        slice[0], slice[1], slice[2], slice[3], slice[4], slice[5], slice[6], slice[7],
    ]))
}

/// Returns the lowercase SHA-256 digest of an archive.
#[must_use]
pub fn archive_digest(bytes: &[u8]) -> String {
    hex_digest(&sha256(bytes))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Archive {
        let mut archive = Archive::new(1, 11);
        archive.flags = 0b101;
        archive
            .push(Stream::new(0, codec::STORED, 3, b"abc".to_vec()))
            .unwrap();
        archive
            .push(Stream::new(
                2,
                codec::CONTEXT_MIXER,
                8,
                b"12345678".to_vec(),
            ))
            .unwrap();
        archive
    }

    #[test]
    fn roundtrips_archive() {
        let archive = sample();
        let bytes = archive.encode();
        let decoded = Archive::decode(&bytes).unwrap();
        assert_eq!(decoded, archive);
        assert_eq!(decoded.stream(2).unwrap().raw_len, 8);
    }

    #[test]
    fn detects_corruption() {
        let mut bytes = sample().encode();
        let index = bytes.len() / 2;
        bytes[index] ^= 0x40;
        assert!(Archive::decode(&bytes).is_err());
    }

    #[test]
    fn rejects_duplicate_stream_ids() {
        let mut archive = Archive::new(0, 0);
        archive
            .push(Stream::new(1, codec::STORED, 1, vec![1]))
            .unwrap();
        assert_eq!(
            archive.push(Stream::new(1, codec::STORED, 1, vec![2])),
            Err(HpError::InvalidStream(1))
        );
    }

    #[test]
    fn rejects_bad_magic_and_version() {
        let mut bytes = sample().encode();
        bytes[0] = b'X';
        assert!(matches!(
            Archive::decode(&bytes),
            Err(HpError::InvalidMagic(_))
        ));

        let mut bytes = sample().encode();
        bytes[4] = 99;
        assert_eq!(
            Archive::decode(&bytes),
            Err(HpError::UnsupportedVersion(99))
        );
    }
}
