//! LEB128 unsigned varints.

use crate::error::{HpError, Result};

/// Maximum encoded length of a `u64` varint.
pub const MAX_VARINT_BYTES: usize = 10;

/// Appends the LEB128 encoding of `value` to `out`.
pub fn encode_varint(mut value: u64, out: &mut Vec<u8>) {
    while value >= 0x80 {
        out.push((value as u8) | 0x80);
        value >>= 7;
    }
    out.push(value as u8);
}

/// Decodes one LEB128 varint, returning the value and bytes consumed.
///
/// # Errors
///
/// Returns [`HpError::VarIntOverflow`] for malformed overflow and
/// [`HpError::Truncated`] when the input ends mid-varint.
pub fn decode_varint(input: &[u8]) -> Result<(u64, usize)> {
    let mut result = 0_u64;
    let mut shift = 0_u32;

    for (index, &byte) in input.iter().enumerate() {
        if index >= MAX_VARINT_BYTES {
            return Err(HpError::VarIntOverflow);
        }
        let low = u64::from(byte & 0x7f);
        if shift >= 64 || low > (u64::MAX >> shift) {
            return Err(HpError::VarIntOverflow);
        }
        result |= low << shift;
        if byte & 0x80 == 0 {
            return Ok((result, index + 1));
        }
        shift += 7;
    }

    Err(HpError::Truncated {
        needed: 1,
        available: 0,
    })
}

/// Returns the number of bytes a value needs when LEB128-encoded.
#[must_use]
pub const fn varint_len(value: u64) -> usize {
    if value < 0x80 {
        1
    } else if value < 0x4000 {
        2
    } else if value < 0x20_0000 {
        3
    } else if value < 0x1000_0000 {
        4
    } else if value < 0x8_0000_0000 {
        5
    } else if value < 0x400_0000_0000 {
        6
    } else if value < 0x2_0000_0000_0000 {
        7
    } else if value < 0x100_0000_0000_0000 {
        8
    } else if value < 0x8000_0000_0000_0000 {
        9
    } else {
        10
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrips_boundaries() {
        let values = [
            0,
            1,
            127,
            128,
            255,
            300,
            16_383,
            16_384,
            u32::MAX as u64,
            u64::MAX,
        ];
        for value in values {
            let mut buf = Vec::new();
            encode_varint(value, &mut buf);
            assert_eq!(buf.len(), varint_len(value));
            let (decoded, consumed) = decode_varint(&buf).unwrap();
            assert_eq!(decoded, value);
            assert_eq!(consumed, buf.len());
        }
    }

    #[test]
    fn rejects_overflow() {
        // Eleven continuation bytes.
        let input = [0x80_u8; 11];
        assert_eq!(decode_varint(&input), Err(HpError::VarIntOverflow));

        // The 10th byte may only carry one bit for u64.
        let mut input = vec![0x80_u8; 9];
        input.push(0x02);
        assert_eq!(decode_varint(&input), Err(HpError::VarIntOverflow));
    }

    #[test]
    fn reports_truncation() {
        let input = [0x80_u8, 0x80];
        assert!(matches!(
            decode_varint(&input),
            Err(HpError::Truncated { .. })
        ));
    }
}
