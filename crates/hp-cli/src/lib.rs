//! `hp-cli` — single entry point for the Hutter Prize pipeline.
//!
//! Milestone M0 only needs a wired-up binary that proves the native
//! workspace builds reproducibly and can report deterministic telemetry.
//! The real `compress` / `decompress` / `verify` / `bench` commands arrive in
//! tasks 06-01 and 06-02.

use std::fmt::Write as _;

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-cli";

/// Version compiled into the crate (`Cargo.toml`).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Every native module linked into the CLI, with its role.
pub const MODULES: [(&str, &str, &str); 5] = [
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
    writeln!(out, "    hp-cli <COMMAND>").unwrap();
    writeln!(out).unwrap();
    writeln!(out, "COMMANDS:").unwrap();
    writeln!(out, "    version      Print the CLI and toolchain version").unwrap();
    writeln!(out, "    modules      List linked pipeline modules").unwrap();
    writeln!(out, "    selftest     Run the deterministic M0 self-test").unwrap();
    writeln!(out, "    help         Show this help").unwrap();
    writeln!(out).unwrap();
    writeln!(out, "PLANNED:").unwrap();
    writeln!(
        out,
        "    compress, decompress, verify, bench  (tasks 06-01 / 06-02)"
    )
    .unwrap();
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
        writeln!(out, "{name:<10} {version:<8} {role}").unwrap();
    }
    out
}

/// Runs the deterministic self-test and returns its FNV-1a digest.
///
/// The workload allocates a fixed buffer, fills it with a fixed LCG stream and
/// hashes it. It is intentionally allocation- and CPU-shaped so the telemetry
/// harness can observe peak RSS and CPU time without needing a corpus.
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
        assert_eq!(names, ["hp-core", "hp-pre", "hp-dsl", "hp-model", "hp-cli"]);
    }

    #[test]
    fn help_lists_the_m0_contract() {
        let help = help_text();
        for needle in ["version", "modules", "selftest", "compress", "decompress"] {
            assert!(help.contains(needle), "help is missing `{needle}`");
        }
    }
}
