//! Deterministic malformed-input / round-trip fuzzing (task 06-03).

use hp_core::{Archive, HpError, Result};
use hp_pipeline::{Mode, PipelineConfig, compress, decompress};

/// Deterministic fuzz pass over random inputs and containers.
///
/// # Errors
///
/// Returns an error when a generated round-trip fails.
pub fn fuzz(seed: u64, iterations: u32, max_len: usize) -> Result<()> {
    let mut state = seed;
    for iteration in 0..iterations {
        state = state
            .wrapping_mul(6_364_136_223_846_793_005)
            .wrapping_add(1);
        let len = (state as usize) % max_len.saturating_add(1);
        let mut input = Vec::with_capacity(len);
        for _ in 0..len {
            state = state
                .wrapping_mul(6_364_136_223_846_793_005)
                .wrapping_add(1);
            input.push((state >> 33) as u8);
        }
        let config = PipelineConfig {
            mode: if iteration % 2 == 0 {
                Mode::Raw
            } else {
                Mode::Structured
            },
            model_bits: 10,
            try_both: false,
            verify: true,
            ..PipelineConfig::fast()
        };
        let archive = compress(&input, config)?;
        let decoded = decompress(&archive)?;
        if decoded != input {
            return Err(HpError::InvalidData(format!(
                "fuzz iteration {iteration} failed at input length {len}"
            )));
        }
        // Container robustness: arbitrary bytes must never panic the parser.
        let _ = Archive::decode(&input);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fuzz_smoke() {
        fuzz(0x1234_5678, 20, 256).unwrap();
    }
}
