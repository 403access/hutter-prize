//! End-to-end pipeline: structured decomposition, optional DSL/graph, coder,
//! container assembly and deterministic reconstruction (04-02 / 04-03).

use hp_core::{Archive, HpError, Result, Stream, codec};
use hp_dsl::Program;
use hp_model::{GraphPrior, ModelConfig};
use hp_pre::{
    Canonical, ChannelSet, Mode as ChannelMode, SpoGraph, canonicalize, decode_patches,
    encode_patches, extract_from_mediawiki, restore,
};

/// Raw single-stream mode.
pub const MODE_RAW: u8 = 0;
/// Structured XML channel mode.
pub const MODE_STRUCTURED: u8 = 1;

/// Stream ids.
pub const STREAM_META: u8 = 0;
/// Markup channel.
pub const STREAM_MARKUP: u8 = 1;
/// Canonical text channel.
pub const STREAM_TEXT: u8 = 2;
/// Exact patch stream.
pub const STREAM_PATCHES: u8 = 3;
/// SPO graph stream.
pub const STREAM_GRAPH: u8 = 4;
/// DSL program stream.
pub const STREAM_DSL: u8 = 5;

/// Feature flag: text is stored as a DSL program.
pub const FLAG_DSL: u16 = 1 << 0;
/// Feature flag: an SPO graph stream is present.
pub const FLAG_GRAPH: u16 = 1 << 1;
/// Feature flag: an exact patch stream is present.
pub const FLAG_PATCHES: u16 = 1 << 2;

const FEATURE_MASK: u16 = 0x00ff;
const BITS_SHIFT: u16 = 8;

/// Decomposition policy.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// Structured for MediaWiki XML, raw otherwise.
    Auto,
    /// Always use the raw single-stream pipeline.
    Raw,
    /// Force XML channel decomposition.
    Structured,
}

/// Pipeline configuration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct PipelineConfig {
    /// Model table size (clamped to 10..24).
    pub model_bits: u8,
    /// Decomposition policy.
    pub mode: Mode,
    /// Try the DSL synthesizer on the text channel.
    pub use_dsl: bool,
    /// Try the SPO graph prior.
    pub use_graph: bool,
    /// Canonicalize line endings / trailing whitespace.
    pub canonicalize: bool,
    /// Compare raw and structured archives when both are possible.
    pub try_both: bool,
    /// Decode after compressing and fail on a mismatch.
    pub verify: bool,
}

impl Default for PipelineConfig {
    fn default() -> Self {
        Self {
            model_bits: 20,
            mode: Mode::Auto,
            use_dsl: true,
            use_graph: true,
            canonicalize: true,
            try_both: true,
            verify: true,
        }
    }
}

impl PipelineConfig {
    /// A small, fast configuration for tests and fuzzing.
    #[must_use]
    pub const fn fast() -> Self {
        Self {
            model_bits: 12,
            mode: Mode::Auto,
            use_dsl: true,
            use_graph: true,
            canonicalize: true,
            try_both: true,
            verify: true,
        }
    }
}

/// Compresses `input` into an `archive.hp` byte vector.
///
/// # Errors
///
/// Returns an error if the internal self-check fails or the container cannot be
/// assembled.
pub fn compress(input: &[u8], config: PipelineConfig) -> Result<Vec<u8>> {
    let bits = config.model_bits.clamp(10, 24);
    let archive = match config.mode {
        Mode::Raw => raw_archive(input, bits)?,
        Mode::Structured => structured_archive(input, config, bits)?,
        Mode::Auto => {
            if hp_pre::is_mediawiki_xml(input) {
                let structured = structured_archive(input, config, bits)?;
                if config.try_both {
                    let raw = raw_archive(input, bits)?;
                    if raw.encode().len() < structured.encode().len() {
                        raw
                    } else {
                        structured
                    }
                } else {
                    structured
                }
            } else {
                raw_archive(input, bits)?
            }
        }
    };
    let bytes = archive.encode();
    if config.verify {
        let decoded = decompress(&bytes)?;
        if decoded != input {
            return Err(HpError::InvalidData(
                "pipeline self-check failed: decoded bytes differ".into(),
            ));
        }
    }
    Ok(bytes)
}

/// Decompresses an `archive.hp` byte vector.
///
/// # Errors
///
/// Returns an error for corrupt containers, unsupported codecs or channel
/// reconstruction failures.
pub fn decompress(bytes: &[u8]) -> Result<Vec<u8>> {
    let archive = Archive::decode(bytes)?;
    let bits = model_bits(&archive);
    let features = archive.flags & FEATURE_MASK;
    let original_len = usize::try_from(archive.original_len)
        .map_err(|_| HpError::InvalidData("original length too large".into()))?;

    match archive.mode {
        MODE_RAW => {
            let stream = require_stream(&archive, STREAM_META)?;
            let data = decompress_stream(stream, bits, None)?;
            if data.len() != original_len {
                return Err(HpError::InvalidData(format!(
                    "raw length {} != original {original_len}",
                    data.len()
                )));
            }
            Ok(data)
        }
        MODE_STRUCTURED => {
            let meta = decompress_stream(require_stream(&archive, STREAM_META)?, bits, None)?;
            let markup = decompress_stream(require_stream(&archive, STREAM_MARKUP)?, bits, None)?;

            let graph = if features & FLAG_GRAPH != 0 {
                let raw = decompress_stream(require_stream(&archive, STREAM_GRAPH)?, bits, None)?;
                Some(SpoGraph::decode(&raw)?)
            } else {
                None
            };
            let prior = graph.as_ref().map(graph_prior);

            let canonical_text = if features & FLAG_DSL != 0 {
                let raw =
                    decompress_stream(require_stream(&archive, STREAM_DSL)?, bits, prior.as_ref())?;
                let program = Program::decode(&raw)?;
                program.execute_limited(original_len)?
            } else {
                decompress_stream(require_stream(&archive, STREAM_TEXT)?, bits, prior.as_ref())?
            };

            let text = if features & FLAG_PATCHES != 0 {
                let raw = decompress_stream(require_stream(&archive, STREAM_PATCHES)?, bits, None)?;
                let patches = decode_patches(&raw, canonical_text.len())?;
                restore(&canonical_text, &patches)?
            } else {
                canonical_text
            };

            let channels = ChannelSet {
                mode: ChannelMode::Xml,
                original_len,
                meta,
                markup,
                text,
            };
            let out = channels.recompose()?;
            if out.len() != original_len {
                return Err(HpError::InvalidData(format!(
                    "recomposed length {} != original {original_len}",
                    out.len()
                )));
            }
            Ok(out)
        }
        mode => Err(HpError::InvalidData(format!(
            "unknown pipeline mode {mode}"
        ))),
    }
}

fn raw_archive(input: &[u8], bits: u8) -> Result<Archive> {
    let encoded = hp_model::compress_with_config(input, ModelConfig::with_bits(bits));
    let mut archive = Archive::new(MODE_RAW, input.len() as u64);
    archive.flags = u16::from(bits) << BITS_SHIFT;
    archive.push(Stream::new(
        STREAM_META,
        codec::CONTEXT_MIXER,
        input.len() as u64,
        encoded,
    ))?;
    Ok(archive)
}

fn structured_archive(input: &[u8], config: PipelineConfig, bits: u8) -> Result<Archive> {
    let channels = ChannelSet::decompose_xml(input);
    let meta = compress_stream(&channels.meta, bits, None);
    let markup = compress_stream(&channels.markup, bits, None);

    let canonical = if config.canonicalize {
        canonicalize(&channels.text)
    } else {
        Canonical {
            data: channels.text.clone(),
            patches: Vec::new(),
        }
    };

    let graph = build_graph(input, config);
    let prior = graph.as_ref().map(graph_prior);

    let text_encoded = compress_stream(&canonical.data, bits, prior.as_ref());
    let dsl_candidate = if config.use_dsl {
        hp_dsl::encode_best(&canonical.data).map(|program| {
            let raw = program.encode();
            let encoded = compress_stream(&raw, bits, prior.as_ref());
            (raw, encoded)
        })
    } else {
        None
    };

    let (text_stream, dsl_stream) = match dsl_candidate {
        Some((raw, encoded)) if encoded.len() < text_encoded.len() => (None, Some((raw, encoded))),
        _ => (Some((canonical.data.clone(), text_encoded)), None),
    };

    let patch_stream = if canonical.patches.is_empty() {
        None
    } else {
        let raw = encode_patches(&canonical.patches);
        let encoded = compress_stream(&raw, bits, None);
        Some((raw, encoded))
    };

    let graph_stream = graph.map(|graph| {
        let raw = graph.encode();
        let encoded = compress_stream(&raw, bits, None);
        (raw, encoded)
    });

    let mut flags = u16::from(bits) << BITS_SHIFT;
    if dsl_stream.is_some() {
        flags |= FLAG_DSL;
    }
    if graph_stream.is_some() {
        flags |= FLAG_GRAPH;
    }
    if patch_stream.is_some() {
        flags |= FLAG_PATCHES;
    }

    let mut archive = Archive::new(MODE_STRUCTURED, input.len() as u64);
    archive.flags = flags;
    archive.push(Stream::new(
        STREAM_META,
        codec::CONTEXT_MIXER,
        channels.meta.len() as u64,
        meta,
    ))?;
    archive.push(Stream::new(
        STREAM_MARKUP,
        codec::CONTEXT_MIXER,
        channels.markup.len() as u64,
        markup,
    ))?;
    if let Some((raw, encoded)) = text_stream {
        archive.push(Stream::new(
            STREAM_TEXT,
            codec::CONTEXT_MIXER,
            raw.len() as u64,
            encoded,
        ))?;
    }
    if let Some((raw, encoded)) = dsl_stream {
        archive.push(Stream::new(
            STREAM_DSL,
            codec::CONTEXT_MIXER,
            raw.len() as u64,
            encoded,
        ))?;
    }
    if let Some((raw, encoded)) = patch_stream {
        archive.push(Stream::new(
            STREAM_PATCHES,
            codec::CONTEXT_MIXER,
            raw.len() as u64,
            encoded,
        ))?;
    }
    if let Some((raw, encoded)) = graph_stream {
        archive.push(Stream::new(
            STREAM_GRAPH,
            codec::CONTEXT_MIXER,
            raw.len() as u64,
            encoded,
        ))?;
    }
    Ok(archive)
}

fn build_graph(input: &[u8], config: PipelineConfig) -> Option<SpoGraph> {
    if !config.use_graph || input.len() > 64 * 1024 * 1024 {
        return None;
    }
    let mut graph = extract_from_mediawiki(input);
    graph.prune();
    if graph.is_empty() {
        return None;
    }
    let encoded_len = graph.encode().len();
    // Keep the graph only when it is a plausible side information win.
    if encoded_len > input.len() / 4 + 4096 {
        return None;
    }
    Some(graph)
}

fn graph_prior(graph: &SpoGraph) -> GraphPrior {
    GraphPrior::from_strings(graph.strings().iter().map(String::as_str))
}

fn compress_stream(data: &[u8], bits: u8, graph: Option<&GraphPrior>) -> Vec<u8> {
    let config = ModelConfig::with_bits(bits);
    match graph {
        Some(graph) => hp_model::compress_with_graph(data, config, graph),
        None => hp_model::compress_with_config(data, config),
    }
}

fn decompress_stream(stream: &Stream, bits: u8, graph: Option<&GraphPrior>) -> Result<Vec<u8>> {
    let raw_len = usize::try_from(stream.raw_len)
        .map_err(|_| HpError::InvalidData("stream length too large".into()))?;
    let data = match stream.codec {
        codec::CONTEXT_MIXER => {
            let config = ModelConfig::with_bits(bits);
            match graph {
                Some(graph) => {
                    hp_model::decompress_with_graph(&stream.data, raw_len, config, graph)?
                }
                None => hp_model::decompress_with_config(&stream.data, raw_len, config)?,
            }
        }
        codec::STORED => {
            if stream.data.len() != raw_len {
                return Err(HpError::InvalidData(format!(
                    "stored stream length {} != raw {raw_len}",
                    stream.data.len()
                )));
            }
            stream.data.clone()
        }
        other => {
            return Err(HpError::InvalidData(format!(
                "unsupported stream codec {other}"
            )));
        }
    };
    if data.len() != raw_len {
        return Err(HpError::InvalidData(format!(
            "decoded stream length {} != raw {raw_len}",
            data.len()
        )));
    }
    Ok(data)
}

fn require_stream(archive: &Archive, id: u8) -> Result<&Stream> {
    archive
        .stream(id)
        .ok_or_else(|| HpError::InvalidData(format!("missing stream {id}")))
}

fn model_bits(archive: &Archive) -> u8 {
    let bits = (archive.flags >> BITS_SHIFT) as u8;
    bits.clamp(10, 24)
}

/// Canonical crate identifier.
pub const CRATE_NAME: &str = "hp-pipeline";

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

    const XML: &[u8] = br#"<?xml version="1.0"?>
<mediawiki>
  <page>
    <title>Hutter Prize</title>
    <revision>
      <id>42</id>
      <text xml:space="preserve">{{Infobox prize|year=2006|amount=500000}}
== Rules ==
The [[Hutter Prize|contest]] rewards compression.
* Item 1
* Item 2
* Item 3
</text>
    </revision>
  </page>
</mediawiki>"#;

    fn fast() -> PipelineConfig {
        PipelineConfig {
            model_bits: 12,
            mode: Mode::Auto,
            use_dsl: true,
            use_graph: true,
            canonicalize: true,
            try_both: false,
            verify: true,
        }
    }

    #[test]
    fn raw_mode_roundtrips_binary() {
        let input: Vec<u8> = (0..=255_u8).cycle().take(2048).collect();
        let config = PipelineConfig {
            mode: Mode::Raw,
            ..fast()
        };
        let archive = compress(&input, config).unwrap();
        assert_eq!(decompress(&archive).unwrap(), input);
    }

    #[test]
    fn structured_mode_roundtrips_xml() {
        let config = PipelineConfig {
            mode: Mode::Structured,
            ..fast()
        };
        let archive = compress(XML, config).unwrap();
        assert_eq!(decompress(&archive).unwrap(), XML);
        let decoded = Archive::decode(&archive).unwrap();
        assert_eq!(decoded.mode, MODE_STRUCTURED);
        assert!(decoded.stream(STREAM_META).is_some());
        assert!(decoded.stream(STREAM_MARKUP).is_some());
        assert!(decoded.stream(STREAM_TEXT).is_some() || decoded.stream(STREAM_DSL).is_some());
    }

    #[test]
    fn auto_mode_uses_raw_for_non_xml() {
        let input = b"plain text without markup ".repeat(20);
        let archive = compress(&input, fast()).unwrap();
        assert_eq!(decompress(&archive).unwrap(), input);
        let decoded = Archive::decode(&archive).unwrap();
        assert_eq!(decoded.mode, MODE_RAW);
    }

    #[test]
    fn empty_input_roundtrips() {
        for mode in [Mode::Raw, Mode::Structured, Mode::Auto] {
            let config = PipelineConfig { mode, ..fast() };
            let archive = compress(b"", config).unwrap();
            assert!(decompress(&archive).unwrap().is_empty());
        }
    }

    #[test]
    fn graph_and_patches_are_used_when_helpful() {
        let config = PipelineConfig {
            mode: Mode::Structured,
            use_graph: true,
            canonicalize: true,
            ..fast()
        };
        let input = [XML, b"\r\ntrailing  \r\n"].concat();
        let archive = compress(&input, config).unwrap();
        assert_eq!(decompress(&archive).unwrap(), input);
        let decoded = Archive::decode(&archive).unwrap();
        assert!(decoded.flags & FLAG_PATCHES != 0);
    }

    #[test]
    fn corrupted_archive_is_rejected() {
        let archive = compress(XML, fast()).unwrap();
        let mut corrupted = archive.clone();
        let index = corrupted.len() / 2;
        corrupted[index] ^= 0x10;
        assert!(decompress(&corrupted).is_err());
    }
}
