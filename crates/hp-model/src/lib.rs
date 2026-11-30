//! `hp-model` — neuro-symbolic prediction and coding.
//!
//! Predictor + range coder, exposed as the byte coder used by the container.

pub mod coder;
pub mod graph;
pub mod matcher;
pub mod mixer;
pub mod model;
pub mod range;
pub mod rans;
pub mod sequence;
pub mod sse;

pub use coder::{
    compress, compress_with_config, compress_with_graph, compress_with_len, decompress,
    decompress_with_config, decompress_with_graph, decompress_with_len,
};
pub use graph::GraphPrior;
pub use matcher::MatchModel;
pub use mixer::Mixer;
pub use model::{ModelConfig, Predictor};
pub use range::{RangeDecoder, RangeEncoder};
pub use rans::{PROB_BITS, PROB_SCALE, RANS_L, RansDecoder, RansEncoder};
pub use sequence::OnlineSequenceModel;
pub use sse::Sse;

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-model";

/// Version compiled into the crate (`Cargo.toml`).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Returns the canonical crate identifier.
#[must_use]
pub const fn crate_name() -> &'static str {
    CRATE_NAME
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn identity_is_stable() {
        assert_eq!(crate_name(), "hp-model");
        assert!(!hp_core::VERSION.is_empty());
    }
}
