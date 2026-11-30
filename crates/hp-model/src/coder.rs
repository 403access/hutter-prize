//! Deterministic byte coder used by the archive container (task 04-02).
//!
//! Encoder and decoder replay the same context-mixing predictor and binary
//! rANS coder. No model state is stored; only the compressed bytes are.

use hp_core::{HpError, Result, decode_varint, encode_varint};

use crate::graph::GraphPrior;
use crate::model::{ModelConfig, Predictor};
use crate::range::{RangeDecoder, RangeEncoder};

/// Compresses `input` with the default model configuration.
#[must_use]
pub fn compress(input: &[u8]) -> Vec<u8> {
    compress_with_config(input, ModelConfig::default())
}

/// Decompresses `payload` into exactly `raw_len` bytes.
///
/// # Errors
///
/// Returns [`HpError::Truncated`] or [`HpError::InvalidData`] for a corrupt
/// payload.
pub fn decompress(payload: &[u8], raw_len: usize) -> Result<Vec<u8>> {
    decompress_with_config(payload, raw_len, ModelConfig::default())
}

/// Compresses with an explicit model configuration.
#[must_use]
pub fn compress_with_config(input: &[u8], config: ModelConfig) -> Vec<u8> {
    encode_payload(input, Predictor::new(config))
}

/// Decompresses with an explicit model configuration.
///
/// # Errors
///
/// Returns an error for a truncated payload.
pub fn decompress_with_config(
    payload: &[u8],
    raw_len: usize,
    config: ModelConfig,
) -> Result<Vec<u8>> {
    decode_payload(payload, raw_len, Predictor::new(config))
}

/// Compresses with a graph prior.
#[must_use]
pub fn compress_with_graph(input: &[u8], config: ModelConfig, graph: &GraphPrior) -> Vec<u8> {
    encode_payload(input, Predictor::with_graph(config, Some(graph.clone())))
}

/// Decompresses with a graph prior.
///
/// # Errors
///
/// Returns an error for a truncated payload.
pub fn decompress_with_graph(
    payload: &[u8],
    raw_len: usize,
    config: ModelConfig,
    graph: &GraphPrior,
) -> Result<Vec<u8>> {
    decode_payload(
        payload,
        raw_len,
        Predictor::with_graph(config, Some(graph.clone())),
    )
}

/// Compresses and prefixes the uncompressed length (standalone `.hpc` payload).
#[must_use]
pub fn compress_with_len(input: &[u8]) -> Vec<u8> {
    let mut out = Vec::new();
    encode_varint(input.len() as u64, &mut out);
    out.extend_from_slice(&compress(input));
    out
}

/// Decompresses a length-prefixed payload.
///
/// # Errors
///
/// Returns an error for a malformed length or payload.
pub fn decompress_with_len(data: &[u8]) -> Result<Vec<u8>> {
    let (len, consumed) = decode_varint(data)?;
    let len =
        usize::try_from(len).map_err(|_| HpError::InvalidData("raw length too large".into()))?;
    decompress(&data[consumed..], len)
}

fn encode_payload(input: &[u8], mut predictor: Predictor) -> Vec<u8> {
    let mut encoder = RangeEncoder::new();
    for &byte in input {
        let mut c0 = 1_u16;
        for shift in (0..8).rev() {
            let bit = (byte >> shift) & 1;
            let p1 = predictor.predict(c0);
            encoder.encode_bit(bit, p1);
            predictor.update(c0, bit);
            c0 = (c0 << 1) | u16::from(bit);
        }
        predictor.observe_byte(byte);
    }
    encoder.finish()
}

fn decode_payload(payload: &[u8], raw_len: usize, mut predictor: Predictor) -> Result<Vec<u8>> {
    if raw_len == 0 {
        return Ok(Vec::new());
    }
    let mut decoder = RangeDecoder::new(payload)?;
    let mut out = Vec::with_capacity(raw_len.min(16 * 1024 * 1024));
    for _ in 0..raw_len {
        let mut c0 = 1_u16;
        let mut byte = 0_u8;
        for _ in 0..8 {
            let p1 = predictor.predict(c0);
            let bit = decoder.decode_bit(p1)?;
            predictor.update(c0, bit);
            c0 = (c0 << 1) | u16::from(bit);
            byte = (byte << 1) | bit;
        }
        out.push(byte);
        predictor.observe_byte(byte);
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    const FAST: ModelConfig = ModelConfig::with_bits(12);

    #[test]
    fn roundtrips_small_inputs() {
        for input in [
            b"".as_slice(),
            b"a",
            b"hello, hutter prize",
            b"the quick brown fox jumps over the lazy dog\n",
        ] {
            let payload = compress_with_config(input, FAST);
            let decoded = decompress_with_config(&payload, input.len(), FAST).unwrap();
            assert_eq!(decoded, input);
        }
    }

    #[test]
    fn roundtrips_binary() {
        let input: Vec<u8> = (0..=255_u8).cycle().take(4096).collect();
        let payload = compress_with_config(&input, FAST);
        assert_eq!(
            decompress_with_config(&payload, input.len(), FAST).unwrap(),
            input
        );
    }

    #[test]
    fn is_deterministic() {
        let input = b"deterministic coder ".repeat(20);
        let a = compress_with_config(&input, FAST);
        let b = compress_with_config(&input, FAST);
        assert_eq!(a, b);
    }

    #[test]
    fn compresses_repetitive_text() {
        let input = b"the quick brown fox jumps over the lazy dog\n".repeat(200);
        let payload = compress_with_config(&input, FAST);
        assert!(
            payload.len() < input.len() / 2,
            "payload {} vs input {}",
            payload.len(),
            input.len()
        );
    }

    #[test]
    fn graph_prior_roundtrips() {
        let input = b"hello hello hello world\n".repeat(50);
        let graph = GraphPrior::from_strings(["hello", "world"]);
        let payload = compress_with_graph(&input, FAST, &graph);
        let decoded = decompress_with_graph(&payload, input.len(), FAST, &graph).unwrap();
        assert_eq!(decoded, input);
    }

    #[test]
    fn length_prefixed_roundtrip() {
        let input = b"length prefix".repeat(10);
        let payload = compress_with_len(&input);
        assert_eq!(decompress_with_len(&payload).unwrap(), input);
    }

    #[test]
    fn rejects_truncated_payload() {
        let input = b"this will be truncated".repeat(10);
        let payload = compress_with_config(&input, FAST);
        assert!(decompress_with_config(&payload[..payload.len() / 2], input.len(), FAST).is_err());
    }
}
