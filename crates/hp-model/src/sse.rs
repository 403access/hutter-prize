//! Secondary symbol estimation (SSE/APM) stages.
//!
//! A mixed probability is refined through an interpolated probability table.
//! Stage 1 is keyed by the bit prefix and previous byte; stage 2 is keyed by
//! the bit prefix and match state so it can calibrate short/long matches
//! differently. Encoder and decoder update the same tables after every bit.

const BINS: usize = 33;
const PREFIXES: usize = 256;
const BYTE_CONTEXTS: usize = PREFIXES * 256;
/// Number of match-state contexts for the second stage.
pub const MATCH_CONTEXTS: usize = PREFIXES * 256 * 8;

/// Context index for the match-state stage.
#[must_use]
pub fn match_context_index(state: u8, c0: u16, last_byte: u8) -> usize {
    ((state.min(7) as usize) * 256 + usize::from(last_byte)) * PREFIXES + (c0 as usize).min(255)
}

/// Adaptive probability map.
#[derive(Debug, Clone)]
pub struct Sse {
    table: Vec<[u16; BINS]>,
}

impl Sse {
    /// Creates the byte-context stage.
    #[must_use]
    pub fn new() -> Self {
        Self::with_contexts(BYTE_CONTEXTS)
    }

    /// Creates a stage with an explicit number of contexts.
    #[must_use]
    pub fn with_contexts(contexts: usize) -> Self {
        Self {
            table: vec![identity_row(); contexts.max(1)],
        }
    }

    /// Resets the map to the identity mapping.
    pub fn reset(&mut self) {
        self.table.fill(identity_row());
    }

    /// Refines a mixed probability (1..4095) using the byte context.
    #[must_use]
    pub fn predict(&self, mixed: u32, c0: u16, last_byte: u8) -> u32 {
        self.predict_context(
            mixed,
            usize::from(last_byte) * PREFIXES + usize::from(c0).min(255),
        )
    }

    /// Updates the byte-context stage.
    pub fn update(&mut self, mixed: u32, bit: u8, c0: u16, last_byte: u8) {
        self.update_context(
            mixed,
            bit,
            usize::from(last_byte) * PREFIXES + usize::from(c0).min(255),
        );
    }

    /// Refines a probability with an explicit context index.
    #[must_use]
    pub fn predict_context(&self, mixed: u32, context: usize) -> u32 {
        let context = context.min(self.table.len() - 1);
        let probability = mixed.clamp(1, 4095) as usize;
        let bin = (probability >> 7).min(BINS - 2);
        let fraction = probability & 127;
        let low = u32::from(self.table[context][bin]);
        let high = u32::from(self.table[context][bin + 1]);
        ((low * (128 - fraction as u32) + high * fraction as u32) >> 7).clamp(1, 4095)
    }

    /// Updates a probability with an explicit context index.
    pub fn update_context(&mut self, mixed: u32, bit: u8, context: usize) {
        let context = context.min(self.table.len() - 1);
        let probability = mixed.clamp(1, 4095) as usize;
        let bin = (probability >> 7).min(BINS - 2);
        let target = if bit & 1 == 0 { 0_i32 } else { 4096_i32 };
        self.table[context][bin] = update_value(self.table[context][bin], target);
        self.table[context][bin + 1] = update_value(self.table[context][bin + 1], target);
    }
}

impl Default for Sse {
    fn default() -> Self {
        Self::new()
    }
}

fn identity_row() -> [u16; BINS] {
    let mut row = [0_u16; BINS];
    for (index, value) in row.iter_mut().enumerate() {
        *value = ((index * 4096) / (BINS - 1)).clamp(1, 4095) as u16;
    }
    row
}

fn update_value(value: u16, target: i32) -> u16 {
    let current = i32::from(value);
    (current + ((target - current) >> 6)).clamp(1, 4095) as u16
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn identity_on_a_fresh_map() {
        let sse = Sse::new();
        for p in [1_u32, 512, 2048, 3000, 4095] {
            let out = sse.predict(p, 1, b'a');
            assert!(out.abs_diff(p) <= 2, "p {p} -> {out}");
        }
    }

    #[test]
    fn learns_a_repeated_bit() {
        let mut sse = Sse::new();
        for _ in 0..500 {
            sse.update(2048, 1, 5, b'x');
        }
        assert!(sse.predict(2048, 5, b'x') > 3000);
    }

    #[test]
    fn match_state_stage_is_independent() {
        let mut sse = Sse::with_contexts(MATCH_CONTEXTS);
        let context = match_context_index(7, 3, b'x');
        for _ in 0..500 {
            sse.update_context(2048, 1, context);
        }
        assert!(sse.predict_context(2048, context) > 3000);
        assert_eq!(sse.predict_context(2048, 0), 2048);
    }

    #[test]
    fn is_deterministic() {
        let mut a = Sse::new();
        let mut b = Sse::new();
        for index in 0..1000 {
            let p = 100 + (index * 37 % 3900) as u32;
            let pa = a.predict(p, 7, b'q');
            let pb = b.predict(p, 7, b'q');
            assert_eq!(pa, pb);
            let bit = u8::from(index % 2 == 0);
            a.update(p, bit, 7, b'q');
            b.update(p, bit, 7, b'q');
        }
    }
}
