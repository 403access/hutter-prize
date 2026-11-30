//! LZ-style match model used as an extra context-mixing source.
//!
//! A hash table remembers where each context last occurred. While the current
//! history keeps matching, the model predicts the next byte from the previous
//! occurrence; confidence grows with the verified match length.

/// Match model with a fixed-size context hash table.
#[derive(Debug, Clone)]
pub struct MatchModel {
    table: Vec<u32>,
    mask: usize,
    history: Vec<u8>,
    match_pos: usize,
    match_len: u32,
    context_len: usize,
}

impl MatchModel {
    /// Creates a model with `1 << bits` hash slots and a 6-byte context.
    #[must_use]
    pub fn new(bits: u8) -> Self {
        Self::with_context(bits, 6)
    }

    /// Creates a model with an explicit context length.
    #[must_use]
    pub fn with_context(bits: u8, context_len: usize) -> Self {
        let bits = bits.clamp(12, 24);
        let size = 1usize << bits;
        Self {
            table: vec![u32::MAX; size],
            mask: size - 1,
            history: Vec::new(),
            match_pos: 0,
            match_len: 0,
            context_len: context_len.clamp(4, 16),
        }
    }

    /// Resets the match state.
    pub fn reset(&mut self) {
        self.table.fill(u32::MAX);
        self.history.clear();
        self.match_pos = 0;
        self.match_len = 0;
    }

    /// Number of bytes observed.
    #[must_use]
    pub fn history_len(&self) -> usize {
        self.history.len()
    }

    /// Current verified match length.
    #[must_use]
    pub const fn match_len(&self) -> u32 {
        self.match_len
    }

    /// Coarse match-length state used by the mixer.
    #[must_use]
    pub const fn state(&self) -> u8 {
        match self.match_len {
            0 => 0,
            1..=7 => 1,
            8..=11 => 2,
            12..=15 => 3,
            16..=23 => 4,
            24..=31 => 5,
            32..=47 => 6,
            _ => 7,
        }
    }

    /// Context length used for lookups.
    #[must_use]
    pub const fn context_len(&self) -> usize {
        self.context_len
    }

    /// Observes the next input byte and updates the match pointer.
    pub fn observe_byte(&mut self, byte: u8) {
        if self.match_len > 0 {
            if self.match_pos < self.history.len() && self.history[self.match_pos] == byte {
                self.match_pos = self.match_pos.saturating_add(1);
                self.match_len = self.match_len.saturating_add(1);
            } else {
                self.match_len = 0;
            }
        }

        self.history.push(byte);
        let context = self.context_len;
        if self.history.len() >= context {
            let start = self.history.len() - context;
            let index = self.index(start);
            if self.match_len == 0 {
                let candidate = self.table[index];
                if candidate != u32::MAX {
                    let position = candidate as usize;
                    if position >= context
                        && position < self.history.len()
                        && self.history[position - context..position] == self.history[start..]
                    {
                        self.match_pos = position;
                        self.match_len = context as u32;
                    }
                }
            }
            self.table[index] = self.history.len() as u32;
        }
    }

    /// Returns the byte predicted by the current match, if any.
    #[must_use]
    pub fn predict_byte(&self) -> Option<u8> {
        if self.match_len > 0 && self.match_pos < self.history.len() {
            Some(self.history[self.match_pos])
        } else {
            None
        }
    }

    /// Converts the match prediction into a bit probability (1..4095).
    #[must_use]
    pub fn predict_bit(&self, c0: u16) -> u32 {
        let Some(predicted) = self.predict_byte() else {
            return 2048;
        };
        let threshold = self.context_len as u32 + 2;
        if self.match_len < threshold {
            return 2048;
        }
        let k = 15_u32.saturating_sub(c0.leading_zeros()) as usize;
        if k >= 8 {
            return 2048;
        }
        let prefix = c0.wrapping_sub(1 << k);
        if (u16::from(predicted) >> (8 - k)) != prefix {
            return 2048;
        }
        let predicted_bit = (predicted >> (7 - k)) & 1;
        let boost = (self.match_len - self.context_len as u32).min(64) as i32 * 32;
        let p1 = if predicted_bit == 1 {
            2048 + boost
        } else {
            2048 - boost
        };
        p1.clamp(1, 4095) as u32
    }

    fn index(&self, start: usize) -> usize {
        let mut hash = 0xcbf2_9ce4_8422_2325_u64;
        for &byte in &self.history[start..start + self.context_len] {
            hash ^= u64::from(byte);
            hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
        }
        (hash as usize) & self.mask
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn predicts_repeated_sequences() {
        let mut model = MatchModel::new(12);
        for byte in b"abcabcabcabc" {
            model.observe_byte(*byte);
        }
        assert!(model.match_len() >= 6);
        assert_eq!(model.predict_byte(), Some(b'a'));
    }

    #[test]
    fn resets_on_mismatch() {
        let mut model = MatchModel::new(12);
        for byte in b"abcabcX" {
            model.observe_byte(*byte);
        }
        assert_eq!(model.match_len(), 0);
    }

    #[test]
    fn bit_prediction_follows_the_byte() {
        let mut model = MatchModel::new(12);
        for byte in b"hellohellohellohello" {
            model.observe_byte(*byte);
        }
        let predicted = model.predict_byte().unwrap();
        assert_eq!(predicted, b'h');
        let mut c0 = 1_u16;
        for shift in (4..8).rev() {
            let bit = (predicted >> shift) & 1;
            c0 = (c0 << 1) | u16::from(bit);
        }
        let p = model.predict_bit(c0);
        assert!(p != 2048);
    }

    #[test]
    fn deterministic() {
        let mut a = MatchModel::new(10);
        let mut b = MatchModel::new(10);
        for byte in b"deterministic match model".iter().cycle().take(100) {
            a.observe_byte(*byte);
            b.observe_byte(*byte);
            assert_eq!(a.predict_byte(), b.predict_byte());
            assert_eq!(a.match_len(), b.match_len());
        }
    }

    #[test]
    fn predicts_repeated_text_accurately() {
        let text = b"the quick brown fox jumps over the lazy dog. ".repeat(200);
        let mut model = MatchModel::new(16);
        let mut correct = 0_usize;
        let mut total = 0_usize;
        for &byte in &text {
            if let Some(predicted) = model.predict_byte() {
                total += 1;
                if predicted == byte {
                    correct += 1;
                }
            }
            model.observe_byte(byte);
        }
        assert!(total > text.len() / 2, "match model rarely active");
        let accuracy = correct as f64 / total as f64;
        assert!(
            accuracy > 0.95,
            "accuracy {accuracy:.4} ({correct}/{total})"
        );
    }
}
