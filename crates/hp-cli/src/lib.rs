//! `hp-cli` — single entry point for the Hutter Prize pipeline.
//!
//! Commands: `compress`, `decompress`, `verify`, `bench`, `analyze`, `fuzz`,
//! `selftest`, `version`, `modules`, `help`.

use std::fmt::Write as _;

use hp_core::{HpError, Result};
use hp_pipeline::PipelineConfig;

pub mod commands;

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-cli";

/// Version compiled into the crate (`Cargo.toml`).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Every native module linked into the CLI, with its role.
pub const MODULES: [(&str, &str, &str); 7] = [
    (
        hp_core::CRATE_NAME,
        hp_core::VERSION,
        "deterministic core & codecs",
    ),
    (
        hp_pre::CRATE_NAME,
        hp_pre::VERSION,
        "XML/AST/SPO pre-processor",
    ),
    (
        hp_dsl::CRATE_NAME,
        hp_dsl::VERSION,
        "pattern miner & DSL VM",
    ),
    (
        hp_model::CRATE_NAME,
        hp_model::VERSION,
        "mixer & entropy coder",
    ),
    (
        hp_pipeline::CRATE_NAME,
        hp_pipeline::VERSION,
        "archive pipeline & decoder",
    ),
    (
        hp_qa::CRATE_NAME,
        hp_qa::VERSION,
        "verification & budget gates",
    ),
    (CRATE_NAME, VERSION, "command-line operations"),
];

/// Size of the deterministic buffer exercised by the self-test.
const SELFTEST_BYTES: usize = 8 * 1024 * 1024;

const FNV_OFFSET_BASIS: u64 = 0xcbf2_9ce4_8422_2325;
const FNV_PRIME: u64 = 0x0000_0100_0000_01b3;
const LCG_MULTIPLIER: u64 = 6_364_136_223_846_793_005;
const LCG_INCREMENT: u64 = 1_442_695_040_888_963_407;

/// Returns the CLI help text.
#[must_use]
pub fn help_text() -> String {
    let mut out = String::new();
    writeln!(out, "hp-cli {VERSION} — Hutter Prize pipeline").unwrap();
    writeln!(out).unwrap();
    writeln!(out, "USAGE:").unwrap();
    writeln!(out, "    hp-cli <COMMAND> [OPTIONS]").unwrap();
    writeln!(out).unwrap();
    writeln!(out, "COMMANDS:").unwrap();
    writeln!(out, "    compress     Compress a file into archive.hp").unwrap();
    writeln!(out, "    decompress   Reconstruct a file from archive.hp").unwrap();
    writeln!(out, "    verify       Bit-exact round-trip check (SHA-256)").unwrap();
    writeln!(
        out,
        "    bench        Time compression/decompression and report ratios"
    )
    .unwrap();
    writeln!(out, "    analyze      Show XML/wikitext/SPO statistics").unwrap();
    writeln!(
        out,
        "    fuzz         Deterministic malformed-input robustness run"
    )
    .unwrap();
    writeln!(out, "    selftest     Deterministic M0/M1 self-test").unwrap();
    writeln!(out, "    version      Print the CLI and toolchain version").unwrap();
    writeln!(out, "    modules      List linked pipeline modules").unwrap();
    writeln!(out, "    help         Show this help").unwrap();
    writeln!(out).unwrap();
    writeln!(out, "COMPRESS OPTIONS:").unwrap();
    writeln!(out, "    --in <path>            Input file (required)").unwrap();
    writeln!(out, "    --out <path>           Archive output (required)").unwrap();
    writeln!(out, "    --mode auto|raw|structured").unwrap();
    writeln!(
        out,
        "    --bits <10..24>        Model table size (default 20)"
    )
    .unwrap();
    writeln!(
        out,
        "    --no-dsl --no-graph --no-canonical --no-try-both --no-verify"
    )
    .unwrap();
    writeln!(
        out,
        "    --json <path>          Write machine-readable stats"
    )
    .unwrap();
    writeln!(out).unwrap();
    writeln!(out, "OTHER OPTIONS:").unwrap();
    writeln!(out, "    --archive <path>       Archive for verify").unwrap();
    writeln!(
        out,
        "    --max-bytes <n>        Benchmark/read only the first n bytes"
    )
    .unwrap();
    writeln!(
        out,
        "    --repeats <n>          Benchmark repetitions (default 1)"
    )
    .unwrap();
    writeln!(
        out,
        "    --iterations <n>       Fuzz iterations (default 50)"
    )
    .unwrap();
    writeln!(
        out,
        "    --max-len <n>          Fuzz maximum input length (default 1024)"
    )
    .unwrap();
    writeln!(out, "    --seed <n>             Fuzz seed").unwrap();
    out
}

/// Returns a one-line version banner.
#[must_use]
pub fn version_text() -> String {
    format!("hp-cli {VERSION} (deterministic build)")
}

/// Returns the linked-module table.
#[must_use]
pub fn modules_text() -> String {
    let mut out = String::new();
    for (name, version, role) in MODULES {
        writeln!(out, "{name:<14} {version:<8} {role}").unwrap();
    }
    out
}

/// Runs the deterministic buffer self-test and returns its FNV-1a digest.
#[must_use]
pub fn selftest_digest() -> u64 {
    let mut bytes = vec![0u8; SELFTEST_BYTES];
    let mut state = 0x9e37_79b9_7f4a_7c15_u64;
    for (index, byte) in bytes.iter_mut().enumerate() {
        state = state
            .wrapping_mul(LCG_MULTIPLIER)
            .wrapping_add(LCG_INCREMENT);
        *byte = ((state >> 33) as u8) ^ (index as u8);
    }
    fnv1a64(&bytes)
}

/// Runs a full pipeline round-trip on a deterministic XML sample.
///
/// # Errors
///
/// Returns an error when the pipeline self-check fails.
pub fn pipeline_selftest() -> Result<()> {
    let input = br#"<?xml version="1.0"?>
<mediawiki><page><title>Self Test</title><revision><text>{{Infobox test|ok=yes}}
== Heading ==
* Item 1
* Item 2
* Item 3
</text></revision></page></mediawiki>"#;
    let config = PipelineConfig::fast();
    let archive = hp_pipeline::compress(input, config)?;
    let decoded = hp_pipeline::decompress(&archive)?;
    if decoded != input {
        return Err(HpError::InvalidData(
            "pipeline self-test decoded bytes differ".into(),
        ));
    }
    Ok(())
}

fn fnv1a64(bytes: &[u8]) -> u64 {
    let mut hash = FNV_OFFSET_BASIS;
    for &byte in bytes {
        hash ^= u64::from(byte);
        hash = hash.wrapping_mul(FNV_PRIME);
    }
    hash
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn selftest_is_deterministic() {
        assert_eq!(selftest_digest(), selftest_digest());
        assert_eq!(selftest_digest(), 0x5e14_76f6_b14e_5460);
    }

    #[test]
    fn modules_are_linked_in_order() {
        let names: Vec<&str> = MODULES.iter().map(|(name, _, _)| *name).collect();
        assert_eq!(
            names,
            [
                "hp-core",
                "hp-pre",
                "hp-dsl",
                "hp-model",
                "hp-pipeline",
                "hp-qa",
                "hp-cli"
            ]
        );
    }

    #[test]
    fn help_lists_commands() {
        let help = help_text();
        for needle in [
            "compress",
            "decompress",
            "verify",
            "bench",
            "analyze",
            "fuzz",
        ] {
            assert!(help.contains(needle), "help is missing `{needle}`");
        }
    }

    #[test]
    fn pipeline_selftest_passes() {
        pipeline_selftest().unwrap();
    }
}
