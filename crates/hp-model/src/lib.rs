//! `hp-model` — neuro-symbolic prediction and coding.
//!
//! Context models, an adaptive mixer and an online recurrent state.

pub mod graph;
pub mod mixer;
pub mod model;
pub mod sequence;

pub use graph::GraphPrior;
pub use mixer::Mixer;
pub use model::{ModelConfig, Predictor};
pub use sequence::OnlineSequenceModel;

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
