//! Homogeneous channel decomposition used by the structured container.
//!
//! XML/MediaWiki input is split into a markup channel, a text channel and a
//! compact token plan. Non-XML input uses a single raw channel. Both modes are
//! lossless.

use hp_core::{BitReader, BitWriter, HpError, Result};

use crate::xml::{TokenKind, is_mediawiki_xml, tokenize};

/// Input decomposition mode.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// Single raw channel.
    Raw = 0,
    /// XML markup + text channels with a token plan.
    Xml = 1,
}

impl Mode {
    /// Stable archive code.
    #[must_use]
    pub const fn code(self) -> u8 {
        match self {
            Self::Raw => 0,
            Self::Xml => 1,
        }
    }

    /// Decodes an archive code.
    #[must_use]
    pub const fn from_code(code: u8) -> Option<Self> {
        match code {
            0 => Some(Self::Raw),
            1 => Some(Self::Xml),
            _ => None,
        }
    }
}

/// Decomposed channels.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ChannelSet {
    /// Decomposition mode.
    pub mode: Mode,
    /// Original byte length.
    pub original_len: usize,
    /// Token plan (XML mode only).
    pub meta: Vec<u8>,
    /// Markup channel.
    pub markup: Vec<u8>,
    /// Text / prose channel.
    pub text: Vec<u8>,
}

impl ChannelSet {
    /// Decomposes arbitrary input, choosing XML mode when the head looks like a
    /// MediaWiki dump.
    #[must_use]
    pub fn decompose(input: &[u8]) -> Self {
        if is_mediawiki_xml(input) {
            Self::decompose_xml(input)
        } else {
            Self {
                mode: Mode::Raw,
                original_len: input.len(),
                meta: Vec::new(),
                markup: input.to_vec(),
                text: Vec::new(),
            }
        }
    }

    /// Forces XML decomposition. Useful for tests and explicit modes.
    #[must_use]
    pub fn decompose_xml(input: &[u8]) -> Self {
        let tokens = tokenize(input);
        let mut meta = BitWriter::new();
        meta.put_varint(tokens.len() as u64);
        let mut markup = Vec::new();
        let mut text = Vec::new();
        for token in &tokens {
            meta.put_u8(token.kind.code());
            meta.put_varint(token.len() as u64);
            let raw = token.raw(input);
            if token.kind == TokenKind::Text {
                text.extend_from_slice(raw);
            } else {
                markup.extend_from_slice(raw);
            }
        }
        Self {
            mode: Mode::Xml,
            original_len: input.len(),
            meta: meta.finish(),
            markup,
            text,
        }
    }

    /// Rebuilds the original bytes.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::InvalidData`] for an unknown mode, corrupted plan or
    /// channel length mismatch.
    pub fn recompose(&self) -> Result<Vec<u8>> {
        match self.mode {
            Mode::Raw => {
                if self.markup.len() != self.original_len {
                    return Err(HpError::InvalidData(format!(
                        "raw channel length {} != original {}",
                        self.markup.len(),
                        self.original_len
                    )));
                }
                Ok(self.markup.clone())
            }
            Mode::Xml => self.recompose_xml(),
        }
    }

    fn recompose_xml(&self) -> Result<Vec<u8>> {
        let mut reader = BitReader::new(&self.meta);
        let count = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("token count too large".into()))?;
        let mut out = Vec::with_capacity(self.original_len);
        let mut markup_pos: usize = 0;
        let mut text_pos: usize = 0;

        for _ in 0..count {
            let code = reader.get_u8()?;
            let kind = TokenKind::from_code(code)
                .ok_or_else(|| HpError::InvalidData(format!("unknown token kind {code}")))?;
            let len = usize::try_from(reader.get_varint()?)
                .map_err(|_| HpError::InvalidData("token length too large".into()))?;
            let source = if kind == TokenKind::Text {
                &self.text
            } else {
                &self.markup
            };
            let pos = if kind == TokenKind::Text {
                &mut text_pos
            } else {
                &mut markup_pos
            };
            let end = (*pos)
                .checked_add(len)
                .ok_or_else(|| HpError::InvalidData("token offset overflow".into()))?;
            if end > source.len() {
                return Err(HpError::Truncated {
                    needed: len,
                    available: source.len().saturating_sub(*pos),
                });
            }
            out.extend_from_slice(&source[*pos..end]);
            *pos = end;
        }

        if markup_pos != self.markup.len() || text_pos != self.text.len() {
            return Err(HpError::InvalidData(format!(
                "unconsumed channel bytes: markup {}/{}, text {}/{}",
                markup_pos,
                self.markup.len(),
                text_pos,
                self.text.len()
            )));
        }
        if out.len() != self.original_len {
            return Err(HpError::InvalidData(format!(
                "recomposed length {} != original {}",
                out.len(),
                self.original_len
            )));
        }
        Ok(out)
    }

    /// Total channel payload bytes (excluding the plan).
    #[must_use]
    pub fn payload_len(&self) -> usize {
        self.markup.len() + self.text.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const XML: &[u8] =
        br#"<?xml version="1.0"?><mediawiki><page><title>A</title><revision><text>Hello [[world]]!
</text></revision></page></mediawiki>"#;

    #[test]
    fn xml_roundtrips_through_channels() {
        let channels = ChannelSet::decompose(XML);
        assert_eq!(channels.mode, Mode::Xml);
        assert!(!channels.meta.is_empty());
        assert!(channels.markup.windows(5).any(|window| window == b"<page"));
        assert!(channels.text.windows(5).any(|window| window == b"world"));
        assert_eq!(channels.recompose().unwrap(), XML);
    }

    #[test]
    fn raw_roundtrips_binary() {
        let input: Vec<u8> = (0..=255).cycle().take(1024).collect();
        let channels = ChannelSet::decompose(&input);
        assert_eq!(channels.mode, Mode::Raw);
        assert_eq!(channels.recompose().unwrap(), input);
    }

    #[test]
    fn corrupted_plan_is_rejected() {
        let mut channels = ChannelSet::decompose(XML);
        let index = channels.meta.len() - 1;
        channels.meta[index] ^= 0x7f;
        assert!(channels.recompose().is_err());
    }

    #[test]
    fn forced_xml_mode_covers_arbitrary_bytes() {
        let input = b"not xml <tag> but < still bytes >";
        let channels = ChannelSet::decompose_xml(input);
        assert_eq!(channels.recompose().unwrap(), input);
    }
}
