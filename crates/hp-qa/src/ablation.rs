//! Per-module ablation measurements (task 05-03).

use hp_core::Result;
use hp_pipeline::{Mode, PipelineConfig, compress};

/// One ablation measurement.
#[derive(Debug, Clone, PartialEq)]
pub struct AblationResult {
    /// Variant label.
    pub label: String,
    /// Archive size.
    pub archive_bytes: usize,
    /// Archive bytes divided by input bytes.
    pub ratio: f64,
}

/// Runs a set of pipeline variants and reports their archive sizes.
///
/// # Errors
///
/// Returns an error if any variant fails to compress.
pub fn run_ablation(
    input: &[u8],
    variants: &[(&str, PipelineConfig)],
) -> Result<Vec<AblationResult>> {
    let mut results = Vec::with_capacity(variants.len());
    for (label, config) in variants {
        let archive = compress(input, *config)?;
        results.push(AblationResult {
            label: (*label).to_string(),
            archive_bytes: archive.len(),
            ratio: archive.len() as f64 / input.len().max(1) as f64,
        });
    }
    Ok(results)
}

/// The standard ablation matrix.
#[must_use]
pub fn default_variants(base: PipelineConfig) -> Vec<(&'static str, PipelineConfig)> {
    vec![
        (
            "raw",
            PipelineConfig {
                mode: Mode::Raw,
                ..base
            },
        ),
        (
            "structured",
            PipelineConfig {
                mode: Mode::Structured,
                ..base
            },
        ),
        (
            "structured-no-graph",
            PipelineConfig {
                mode: Mode::Structured,
                use_graph: false,
                ..base
            },
        ),
        (
            "structured-no-dsl",
            PipelineConfig {
                mode: Mode::Structured,
                use_dsl: false,
                ..base
            },
        ),
        (
            "structured-no-canonical",
            PipelineConfig {
                mode: Mode::Structured,
                canonicalize: false,
                ..base
            },
        ),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ablation_reports_variants() {
        let input = b"{{Infobox prize|year=2006}}\nplain text\n".repeat(5);
        let results = run_ablation(&input, &default_variants(PipelineConfig::fast())).unwrap();
        assert_eq!(results.len(), 5);
        assert!(results.iter().all(|result| result.archive_bytes > 0));
    }
}
