//! Minimal failing-block isolation (task 05-01).

use hp_core::Result;
use hp_pipeline::{PipelineConfig, compress, decompress};

/// Finds a smaller failing block using binary splitting.
///
/// The predicate must return `true` when the slice fails. Returns `None` when
/// the full input already passes.
pub fn bisect<F>(input: &[u8], fails: F) -> Option<(usize, usize)>
where
    F: Fn(&[u8]) -> bool,
{
    if input.is_empty() || !fails(input) {
        return None;
    }
    let mut start = 0;
    let mut end = input.len();
    while end - start > 1 {
        let mid = start + (end - start) / 2;
        let left_fails = fails(&input[start..mid]);
        let right_fails = fails(&input[mid..end]);
        if left_fails {
            end = mid;
        } else if right_fails {
            start = mid;
        } else {
            break;
        }
    }
    Some((start, end))
}

/// Bisects a pipeline round-trip failure.
///
/// # Errors
///
/// Returns an error only when the full slice cannot be compressed at all.
pub fn bisect_roundtrip(input: &[u8], config: PipelineConfig) -> Result<Option<(usize, usize)>> {
    if input.is_empty() {
        return Ok(None);
    }
    let full = compress(input, config)?;
    if decompress(&full)
        .map(|decoded| decoded == input)
        .unwrap_or(false)
    {
        return Ok(None);
    }
    Ok(bisect(input, |slice| {
        compress(slice, config)
            .map(|archive| {
                decompress(&archive)
                    .map(|decoded| decoded != slice)
                    .unwrap_or(true)
            })
            .unwrap_or(true)
    }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bisects_a_failing_predicate() {
        let input = b"0123456789";
        let block = bisect(input, |slice| slice.contains(&b'7')).unwrap();
        assert_eq!(&input[block.0..block.1], b"7");
        assert!(bisect(input, |_| false).is_none());
    }
}
