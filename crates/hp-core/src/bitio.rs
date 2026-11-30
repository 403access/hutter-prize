//! Deterministic LSB-first bit and byte I/O.

use crate::error::{HpError, Result};
use crate::varint::{MAX_VARINT_BYTES, encode_varint};

/// Writes bits LSB-first into a growable byte buffer.
#[derive(Debug, Default)]
pub struct BitWriter {
    bytes: Vec<u8>,
    bit_len: usize,
}

impl BitWriter {
    /// Creates an empty writer.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Number of bits written so far.
    #[must_use]
    pub const fn bit_len(&self) -> usize {
        self.bit_len
    }

    /// Number of whole bytes currently buffered.
    #[must_use]
    pub fn len(&self) -> usize {
        self.bytes.len()
    }

    /// Whether nothing has been written.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.bit_len == 0
    }

    /// Writes one bit (only the low bit is used).
    pub fn put_bit(&mut self, bit: u8) {
        if self.bit_len % 8 == 0 {
            self.bytes.push(0);
        }
        if bit & 1 != 0 {
            let index = self.bytes.len() - 1;
            self.bytes[index] |= 1 << (self.bit_len % 8);
        }
        self.bit_len += 1;
    }

    /// Writes the low `count` bits of `value`, LSB-first.
    ///
    /// # Panics
    ///
    /// Panics if `count > 64`.
    pub fn put_bits(&mut self, value: u64, count: u32) {
        assert!(count <= 64, "cannot write more than 64 bits");
        for index in 0..count {
            self.put_bit(((value >> index) & 1) as u8);
        }
    }

    /// Writes a byte.
    pub fn put_u8(&mut self, value: u8) {
        self.put_bits(u64::from(value), 8);
    }

    /// Writes a little-endian `u16`.
    pub fn put_u16(&mut self, value: u16) {
        self.put_bits(u64::from(value), 16);
    }

    /// Writes a little-endian `u32`.
    pub fn put_u32(&mut self, value: u32) {
        self.put_bits(u64::from(value), 32);
    }

    /// Writes a little-endian `u64`.
    pub fn put_u64(&mut self, value: u64) {
        self.put_bits(value, 64);
    }

    /// Writes bytes, preserving their order.
    pub fn put_bytes(&mut self, bytes: &[u8]) {
        for &byte in bytes {
            self.put_u8(byte);
        }
    }

    /// Writes a LEB128 varint.
    pub fn put_varint(&mut self, value: u64) {
        let mut encoded = Vec::with_capacity(MAX_VARINT_BYTES);
        encode_varint(value, &mut encoded);
        self.put_bytes(&encoded);
    }

    /// Finishes the writer, zero-padding the final byte.
    #[must_use]
    pub fn finish(self) -> Vec<u8> {
        self.bytes
    }
}

/// Reads bits LSB-first from a byte slice.
#[derive(Debug, Clone)]
pub struct BitReader<'a> {
    data: &'a [u8],
    bit_pos: usize,
}

impl<'a> BitReader<'a> {
    /// Creates a reader over `data`.
    #[must_use]
    pub const fn new(data: &'a [u8]) -> Self {
        Self { data, bit_pos: 0 }
    }

    /// Current bit position.
    #[must_use]
    pub const fn position(&self) -> usize {
        self.bit_pos
    }

    /// Bits remaining.
    #[must_use]
    pub fn remaining(&self) -> usize {
        (self.data.len() * 8).saturating_sub(self.bit_pos)
    }

    fn require(&self, bits: usize) -> Result<()> {
        let available = self.remaining();
        if bits > available {
            Err(HpError::Truncated {
                needed: bits,
                available,
            })
        } else {
            Ok(())
        }
    }

    /// Reads one bit.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_bit(&mut self) -> Result<u8> {
        self.require(1)?;
        let byte = self.data[self.bit_pos / 8];
        let bit = (byte >> (self.bit_pos % 8)) & 1;
        self.bit_pos += 1;
        Ok(bit)
    }

    /// Reads `count` bits, LSB-first.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] when fewer than `count` bits remain.
    ///
    /// # Panics
    ///
    /// Panics if `count > 64`.
    pub fn get_bits(&mut self, count: u32) -> Result<u64> {
        assert!(count <= 64, "cannot read more than 64 bits");
        self.require(count as usize)?;
        let mut value = 0_u64;
        for index in 0..count {
            let bit = self.get_bit()?;
            value |= u64::from(bit) << index;
        }
        Ok(value)
    }

    /// Reads a byte.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_u8(&mut self) -> Result<u8> {
        Ok(self.get_bits(8)? as u8)
    }

    /// Reads a little-endian `u16`.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_u16(&mut self) -> Result<u16> {
        Ok(self.get_bits(16)? as u16)
    }

    /// Reads a little-endian `u32`.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_u32(&mut self) -> Result<u32> {
        Ok(self.get_bits(32)? as u32)
    }

    /// Reads a little-endian `u64`.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_u64(&mut self) -> Result<u64> {
        self.get_bits(64)
    }

    /// Reads `len` bytes.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] at end of input.
    pub fn get_bytes(&mut self, len: usize) -> Result<Vec<u8>> {
        self.require(len.saturating_mul(8))?;
        let mut out = Vec::with_capacity(len);
        for _ in 0..len {
            out.push(self.get_u8()?);
        }
        Ok(out)
    }

    /// Reads a LEB128 varint.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] or [`HpError::VarIntOverflow`].
    pub fn get_varint(&mut self) -> Result<u64> {
        let mut result = 0_u64;
        let mut shift = 0_u32;
        for index in 0..MAX_VARINT_BYTES {
            let byte = self.get_u8()?;
            let low = u64::from(byte & 0x7f);
            if shift >= 64 || low > (u64::MAX >> shift) {
                return Err(HpError::VarIntOverflow);
            }
            result |= low << shift;
            if byte & 0x80 == 0 {
                return Ok(result);
            }
            if index + 1 == MAX_VARINT_BYTES {
                return Err(HpError::VarIntOverflow);
            }
            shift += 7;
        }
        Err(HpError::VarIntOverflow)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrips_mixed_fields() {
        let mut writer = BitWriter::new();
        writer.put_bit(1);
        writer.put_bits(0b101101, 6);
        writer.put_u8(0xab);
        writer.put_u16(0x1234);
        writer.put_u32(0xdead_beef);
        writer.put_u64(0x0123_4567_89ab_cdef);
        writer.put_varint(300_000);
        writer.put_bytes(b"hp");
        let bit_len = writer.bit_len();
        let bytes = writer.finish();

        let mut reader = BitReader::new(&bytes);
        assert_eq!(reader.get_bit().unwrap(), 1);
        assert_eq!(reader.get_bits(6).unwrap(), 0b101101);
        assert_eq!(reader.get_u8().unwrap(), 0xab);
        assert_eq!(reader.get_u16().unwrap(), 0x1234);
        assert_eq!(reader.get_u32().unwrap(), 0xdead_beef);
        assert_eq!(reader.get_u64().unwrap(), 0x0123_4567_89ab_cdef);
        assert_eq!(reader.get_varint().unwrap(), 300_000);
        assert_eq!(reader.get_bytes(2).unwrap(), b"hp");
        assert_eq!(reader.position(), bit_len);
        assert_eq!(reader.remaining(), bytes.len() * 8 - bit_len);
    }

    #[test]
    fn rejects_truncated_reads() {
        let bytes = [0x01];
        let mut reader = BitReader::new(&bytes);
        assert_eq!(reader.get_u8().unwrap(), 1);
        assert!(matches!(
            reader.get_bit(),
            Err(HpError::Truncated {
                needed: 1,
                available: 0
            })
        ));
    }
}
