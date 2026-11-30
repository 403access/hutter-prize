//! Bounded bump arena used to keep peak RSS predictable.

use crate::error::{HpError, Result};

/// A recorded position in an [`Arena`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ArenaMark(usize);

/// A byte span inside an [`Arena`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ArenaSpan {
    start: usize,
    len: usize,
}

impl ArenaSpan {
    /// Start offset inside the arena.
    #[must_use]
    pub const fn start(self) -> usize {
        self.start
    }

    /// Length in bytes.
    #[must_use]
    pub const fn len(self) -> usize {
        self.len
    }

    /// Whether the span is empty.
    #[must_use]
    pub const fn is_empty(self) -> bool {
        self.len == 0
    }
}

/// A bounded bump allocator with reset-per-chunk semantics.
#[derive(Debug)]
pub struct Arena {
    bytes: Vec<u8>,
    capacity: usize,
}

impl Arena {
    /// Creates an arena with a hard byte capacity.
    #[must_use]
    pub fn new(capacity: usize) -> Self {
        Self {
            bytes: Vec::new(),
            capacity,
        }
    }

    /// Hard capacity in bytes.
    #[must_use]
    pub const fn capacity(&self) -> usize {
        self.capacity
    }

    /// Bytes currently allocated.
    #[must_use]
    pub fn used(&self) -> usize {
        self.bytes.len()
    }

    /// Bytes still available.
    #[must_use]
    pub fn remaining(&self) -> usize {
        self.capacity.saturating_sub(self.bytes.len())
    }

    /// Records the current position.
    #[must_use]
    pub fn mark(&self) -> ArenaMark {
        ArenaMark(self.bytes.len())
    }

    /// Allocates `len` zeroed bytes.
    ///
    /// # Errors
    ///
    /// Returns [`HpError::ArenaFull`] when the request would exceed the hard cap.
    pub fn alloc(&mut self, len: usize) -> Result<ArenaSpan> {
        let remaining = self.remaining();
        if len > remaining {
            return Err(HpError::ArenaFull {
                requested: len,
                remaining,
            });
        }
        let start = self.bytes.len();
        self.bytes.resize(start + len, 0);
        Ok(ArenaSpan { start, len })
    }

    /// Resets the arena back to a previously recorded mark.
    ///
    /// # Panics
    ///
    /// Panics if the mark came from a different arena or is ahead of `used`.
    pub fn reset_to(&mut self, mark: ArenaMark) {
        assert!(mark.0 <= self.bytes.len(), "mark is ahead of arena usage");
        self.bytes.truncate(mark.0);
    }

    /// Resets the arena to empty while keeping its capacity ceiling.
    pub fn clear(&mut self) {
        self.bytes.clear();
    }

    /// Returns the immutable bytes for a span.
    ///
    /// # Panics
    ///
    /// Panics if the span does not belong to this arena.
    #[must_use]
    pub fn get(&self, span: ArenaSpan) -> &[u8] {
        &self.bytes[span.start..span.start + span.len]
    }

    /// Returns the mutable bytes for a span.
    ///
    /// # Panics
    ///
    /// Panics if the span does not belong to this arena.
    #[must_use]
    pub fn get_mut(&mut self, span: ArenaSpan) -> &mut [u8] {
        &mut self.bytes[span.start..span.start + span.len]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allocation_is_bounded_and_resettable() {
        let mut arena = Arena::new(8);
        let a = arena.alloc(4).unwrap();
        arena.get_mut(a)[0] = 0xaa;
        assert_eq!(arena.get(a), &[0xaa, 0, 0, 0]);
        assert_eq!(arena.used(), 4);
        assert_eq!(arena.remaining(), 4);

        let mark = arena.mark();
        let b = arena.alloc(4).unwrap();
        assert_eq!(b.start(), 4);
        assert_eq!(arena.remaining(), 0);
        assert_eq!(
            arena.alloc(1),
            Err(HpError::ArenaFull {
                requested: 1,
                remaining: 0
            })
        );

        arena.reset_to(mark);
        assert_eq!(arena.used(), 4);
        assert_eq!(arena.get(a), &[0xaa, 0, 0, 0]);
        assert!(arena.alloc(4).is_ok());
    }

    #[test]
    fn zero_length_allocation_is_valid() {
        let mut arena = Arena::new(0);
        let span = arena.alloc(0).unwrap();
        assert!(span.is_empty());
        assert_eq!(arena.used(), 0);
    }
}
