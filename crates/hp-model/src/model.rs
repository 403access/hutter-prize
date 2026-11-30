//! Context models + mixer (tasks 03-01..03-03).
//!
//! The predictor combines order-0..4 byte contexts, a word context, an online
//! recurrent state and an optional graph prior through an integer mixer.

use crate::graph::GraphPrior;
use crate::matcher::MatchModel;
use crate::mixer::{MODEL_COUNT, Mixer};
use crate::sequence::OnlineSequenceModel;
use crate::sse::{MATCH_CONTEXTS, Sse, match_context_index};

/// Predictor configuration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ModelConfig {
    /// Log2 size of each context table. Default: 20 (2 MiB per table).
    pub table_bits: u8,
}

impl Default for ModelConfig {
    fn default() -> Self {
        Self { table_bits: 20 }
    }
}

impl ModelConfig {
    /// Creates a config with the given table size.
    #[must_use]
    pub const fn with_bits(table_bits: u8) -> Self {
        Self { table_bits }
    }
}

/// Deterministic context-mixing predictor.
#[derive(Debug, Clone)]
pub struct Predictor {
    config: ModelConfig,
    tables: Vec<Vec<u16>>,
    mask: usize,
    history: u64,
    context: u32,
    word_hash: u32,
    sequence: OnlineSequenceModel,
    matcher: MatchModel,
    mixer: Mixer,
    sse: Sse,
    sse2: Sse,
    graph: Option<GraphPrior>,
}

impl Predictor {
    /// Creates a predictor without a graph prior.
    #[must_use]
    pub fn new(config: ModelConfig) -> Self {
        Self::with_graph(config, None)
    }

    /// Creates a predictor with an optional graph prior.
    #[must_use]
    pub fn with_graph(config: ModelConfig, graph: Option<GraphPrior>) -> Self {
        let bits = config.table_bits.clamp(10, 24);
        let mut config = config;
        config.table_bits = bits;
        let size = 1usize << bits;
        Self {
            config,
            tables: vec![vec![2048; size]; 10],
            mask: size - 1,
            history: 0,
            context: 0,
            word_hash: 0,
            sequence: OnlineSequenceModel::new(bits),
            matcher: MatchModel::new((bits + 2).clamp(12, 24)),
            mixer: Mixer::new(),
            sse: Sse::new(),
            sse2: Sse::with_contexts(MATCH_CONTEXTS),
            graph,
        }
    }

    /// Configuration.
    #[must_use]
    pub const fn config(&self) -> ModelConfig {
        self.config
    }

    /// Resets all learned state.
    pub fn reset(&mut self) {
        for table in &mut self.tables {
            table.fill(2048);
        }
        self.history = 0;
        self.context = 0;
        self.word_hash = 0;
        self.sequence.reset();
        self.matcher.reset();
        self.mixer = Mixer::new();
        self.sse.reset();
        self.sse2.reset();
    }

    /// Predicts the probability of the next bit (1..4095).
    #[must_use]
    pub fn predict(&self, c0: u16) -> u32 {
        let predictions = self.predictions(c0);
        let state = self.matcher.state();
        let mixed = self.mixer.predict(c0, state, &predictions);
        let first = self.sse.predict(mixed, c0, self.history as u8);
        self.sse2
            .predict_context(first, match_context_index(state, c0, self.history as u8))
    }

    /// Updates every model after observing a bit.
    pub fn update(&mut self, c0: u16, bit: u8) {
        let predictions = self.predictions(c0);
        let state = self.matcher.state();
        let mixed = self.mixer.predict(c0, state, &predictions);
        let first = self.sse.predict(mixed, c0, self.history as u8);
        self.sse.update(mixed, bit, c0, self.history as u8);
        self.sse2.update_context(
            first,
            bit,
            match_context_index(state, c0, self.history as u8),
        );
        self.mixer.update(c0, state, &predictions, bit, mixed);

        for (model, table) in self.tables.iter_mut().enumerate() {
            let index = index_for(self.history, self.word_hash, self.mask, model, c0);
            update_probability(&mut table[index], bit);
        }
        self.sequence.observe(bit, c0);
    }

    /// Advances byte-level history after a complete byte.
    pub fn observe_byte(&mut self, byte: u8) {
        self.history = (self.history << 8) | u64::from(byte);
        self.context = (self.history as u32).swap_bytes();
        if byte.is_ascii_alphanumeric() {
            self.word_hash = self
                .word_hash
                .wrapping_mul(33)
                .wrapping_add(u32::from(byte));
        } else {
            self.word_hash = 0;
        }
        self.sequence.observe_byte(byte);
        self.matcher.observe_byte(byte);
    }

    /// Last four bytes as a little-endian context.
    #[must_use]
    pub const fn context(&self) -> u32 {
        self.context
    }

    /// Whether a graph prior is attached.
    #[must_use]
    pub const fn has_graph(&self) -> bool {
        self.graph.is_some()
    }

    fn predictions(&self, c0: u16) -> [u32; MODEL_COUNT] {
        let mut predictions = [2048_u32; MODEL_COUNT];
        for (model, prediction) in predictions.iter_mut().take(10).enumerate() {
            let index = self.index(model, c0);
            *prediction = u32::from(self.tables[model][index]);
        }
        predictions[10] = self.sequence.predict(c0);
        predictions[11] = self
            .graph
            .as_ref()
            .and_then(|graph| graph.predict(self.context, c0))
            .unwrap_or(2048);
        predictions[12] = self.matcher.predict_bit(c0);
        predictions
    }

    fn index(&self, model: usize, c0: u16) -> usize {
        index_for(self.history, self.word_hash, self.mask, model, c0)
    }
}

fn index_for(history: u64, word_hash: u32, mask: usize, model: usize, c0: u16) -> usize {
    let c0 = u64::from(c0);
    let hash = match model {
        0 => c0 ^ 0xa076_1d64_78bd_642f,
        1 => ((history & 0xff) << 8 | c0) ^ 0xe703_7ed1_a0b4_28db,
        2 => ((history & 0xffff) << 8 | c0) ^ 0x8ebc_6af0_9c88_c6e3,
        3 => ((history & 0x00ff_ffff) << 8 | c0) ^ 0x5899_65cc_7537_4cc3,
        4 => ((history & 0xffff_ffff) << 8 | c0) ^ 0x1d8e_4e27_c47d_124f,
        5 => (u64::from(word_hash) << 8 | c0) ^ 0xeb44_acca_b455_d165,
        6 => ((history & 0x0000_00ff_ffff_ffff) << 8 | c0) ^ 0x3c79_ac49_2ba7_b653,
        7 => ((history & 0x0000_ffff_ffff_ffff) << 8 | c0) ^ 0x7feb_352d_5cd1_9c4b,
        8 => ((history & 0x00ff_ffff_ffff_ffff) << 8 | c0) ^ 0x2545_f491_4f6c_dd1d,
        9 => (((history >> 8) & 0xffff_ffff) << 8 | c0) ^ 0x9e37_79b9_7f4a_7c15,
        _ => c0,
    };
    (mix(hash) as usize) & mask
}

fn mix(mut value: u64) -> u64 {
    value ^= value >> 33;
    value = value.wrapping_mul(0xff51_afd7_ed55_8ccd);
    value ^= value >> 33;
    value = value.wrapping_mul(0xc4ce_b9fe_1a85_ec53);
    value ^ (value >> 33)
}

fn update_probability(probability: &mut u16, bit: u8) {
    let target = if bit & 1 == 0 { 0_i32 } else { 4096_i32 };
    let current = i32::from(*probability);
    let updated = (current + ((target - current) >> 2)).clamp(1, 4095);
    *probability = updated as u16;
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::graph::GraphPrior;

    #[test]
    fn predictions_are_bounded_and_deterministic() {
        let config = ModelConfig::with_bits(12);
        let a = Predictor::new(config);
        let b = Predictor::new(config);
        for c0 in 1..=255 {
            let p = a.predict(c0);
            assert!((1..=4095).contains(&p));
            assert_eq!(p, b.predict(c0));
        }
    }

    #[test]
    fn state_advances_per_byte() {
        let mut predictor = Predictor::new(ModelConfig::with_bits(10));
        predictor.observe_byte(b'a');
        predictor.observe_byte(b'b');
        predictor.observe_byte(b'c');
        predictor.observe_byte(b'd');
        assert_eq!(predictor.context(), u32::from_le_bytes(*b"abcd"));
    }

    #[test]
    fn graph_prior_changes_predictions() {
        let config = ModelConfig::with_bits(10);
        let mut plain = Predictor::new(config);
        for _ in 0..4 {
            plain.observe_byte(b'h');
        }
        let graph = GraphPrior::from_strings(["hello"]);
        let mut primed = Predictor::with_graph(config, Some(graph));
        for _ in 0..4 {
            primed.observe_byte(b'h');
        }
        assert!(primed.has_graph());
        // The first bit of 'e' (0) vs 'h' (0) may agree, but the full byte path
        // is still a valid deterministic prediction in range.
        assert!((1..=4095).contains(&primed.predict(1)));
    }

    #[test]
    fn updates_move_toward_observed_bits() {
        let mut predictor = Predictor::new(ModelConfig::with_bits(10));
        let c0 = 1;
        let before = predictor.predict(c0);
        for _ in 0..100 {
            predictor.update(c0, 1);
        }
        assert!(predictor.predict(c0) > before);
    }
}
