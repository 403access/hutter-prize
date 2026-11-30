//! Integer context mixer (task 03-03).
//!
//! A small adaptive linear mixer combines every prediction source. Weights are
//! kept as integers so encoder and decoder produce identical probabilities on
//! every platform. Weight sets are indexed by the bit prefix **and** a coarse
//! match-length state, so short noisy matches can be down-weighted while long
//! reliable matches are trusted.

/// Number of prediction sources.
pub const MODEL_COUNT: usize = 13;

/// Number of match-length states.
pub const MATCH_STATES: usize = 8;

const PREFIXES: usize = 256;

/// Adaptive linear mixer.
#[derive(Debug, Clone)]
pub struct Mixer {
    weights: Vec<[i32; MODEL_COUNT]>,
}

impl Mixer {
    /// Creates a mixer with equal initial weights. The optional graph and
    /// match sources start at zero so an inactive source cannot dilute the
    /// weighted average.
    #[must_use]
    pub fn new() -> Self {
        let mut weights = vec![[256; MODEL_COUNT]; PREFIXES * MATCH_STATES];
        for set in &mut weights {
            set[11] = 0;
            set[12] = 0;
        }
        Self { weights }
    }

    /// Mixes predictions into one probability (1..4095).
    #[must_use]
    pub fn predict(&self, c0: u16, match_state: u8, predictions: &[u32; MODEL_COUNT]) -> u32 {
        let weights = &self.weights[Self::index(c0, match_state)];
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
    pub fn update(
        &mut self,
        c0: u16,
        match_state: u8,
        predictions: &[u32; MODEL_COUNT],
        bit: u8,
        mixed: u32,
    ) {
        let weights = &mut self.weights[Self::index(c0, match_state)];
        let target = if bit & 1 == 0 { 0_i32 } else { 4096_i32 };
        let error = target - mixed as i32;
        for index in 0..MODEL_COUNT {
            let signal = predictions[index] as i32 - 2048;
            let delta = (error * signal) >> 18;
            weights[index] = (weights[index] + delta).clamp(0, 4096);
        }
    }

    /// Current weights for a prefix/state context (diagnostics/tests).
    #[must_use]
    pub fn weights(&self, c0: u16, match_state: u8) -> &[i32; MODEL_COUNT] {
        &self.weights[Self::index(c0, match_state)]
    }

    fn index(c0: u16, match_state: u8) -> usize {
        usize::from(match_state.min((MATCH_STATES - 1) as u8)) * PREFIXES
            + usize::from(c0).min(PREFIXES - 1)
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
        assert_eq!(mixer.predict(1, 0, &predictions), 2048);
    }

    #[test]
    fn adapts_weights_toward_useful_models() {
        let mut mixer = Mixer::new();
        let mut predictions = [2048; MODEL_COUNT];
        predictions[0] = 3800;
        predictions[1] = 400;
        let before = mixer.weights(3, 2)[0];
        for _ in 0..1000 {
            let mixed = mixer.predict(3, 2, &predictions);
            mixer.update(3, 2, &predictions, 1, mixed);
        }
        assert!(mixer.weights(3, 2)[0] > before);
        assert!(mixer.predict(3, 2, &predictions) > 3000);
    }

    #[test]
    fn match_states_have_independent_weights() {
        let mut mixer = Mixer::new();
        let mut predictions = [2048; MODEL_COUNT];
        predictions[12] = 4000;
        for _ in 0..500 {
            let mixed = mixer.predict(3, 7, &predictions);
            mixer.update(3, 7, &predictions, 1, mixed);
        }
        assert!(mixer.weights(3, 7)[12] > mixer.weights(3, 0)[12]);
        assert!(mixer.weights(3, 0)[12] == 0);
    }

    #[test]
    fn is_deterministic() {
        let mut a = Mixer::new();
        let mut b = Mixer::new();
        let predictions = [
            1000, 2000, 3000, 2048, 1500, 2500, 3500, 500, 2048, 2048, 2048, 2048, 2048,
        ];
        for index in 0..100 {
            let pa = a.predict(7, 3, &predictions);
            let pb = b.predict(7, 3, &predictions);
            assert_eq!(pa, pb);
            let bit = u8::from(index % 3 == 0);
            a.update(7, 3, &predictions, bit, pa);
            b.update(7, 3, &predictions, bit, pb);
        }
    }
}
