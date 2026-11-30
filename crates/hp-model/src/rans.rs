//! Binary range asymmetric numeral system (rANS) codec (task 03-04).
//!
//! The coder works on binary decisions with a 12-bit probability. Encoder and
//! decoder must use exactly the same probability sequence; the context mixer
//! guarantees that by replaying deterministic model updates.

use hp_core::{HpError, Result};

/// Probability precision.
pub const PROB_BITS: u32 = 12;
/// Probability scale (4096).
pub const PROB_SCALE: u32 = 1 << PROB_BITS;
/// Lower bound of the rANS state.
pub const RANS_L: u32 = 1 << 23;

/// Encodes a sequence of binary decisions.
#[derive(Debug, Clone)]
pub struct RansEncoder {
    state: u32,
    out: Vec<u8>,
}

impl RansEncoder {
    /// Creates an encoder with the canonical initial state.
    #[must_use]
    pub fn new() -> Self {
        Self {
            state: RANS_L,
            out: Vec::new(),
        }
    }

    /// Encodes one bit with `p1` (probability of 1, in `1..PROB_SCALE`).
    pub fn encode_bit(&mut self, bit: u8, p1: u32) {
        let p1 = p1.clamp(1, PROB_SCALE - 1);
        let p0 = PROB_SCALE - p1;
        let (start, freq) = if bit & 1 == 0 { (0, p0) } else { (p0, p1) };

        let x_max = ((RANS_L >> PROB_BITS) << 8).wrapping_mul(freq);
        while self.state >= x_max {
            self.out.push((self.state & 0xff) as u8);
            self.state >>= 8;
        }
        self.state = (self.state / freq) * PROB_SCALE + (self.state % freq) + start;
    }

    /// Flushes the state and returns the forward-readable byte stream.
    #[must_use]
    pub fn finish(mut self) -> Vec<u8> {
        for _ in 0..4 {
            self.out.push((self.state & 0xff) as u8);
            self.state >>= 8;
        }
        self.out.reverse();
        self.out
    }
}

impl Default for RansEncoder {
    fn default() -> Self {
        Self::new()
    }
}

/// Decodes a binary rANS stream.
#[derive(Debug, Clone)]
pub struct RansDecoder<'a> {
    state: u32,
    data: &'a [u8],
    pos: usize,
}

impl<'a> RansDecoder<'a> {
    /// Creates a decoder over a forward-readable stream.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::Truncated`] when fewer than four flush bytes exist.
    pub fn new(data: &'a [u8]) -> Result<Self> {
        if data.len() < 4 {
            return Err(HpError::Truncated {
                needed: 4,
                available: data.len(),
            });
        }
        let mut state = 0_u32;
        for &byte in &data[..4] {
            state = (state << 8) | u32::from(byte);
        }
        Ok(Self {
            state,
            data,
            pos: 4,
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
        let slot = self.state & (PROB_SCALE - 1);
        let bit = u8::from(slot >= p0);
        let (start, freq) = if bit == 0 { (0, p0) } else { (p0, p1) };
        self.state = freq * (self.state >> PROB_BITS) + slot - start;
        while self.state < RANS_L {
            let byte = *self.data.get(self.pos).ok_or(HpError::Truncated {
                needed: 1,
                available: 0,
            })?;
            self.pos += 1;
            self.state = (self.state << 8) | u32::from(byte);
        }
        Ok(bit)
    }

    /// Bytes consumed so far.
    #[must_use]
    pub const fn position(&self) -> usize {
        self.pos
    }

    /// Current state (useful for diagnostics).
    #[must_use]
    pub const fn state(&self) -> u32 {
        self.state
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pattern() -> Vec<(u8, u32)> {
        let mut values = Vec::new();
        let mut state = 0x1234_5678_u32;
        for index in 0..20_000 {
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
        let mut encoder = RansEncoder::new();
        for &(bit, p1) in &values {
            encoder.encode_bit(bit, p1);
        }
        let bytes = encoder.finish();
        let mut decoder = RansDecoder::new(&bytes).unwrap();
        // rANS is a stack codec: static sequences are decoded in reverse.
        for (index, &(bit, p1)) in values.iter().rev().enumerate() {
            assert_eq!(decoder.decode_bit(p1).unwrap(), bit, "bit {index}");
        }
    }

    #[test]
    fn handles_all_zeros_and_ones() {
        for (bit, p1) in [(0, 1), (0, 2048), (1, 4095), (1, 2048)] {
            let mut encoder = RansEncoder::new();
            for _ in 0..1000 {
                encoder.encode_bit(bit, p1);
            }
            let bytes = encoder.finish();
            let mut decoder = RansDecoder::new(&bytes).unwrap();
            for _ in 0..1000 {
                assert_eq!(decoder.decode_bit(p1).unwrap(), bit);
            }
        }
    }

    #[test]
    fn rejects_short_streams() {
        assert!(matches!(
            RansDecoder::new(&[0, 1, 2]),
            Err(HpError::Truncated { .. })
        ));
    }
}
