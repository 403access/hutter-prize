//! Secondary symbol estimation (SSE/APM) stage.
//!
//! The mixer output is refined through an interpolated probability table keyed
//! by the current bit prefix and the previous byte. Encoder and decoder update
//! the same table after every bit.

const BINS: usize = 33;
const PREFIXES: usize = 256;
const CONTEXTS: usize = PREFIXES * 256;

/// Adaptive probability map.
#[derive(Debug, Clone)]
pub struct Sse {
    table: Vec<[u16; BINS]>,
}

impl Sse {
    /// Creates an SSE map initialized to the identity mapping.
    #[must_use]
    pub fn new() -> Self {
        let mut row = [0_u16; BINS];
        for (index, value) in row.iter_mut().enumerate() {
            *value = ((index * 4096) / (BINS - 1)).clamp(1, 4095) as u16;
        }
        Self {
            table: vec![row; CONTEXTS],
        }
    }

    /// Resets the map to the identity mapping.
    pub fn reset(&mut self) {
        let mut row = [0_u16; BINS];
        for (index, value) in row.iter_mut().enumerate() {
            *value = ((index * 4096) / (BINS - 1)).clamp(1, 4095) as u16;
        }
        self.table.fill(row);
    }

    /// Refines a mixed probability (1..4095).
    #[must_use]
    pub fn predict(&self, mixed: u32, c0: u16, last_byte: u8) -> u32 {
        let context = context_index(c0, last_byte);
        let probability = mixed.clamp(1, 4095) as usize;
        let bin = (probability >> 7).min(BINS - 2);
        let fraction = probability & 127;
        let low = u32::from(self.table[context][bin]);
        let high = u32::from(self.table[context][bin + 1]);
        ((low * (128 - fraction as u32) + high * fraction as u32) >> 7).clamp(1, 4095)
    }

    /// Updates both neighbouring bins after observing a bit.
    pub fn update(&mut self, mixed: u32, bit: u8, c0: u16, last_byte: u8) {
        let context = context_index(c0, last_byte);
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

fn context_index(c0: u16, last_byte: u8) -> usize {
    usize::from(last_byte) * PREFIXES + usize::from(c0).min(PREFIXES - 1)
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
