//! Compact online recurrent sequence model (task 03-02).
//!
//! This is a deterministic, O(1)-per-step recurrent state with a learned
//! probability table. It is intentionally small and CPU-friendly; the decoder
//! replays exactly the same updates as the encoder, so no checkpoints are
//! stored.

/// An online sequence model with a fixed-size probability table.
#[derive(Debug, Clone)]
pub struct OnlineSequenceModel {
    hidden: u64,
    table: Vec<u16>,
    mask: usize,
}

impl OnlineSequenceModel {
    /// Creates a model with `1 << bits` probability slots.
    #[must_use]
    pub fn new(bits: u8) -> Self {
        let bits = bits.clamp(8, 24);
        let size = 1usize << bits;
        Self {
            hidden: 0x243f_6a88_85a3_08d3,
            table: vec![2048; size],
            mask: size - 1,
        }
    }

    /// Resets the recurrent state and table.
    pub fn reset(&mut self) {
        self.hidden = 0x243f_6a88_85a3_08d3;
        self.table.fill(2048);
    }

    /// Current recurrent state (diagnostics).
    #[must_use]
    pub const fn hidden(&self) -> u64 {
        self.hidden
    }

    /// Predicts the probability of the next bit (1..4095).
    #[must_use]
    pub fn predict(&self, c0: u16) -> u32 {
        let index = self.index(c0);
        u32::from(self.table[index]).clamp(1, 4095)
    }

    /// Updates the table after observing a bit.
    pub fn observe(&mut self, bit: u8, c0: u16) {
        let index = self.index(c0);
        let target = if bit & 1 == 0 { 0_i32 } else { 4096_i32 };
        let current = i32::from(self.table[index]);
        let updated = (current + ((target - current) >> 4)).clamp(1, 4095);
        self.table[index] = updated as u16;
    }

    /// Advances the recurrent state after a full byte.
    pub fn observe_byte(&mut self, byte: u8) {
        self.hidden ^= u64::from(byte).wrapping_mul(0x9e37_79b9_7f4a_7c15);
        self.hidden = self
            .hidden
            .rotate_left(9)
            .wrapping_mul(0xbf58_476d_1ce4_e5b9);
        self.hidden ^= self.hidden >> 29;
    }

    fn index(&self, c0: u16) -> usize {
        let mixed = self
            .hidden
            .wrapping_add(u64::from(c0).wrapping_mul(0x9e37_79b9_7f4a_7c15));
        let mixed = mixed ^ (mixed >> 33);
        (mixed as usize) & self.mask
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn predictions_are_deterministic() {
        let mut a = OnlineSequenceModel::new(12);
        let mut b = OnlineSequenceModel::new(12);
        for (index, byte) in b"deterministic online model".iter().enumerate() {
            let c0 = 1 + (index as u16 % 7);
            assert_eq!(a.predict(c0), b.predict(c0));
            a.observe(u8::from(index % 2 == 0), c0);
            b.observe(u8::from(index % 2 == 0), c0);
            a.observe_byte(*byte);
            b.observe_byte(*byte);
        }
    }

    #[test]
    fn learns_a_repeated_bit() {
        let mut model = OnlineSequenceModel::new(10);
        let c0 = 5;
        for _ in 0..200 {
            model.observe(1, c0);
        }
        assert!(model.predict(c0) > 3000);
        for _ in 0..400 {
            model.observe(0, c0);
        }
        assert!(model.predict(c0) < 1000);
    }
}
