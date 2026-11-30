//! Integer context mixer (task 03-03).
//!
//! A small adaptive linear mixer combines every prediction source. Weights are
//! kept as integers so encoder and decoder produce identical probabilities on
//! every platform.

/// Number of prediction sources.
pub const MODEL_COUNT: usize = 8;

/// Adaptive linear mixer with weights per bit-prefix context.
#[derive(Debug, Clone)]
pub struct Mixer {
    weights: Vec<[i32; MODEL_COUNT]>,
}

impl Mixer {
    /// Creates a mixer with equal initial weights.
    #[must_use]
    pub fn new() -> Self {
        Self {
            weights: vec![[256; MODEL_COUNT]; 256],
        }
    }

    /// Mixes predictions into one probability (1..4095).
    #[must_use]
    pub fn predict(&self, c0: u16, predictions: &[u32; MODEL_COUNT]) -> u32 {
        let weights = &self.weights[usize::from(c0).min(255)];
        let mut weighted = 0_i64;
        let mut weight_sum = 0_i64;
        for index in 0..MODEL_COUNT {
            let weight = i64::from(weights[index]);
            weighted += i64::from(predictions[index]) * weight;
            weight_sum += weight;
        }
        if weight_sum == 0 {
            return 2048;
        }
        (weighted / weight_sum).clamp(1, 4095) as u32
    }

    /// Updates mixer weights after observing a bit.
    pub fn update(&mut self, c0: u16, predictions: &[u32; MODEL_COUNT], bit: u8, mixed: u32) {
        let weights = &mut self.weights[usize::from(c0).min(255)];
        let target = if bit & 1 == 0 { 0_i32 } else { 4096_i32 };
        let error = target - mixed as i32;
        for index in 0..MODEL_COUNT {
            let signal = predictions[index] as i32 - 2048;
            let delta = (error * signal) >> 18;
            weights[index] = (weights[index] + delta).clamp(1, 4096);
        }
    }

    /// Current weights for a prefix context (diagnostics/tests).
    #[must_use]
    pub fn weights(&self, c0: u16) -> &[i32; MODEL_COUNT] {
        &self.weights[usize::from(c0).min(255)]
    }
}

impl Default for Mixer {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn equal_predictions_pass_through() {
        let mixer = Mixer::new();
        let predictions = [2048; MODEL_COUNT];
        assert_eq!(mixer.predict(1, &predictions), 2048);
    }

    #[test]
    fn adapts_weights_toward_useful_models() {
        let mut mixer = Mixer::new();
        let mut predictions = [2048; MODEL_COUNT];
        predictions[0] = 3800;
        predictions[1] = 400;
        let before = mixer.weights(3)[0];
        for _ in 0..1000 {
            let mixed = mixer.predict(3, &predictions);
            mixer.update(3, &predictions, 1, mixed);
        }
        assert!(mixer.weights(3)[0] > before);
        assert!(mixer.predict(3, &predictions) > 3000);
    }

    #[test]
    fn is_deterministic() {
        let mut a = Mixer::new();
        let mut b = Mixer::new();
        let predictions = [1000, 2000, 3000, 2048, 1500, 2500, 3500, 500];
        for index in 0..100 {
            let pa = a.predict(7, &predictions);
            let pb = b.predict(7, &predictions);
            assert_eq!(pa, pb);
            let bit = u8::from(index % 3 == 0);
            a.update(7, &predictions, bit, pa);
            b.update(7, &predictions, bit, pb);
        }
    }
}
