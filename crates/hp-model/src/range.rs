//! Adaptive binary range coder used by the context mixer.
//!
//! The model probabilities are adaptive, so the decoder must consume symbols in
//! the same forward order as the encoder. This carry-aware range coder does
//! exactly that; the static rANS codec in [`crate::rans`] is kept for
//! block/static coding experiments.

use hp_core::{HpError, Result};

const TOP: u32 = 1 << 24;
const PROB_SCALE: u32 = 4096;

/// Carry-aware range encoder.
#[derive(Debug, Clone)]
pub struct RangeEncoder {
    low: u64,
    range: u32,
    cache: u8,
    cache_size: u64,
    out: Vec<u8>,
}

impl RangeEncoder {
    /// Creates an encoder.
    #[must_use]
    pub fn new() -> Self {
        Self {
            low: 0,
            range: u32::MAX,
            cache: 0,
            cache_size: 1,
            out: Vec::new(),
        }
    }

    /// Encodes one bit with `p1` in `1..PROB_SCALE`.
    pub fn encode_bit(&mut self, bit: u8, p1: u32) {
        let p1 = p1.clamp(1, PROB_SCALE - 1);
        let p0 = PROB_SCALE - p1;
        let (cum, freq) = if bit & 1 == 0 { (0, p0) } else { (p0, p1) };
        self.range /= PROB_SCALE;
        self.low += u64::from(cum) * u64::from(self.range);
        self.range *= freq;
        while self.range < TOP {
            self.shift_low();
            self.range <<= 8;
        }
    }

    /// Flushes the final state.
    #[must_use]
    pub fn finish(mut self) -> Vec<u8> {
        for _ in 0..5 {
            self.shift_low();
        }
        self.out
    }

    fn shift_low(&mut self) {
        let low32 = self.low as u32;
        let carry = (self.low >> 32) as u8;
        if low32 < 0xff00_0000 || carry != 0 {
            let mut temp = self.cache;
            loop {
                self.out.push(temp.wrapping_add(carry));
                temp = 0xff;
                self.cache_size -= 1;
                if self.cache_size == 0 {
                    break;
                }
            }
            self.cache = (low32 >> 24) as u8;
        }
        self.cache_size += 1;
        self.low = (self.low << 8) & 0xffff_ffff;
    }
}

impl Default for RangeEncoder {
    fn default() -> Self {
        Self::new()
    }
}

/// Carry-aware range decoder.
#[derive(Debug, Clone)]
pub struct RangeDecoder<'a> {
    code: u32,
    range: u32,
    data: &'a [u8],
    pos: usize,
}

impl<'a> RangeDecoder<'a> {
    /// Creates a decoder over a forward-readable stream.
    ///
    /// The first byte is the encoder's initial cache/carry byte and is
    /// discarded, matching the LZMA-style 5-byte initialization.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] when fewer than five bytes exist.
    pub fn new(data: &'a [u8]) -> Result<Self> {
        if data.len() < 5 {
            return Err(HpError::Truncated {
                needed: 5,
                available: data.len(),
            });
        }
        let mut code = 0_u32;
        for &byte in &data[1..5] {
            code = (code << 8) | u32::from(byte);
        }
        Ok(Self {
            code,
            range: u32::MAX,
            data,
            pos: 5,
        })
    }

    /// Decodes one bit using the same `p1` as the encoder.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] when renormalization runs out of bytes.
    pub fn decode_bit(&mut self, p1: u32) -> Result<u8> {
        let p1 = p1.clamp(1, PROB_SCALE - 1);
        let p0 = PROB_SCALE - p1;
        self.range /= PROB_SCALE;
        let cum = (self.code / self.range).min(PROB_SCALE - 1);
        let bit = u8::from(cum >= p0);
        let (start, freq) = if bit == 0 { (0, p0) } else { (p0, p1) };
        self.code -= start * self.range;
        self.range *= freq;
        while self.range < TOP {
            let byte = *self.data.get(self.pos).ok_or(HpError::Truncated {
                needed: 1,
                available: 0,
            })?;
            self.pos += 1;
            self.code = (self.code << 8) | u32::from(byte);
            self.range <<= 8;
        }
        Ok(bit)
    }

    /// Bytes consumed so far.
    #[must_use]
    pub const fn position(&self) -> usize {
        self.pos
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pattern() -> Vec<(u8, u32)> {
        let mut values = Vec::new();
        let mut state = 0x1234_5678_u32;
        for index in 0..50_000 {
            state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let bit = ((state >> 31) & 1) as u8;
            let p1 = 1 + (state >> 20) % (PROB_SCALE - 1);
            if index % 7 == 0 {
                values.push((bit, 1));
            } else if index % 11 == 0 {
                values.push((bit, PROB_SCALE - 1));
            } else {
                values.push((bit, p1));
            }
        }
        values
    }

    #[test]
    fn roundtrips_mixed_probabilities() {
        let values = pattern();
        let mut encoder = RangeEncoder::new();
        for &(bit, p1) in &values {
            encoder.encode_bit(bit, p1);
        }
        let bytes = encoder.finish();
        let mut decoder = RangeDecoder::new(&bytes).unwrap();
        for (index, &(bit, p1)) in values.iter().enumerate() {
            assert_eq!(decoder.decode_bit(p1).unwrap(), bit, "bit {index}");
        }
    }

    #[test]
    fn handles_extreme_probabilities() {
        for (bit, p1) in [(0, 1), (0, 2048), (1, 4095), (1, 2048)] {
            let mut encoder = RangeEncoder::new();
            for _ in 0..5000 {
                encoder.encode_bit(bit, p1);
            }
            let bytes = encoder.finish();
            let mut decoder = RangeDecoder::new(&bytes).unwrap();
            for _ in 0..5000 {
                assert_eq!(decoder.decode_bit(p1).unwrap(), bit);
            }
        }
    }

    #[test]
    fn rejects_short_streams() {
        assert!(matches!(
            RangeDecoder::new(&[0, 1, 2]),
            Err(HpError::Truncated { .. })
        ));
    }
}
