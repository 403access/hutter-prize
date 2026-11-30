//! Symbolic graph-prior predictor (task 03-01).
//!
//! Facts from the SPO graph are indexed by their 4-byte context. The predictor
//! returns a probability for the next bit from the observed continuation counts.
//! The decoder rebuilds the same prior from the transmitted graph strings, so
//! encoder and decoder stay in lock-step.

use std::collections::HashMap;

/// A fact-conditioned byte prior.
#[derive(Debug, Clone, Default)]
pub struct GraphPrior {
    contexts: HashMap<u32, Box<[u16; 256]>>,
}

impl GraphPrior {
    /// Creates an empty prior.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Builds a prior from graph strings.
    #[must_use]
    pub fn from_strings<'a, I>(strings: I) -> Self
    where
        I: IntoIterator<Item = &'a str>,
    {
        let mut prior = Self::new();
        for value in strings {
            prior.add_string(value);
        }
        prior
    }

    /// Adds one fact string.
    pub fn add_string(&mut self, value: &str) {
        let bytes = value.as_bytes();
        if bytes.len() < 5 {
            return;
        }
        for index in 4..bytes.len() {
            let context = u32::from_le_bytes([
                bytes[index - 4],
                bytes[index - 3],
                bytes[index - 2],
                bytes[index - 1],
            ]);
            let counts = self
                .contexts
                .entry(context)
                .or_insert_with(|| Box::new([0_u16; 256]));
            let slot = &mut counts[usize::from(bytes[index])];
            *slot = slot.saturating_add(1);
        }
    }

    /// Number of indexed contexts.
    #[must_use]
    pub fn len(&self) -> usize {
        self.contexts.len()
    }

    /// Whether no context is indexed.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.contexts.is_empty()
    }

    /// Returns the probability of a 1 bit for the current prefix, if the
    /// context is known.
    #[must_use]
    pub fn predict(&self, context: u32, c0: u16) -> Option<u32> {
        let counts = self.contexts.get(&context)?;
        let k = 15_u32.saturating_sub(c0.leading_zeros());
        let k = k as usize;
        if k >= 8 {
            return None;
        }
        let prefix = c0.wrapping_sub(1 << k);
        let mut total = 0_u32;
        let mut ones = 0_u32;
        for (byte, &count) in counts.iter().enumerate() {
            if count == 0 {
                continue;
            }
            let byte = byte as u16;
            if k != 0 && (byte >> (8 - k)) != prefix {
                continue;
            }
            total += u32::from(count);
            if (byte >> (7 - k)) & 1 == 1 {
                ones += u32::from(count);
            }
        }
        if total == 0 {
            None
        } else {
            let p1 = ((ones + 1) * 4096) / (total + 2);
            Some(p1.clamp(1, 4095))
        }
    }

    /// Returns the 4-byte context for the tail of `bytes`.
    #[must_use]
    pub fn context_from_bytes(bytes: &[u8]) -> Option<u32> {
        if bytes.len() < 4 {
            return None;
        }
        let tail = &bytes[bytes.len() - 4..];
        Some(u32::from_le_bytes([tail[0], tail[1], tail[2], tail[3]]))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn predicts_known_continuations() {
        let prior = GraphPrior::from_strings(["hello world", "help me"]);
        assert!(!prior.is_empty());
        let context = u32::from_le_bytes(*b"hell");
        let p = prior.predict(context, 1).unwrap();
        assert!(p < 2048, "expected a biased prior, got {p}");
    }

    #[test]
    fn unknown_context_returns_none() {
        let prior = GraphPrior::from_strings(["hello"]);
        let context = u32::from_le_bytes(*b"zzzz");
        assert_eq!(prior.predict(context, 1), None);
    }

    #[test]
    fn context_extraction() {
        assert_eq!(
            GraphPrior::context_from_bytes(b"xxhell"),
            Some(u32::from_le_bytes(*b"hell"))
        );
        assert_eq!(GraphPrior::context_from_bytes(b"abc"), None);
    }

    #[test]
    fn counts_multiple_continuations() {
        let prior = GraphPrior::from_strings(["helloa", "hellob", "helloc"]);
        let context = u32::from_le_bytes(*b"hell");
        let p = prior.predict(context, 1).unwrap();
        assert!((1..4095).contains(&p));
    }
}
