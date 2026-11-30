//! CLI command implementations.

use std::fmt::Write as _;
use std::fs::{self, File};
use std::io::Read;
use std::time::Instant;

use hp_core::{Archive, HpError, Result, hex_digest, sha256};
use hp_pipeline::{Mode, PipelineConfig};
use hp_pre::{
    NodeKind, TokenKind, Wikitext, extract_from_mediawiki, is_mediawiki_xml, tag_name, tokenize,
};
use hp_qa::{fuzz, roundtrip};

use crate::{help_text, modules_text, pipeline_selftest, selftest_digest, version_text};

/// Dispatches one CLI invocation.
///
/// # Errors
///
/// Returns an error for I/O, parsing or pipeline failures.
pub fn run(args: &[String]) -> Result<u8> {
    let Some(command) = args.first().map(String::as_str) else {
        print!("{}", help_text());
        return Ok(0);
    };
    let rest = &args[1..];
    match command {
        "help" | "--help" | "-h" => {
            print!("{}", help_text());
            Ok(0)
        }
        "version" | "--version" | "-V" => {
            println!("{}", version_text());
            Ok(0)
        }
        "modules" => {
            print!("{}", modules_text());
            Ok(0)
        }
        "selftest" => {
            let digest = selftest_digest();
            println!("selftest ok digest={digest:016x}");
            pipeline_selftest()?;
            println!("pipeline selftest ok");
            Ok(0)
        }
        "compress" => command_compress(rest),
        "decompress" => command_decompress(rest),
        "verify" => command_verify(rest),
        "bench" => command_bench(rest),
        "analyze" => command_analyze(rest),
        "fuzz" => command_fuzz(rest),
        other => {
            eprintln!("hp-cli: unknown command `{other}`\n");
            eprint!("{}", help_text());
            Ok(2)
        }
    }
}

fn command_compress(args: &[String]) -> Result<u8> {
    let input_path = require_option(args, "--in")?;
    let output_path = require_option(args, "--out")?;
    let config = config_from_args(args)?;
    let input = read_input(&input_path, option_usize(args, "--max-bytes"))?;
    let started = Instant::now();
    let archive = hp_pipeline::compress(&input, config)?;
    let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
    fs::write(&output_path, &archive)?;
    let header = Archive::decode(&archive)?;
    let stats = CompressionStats {
        input_bytes: input.len(),
        output_bytes: archive.len(),
        ratio: ratio(archive.len(), input.len()),
        bpc: bits_per_byte(archive.len(), input.len()),
        mode: mode_name(header.mode).to_string(),
        flags: header.flags,
        elapsed_ms,
        archive_sha256: hex_digest(&sha256(&archive)),
    };
    print_compression_stats(&input_path, &output_path, &stats);
    if let Some(path) = option(args, "--json") {
        fs::write(path, stats.to_json())?;
    }
    Ok(0)
}

fn command_decompress(args: &[String]) -> Result<u8> {
    let input_path = require_option(args, "--in")?;
    let output_path = require_option(args, "--out")?;
    let archive = fs::read(&input_path)?;
    let started = Instant::now();
    let decoded = hp_pipeline::decompress(&archive)?;
    let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
    fs::write(&output_path, &decoded)?;
    let header = Archive::decode(&archive)?;
    let stats = DecompressionStats {
        archive_bytes: archive.len(),
        output_bytes: decoded.len(),
        original_bytes: header.original_len,
        elapsed_ms,
        output_sha256: hex_digest(&sha256(&decoded)),
    };
    print_decompression_stats(&input_path, &output_path, &stats);
    if let Some(path) = option(args, "--json") {
        fs::write(path, stats.to_json())?;
    }
    Ok(0)
}

fn command_verify(args: &[String]) -> Result<u8> {
    let input_path = require_option(args, "--in")?;
    let archive_path = require_option(args, "--archive")?;
    let original = read_input(&input_path, option_usize(args, "--max-bytes"))?;
    let archive = fs::read(&archive_path)?;
    let started = Instant::now();
    let report = roundtrip(&original, &archive)?;
    let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
    println!("verify: {}", if report.matches { "OK" } else { "FAILED" });
    println!(
        "  original: {} bytes  sha256={}",
        report.original_bytes, report.original_digest
    );
    println!(
        "  decoded:  {} bytes  sha256={}",
        report.decoded_bytes, report.decoded_digest
    );
    println!("  archive:  {} bytes", report.archive_bytes);
    if let Some(offset) = report.first_diff {
        println!("  first differing byte: {offset}");
    }
    println!("  elapsed:  {elapsed_ms:.1} ms");
    if let Some(path) = option(args, "--json") {
        fs::write(path, verify_json(&report, elapsed_ms))?;
    }
    Ok(u8::from(!report.matches))
}

fn command_bench(args: &[String]) -> Result<u8> {
    let input_path = require_option(args, "--in")?;
    let mut config = config_from_args(args)?;
    config.verify = false;
    let repeats = option_usize(args, "--repeats").unwrap_or(1).max(1);
    let input = read_input(&input_path, option_usize(args, "--max-bytes"))?;

    let mut compress_ms = 0.0;
    let mut decompress_ms = 0.0;
    let mut archive_bytes = 0;
    for _ in 0..repeats {
        let started = Instant::now();
        let archive = hp_pipeline::compress(&input, config)?;
        compress_ms += started.elapsed().as_secs_f64() * 1000.0;
        archive_bytes = archive.len();

        let started = Instant::now();
        let decoded = hp_pipeline::decompress(&archive)?;
        decompress_ms += started.elapsed().as_secs_f64() * 1000.0;
        if decoded != input {
            return Err(HpError::InvalidData("bench round-trip mismatch".into()));
        }
    }

    let stats = BenchStats {
        input_bytes: input.len(),
        archive_bytes,
        repeats,
        compress_ms_avg: compress_ms / repeats as f64,
        decompress_ms_avg: decompress_ms / repeats as f64,
        ratio: ratio(archive_bytes, input.len()),
        bpc: bits_per_byte(archive_bytes, input.len()),
        roundtrip_ok: true,
    };
    print_bench_stats(&input_path, &stats);
    if let Some(path) = option(args, "--json") {
        fs::write(path, stats.to_json())?;
    }
    Ok(0)
}

fn command_analyze(args: &[String]) -> Result<u8> {
    let input_path = require_option(args, "--in")?;
    let input = read_input(&input_path, option_usize(args, "--max-bytes"))?;
    let tokens = tokenize(&input);
    let pages = tokens
        .iter()
        .filter(|token| token.kind == TokenKind::OpenTag)
        .filter(|token| tag_name(token.raw(&input)) == Some("page"))
        .count();
    let text_bytes: usize = tokens
        .iter()
        .filter(|token| token.kind == TokenKind::Text)
        .map(|token| token.len())
        .sum();
    let graph = extract_from_mediawiki(&input);

    let mut nodes = 0;
    let mut headings = 0;
    let mut links = 0;
    let mut templates = 0;
    let mut tables = 0;
    let mut lists = 0;
    for token in &tokens {
        if token.kind != TokenKind::Text {
            continue;
        }
        let doc = Wikitext::parse(&String::from_utf8_lossy(token.raw(&input)));
        for node in doc.nodes() {
            nodes += 1;
            match &node.kind {
                NodeKind::Heading { .. } => headings += 1,
                NodeKind::Link { .. } => links += 1,
                NodeKind::Template { .. } => templates += 1,
                NodeKind::Table { .. } => tables += 1,
                NodeKind::ListItem { .. } => lists += 1,
                NodeKind::Text => {}
            }
        }
    }

    println!("analyze: {input_path}");
    println!("  bytes:      {}", input.len());
    println!("  mediawiki:  {}", is_mediawiki_xml(&input));
    println!("  xml tokens: {}", tokens.len());
    println!("  pages:      {pages}");
    println!("  text bytes: {text_bytes}");
    println!(
        "  ast nodes:  {nodes} (headings {headings}, links {links}, templates {templates}, tables {tables}, list items {lists})"
    );
    println!(
        "  spo:        {} triples, {} interned strings",
        graph.len(),
        graph.strings().len()
    );
    Ok(0)
}

fn command_fuzz(args: &[String]) -> Result<u8> {
    let iterations = option_usize(args, "--iterations")
        .unwrap_or(50)
        .min(1_000_000);
    let max_len = option_usize(args, "--max-len").unwrap_or(1024).max(1);
    let seed = option(args, "--seed")
        .map(|value| parse_u64(&value))
        .transpose()?
        .unwrap_or(0x5eed_1234_abcd_0001);
    fuzz(seed, iterations as u32, max_len)?;
    println!("fuzz: OK ({iterations} iterations, max_len {max_len}, seed {seed:#x})");
    Ok(0)
}

fn config_from_args(args: &[String]) -> Result<PipelineConfig> {
    let mode = match option(args, "--mode").as_deref() {
        None | Some("auto") => Mode::Auto,
        Some("raw") => Mode::Raw,
        Some("structured") => Mode::Structured,
        Some(other) => {
            return Err(HpError::InvalidData(format!(
                "unknown --mode `{other}` (expected auto, raw or structured)"
            )));
        }
    };
    let model_bits = option_usize(args, "--bits").map_or(20, |value| value as u8);
    if !(10..=24).contains(&model_bits) {
        return Err(HpError::InvalidData("--bits must be in 10..24".into()));
    }
    Ok(PipelineConfig {
        model_bits,
        mode,
        use_dsl: !has_flag(args, "--no-dsl"),
        use_graph: !has_flag(args, "--no-graph"),
        canonicalize: !has_flag(args, "--no-canonical"),
        try_both: !has_flag(args, "--no-try-both"),
        verify: !has_flag(args, "--no-verify"),
    })
}

fn read_input(path: &str, max_bytes: Option<usize>) -> Result<Vec<u8>> {
    let file = File::open(path)?;
    let mut data = Vec::new();
    match max_bytes {
        Some(limit) => {
            file.take(limit as u64).read_to_end(&mut data)?;
        }
        None => {
            let mut file = file;
            file.read_to_end(&mut data)?;
        }
    }
    Ok(data)
}

fn require_option(args: &[String], name: &str) -> Result<String> {
    option(args, name)
        .ok_or_else(|| HpError::InvalidData(format!("missing required {name} <path>")))
}

fn option(args: &[String], name: &str) -> Option<String> {
    args.iter()
        .position(|arg| arg == name)
        .and_then(|index| args.get(index + 1))
        .cloned()
}

fn option_usize(args: &[String], name: &str) -> Option<usize> {
    option(args, name).and_then(|value| value.parse().ok())
}

fn has_flag(args: &[String], name: &str) -> bool {
    args.iter().any(|arg| arg == name)
}

fn parse_u64(value: &str) -> Result<u64> {
    if let Some(hex) = value.strip_prefix("0x") {
        u64::from_str_radix(hex, 16)
            .map_err(|_| HpError::InvalidData(format!("invalid number `{value}`")))
    } else {
        value
            .parse()
            .map_err(|_| HpError::InvalidData(format!("invalid number `{value}`")))
    }
}

fn ratio(output: usize, input: usize) -> f64 {
    if input == 0 {
        0.0
    } else {
        output as f64 / input as f64
    }
}

fn bits_per_byte(output: usize, input: usize) -> f64 {
    if input == 0 {
        0.0
    } else {
        output as f64 * 8.0 / input as f64
    }
}

fn mode_name(mode: u8) -> &'static str {
    match mode {
        hp_pipeline::MODE_RAW => "raw",
        hp_pipeline::MODE_STRUCTURED => "structured",
        _ => "unknown",
    }
}

#[derive(Debug, Clone)]
struct CompressionStats {
    input_bytes: usize,
    output_bytes: usize,
    ratio: f64,
    bpc: f64,
    mode: String,
    flags: u16,
    elapsed_ms: f64,
    archive_sha256: String,
}

impl CompressionStats {
    fn to_json(&self) -> String {
        format!(
            "{{\"input_bytes\":{},\"output_bytes\":{},\"ratio\":{:.6},\"bpc\":{:.6},\"mode\":\"{}\",\"flags\":{},\"elapsed_ms\":{:.3},\"archive_sha256\":\"{}\"}}\n",
            self.input_bytes,
            self.output_bytes,
            self.ratio,
            self.bpc,
            json_escape(&self.mode),
            self.flags,
            self.elapsed_ms,
            self.archive_sha256
        )
    }
}

#[derive(Debug, Clone)]
struct DecompressionStats {
    archive_bytes: usize,
    output_bytes: usize,
    original_bytes: u64,
    elapsed_ms: f64,
    output_sha256: String,
}

impl DecompressionStats {
    fn to_json(&self) -> String {
        format!(
            "{{\"archive_bytes\":{},\"output_bytes\":{},\"original_bytes\":{},\"elapsed_ms\":{:.3},\"output_sha256\":\"{}\"}}\n",
            self.archive_bytes,
            self.output_bytes,
            self.original_bytes,
            self.elapsed_ms,
            self.output_sha256
        )
    }
}

#[derive(Debug, Clone)]
struct BenchStats {
    input_bytes: usize,
    archive_bytes: usize,
    repeats: usize,
    compress_ms_avg: f64,
    decompress_ms_avg: f64,
    ratio: f64,
    bpc: f64,
    roundtrip_ok: bool,
}

impl BenchStats {
    fn to_json(&self) -> String {
        format!(
            "{{\"input_bytes\":{},\"archive_bytes\":{},\"repeats\":{},\"compress_ms_avg\":{:.3},\"decompress_ms_avg\":{:.3},\"ratio\":{:.6},\"bpc\":{:.6},\"roundtrip_ok\":{}}}\n",
            self.input_bytes,
            self.archive_bytes,
            self.repeats,
            self.compress_ms_avg,
            self.decompress_ms_avg,
            self.ratio,
            self.bpc,
            self.roundtrip_ok
        )
    }
}

fn print_compression_stats(input_path: &str, output_path: &str, stats: &CompressionStats) {
    println!("compressed: {input_path} -> {output_path}");
    println!(
        "  {} -> {} bytes ({:.2}%, {:.3} bpc)",
        stats.input_bytes,
        stats.output_bytes,
        stats.ratio * 100.0,
        stats.bpc
    );
    println!(
        "  mode: {}  flags: {:#06x}  elapsed: {:.1} ms",
        stats.mode, stats.flags, stats.elapsed_ms
    );
    println!("  sha256: {}", stats.archive_sha256);
}

fn print_decompression_stats(input_path: &str, output_path: &str, stats: &DecompressionStats) {
    println!("decompressed: {input_path} -> {output_path}");
    println!(
        "  {} -> {} bytes (original {}) in {:.1} ms",
        stats.archive_bytes, stats.output_bytes, stats.original_bytes, stats.elapsed_ms
    );
    println!("  sha256: {}", stats.output_sha256);
}

fn print_bench_stats(input_path: &str, stats: &BenchStats) {
    println!("bench: {input_path}");
    println!(
        "  input: {} bytes  archive: {} bytes  ratio: {:.4}  bpc: {:.3}",
        stats.input_bytes, stats.archive_bytes, stats.ratio, stats.bpc
    );
    println!(
        "  compress: {:.2} ms avg  decompress: {:.2} ms avg  repeats: {}",
        stats.compress_ms_avg, stats.decompress_ms_avg, stats.repeats
    );
    println!(
        "  roundtrip: {}",
        if stats.roundtrip_ok { "OK" } else { "FAILED" }
    );
}

fn verify_json(report: &hp_qa::RoundtripReport, elapsed_ms: f64) -> String {
    let first_diff = report
        .first_diff
        .map_or_else(|| "null".to_string(), |value| value.to_string());
    format!(
        "{{\"matches\":{},\"archive_bytes\":{},\"original_bytes\":{},\"decoded_bytes\":{},\"original_sha256\":\"{}\",\"decoded_sha256\":\"{}\",\"first_diff\":{},\"elapsed_ms\":{:.3}}}\n",
        report.matches,
        report.archive_bytes,
        report.original_bytes,
        report.decoded_bytes,
        report.original_digest,
        report.decoded_digest,
        first_diff,
        elapsed_ms
    )
}

fn json_escape(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for character in value.chars() {
        match character {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            other => out.push(other),
        }
    }
    out
}

/// Prints a key/value table for ad-hoc use.
#[must_use]
pub fn format_kv(rows: &[(String, String)]) -> String {
    let mut out = String::new();
    for (key, value) in rows {
        writeln!(out, "{key}: {value}").unwrap();
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_options_and_flags() {
        let args = vec![
            "--in".to_string(),
            "a".to_string(),
            "--bits".to_string(),
            "14".to_string(),
            "--no-dsl".to_string(),
        ];
        assert_eq!(option(&args, "--in").as_deref(), Some("a"));
        assert_eq!(option_usize(&args, "--bits"), Some(14));
        assert!(has_flag(&args, "--no-dsl"));
        let config = config_from_args(&args).unwrap();
        assert_eq!(config.model_bits, 14);
        assert!(!config.use_dsl);
    }

    #[test]
    fn rejects_bad_modes_and_bits() {
        let args = vec!["--mode".to_string(), "nope".to_string()];
        assert!(config_from_args(&args).is_err());
        let args = vec!["--bits".to_string(), "2".to_string()];
        assert!(config_from_args(&args).is_err());
    }

    #[test]
    fn json_escaping() {
        assert_eq!(json_escape("a\"b\\c\n"), "a\\\"b\\\\c\\n");
    }
}
