//! Class names (SPEC 6.3), bit for bit the same as `hash53` and `className`
//! in packages/flair/src/core.ts.

/// cyrb53 with seed 0 over UTF-16 code units.
pub fn hash53(text: &str) -> u64 {
    let mut h1: u32 = 0xdeadbeef;
    let mut h2: u32 = 0x41c6ce57;
    for unit in text.encode_utf16() {
        h1 = (h1 ^ u32::from(unit)).wrapping_mul(2654435761);
        h2 = (h2 ^ u32::from(unit)).wrapping_mul(1597334677);
    }
    h1 = (h1 ^ (h1 >> 16)).wrapping_mul(2246822507);
    h1 ^= (h2 ^ (h2 >> 13)).wrapping_mul(3266489909);
    h2 = (h2 ^ (h2 >> 16)).wrapping_mul(2246822507);
    h2 ^= (h1 ^ (h1 >> 13)).wrapping_mul(3266489909);
    (u64::from(h2 & 0x1fffff) << 32) + u64::from(h1)
}

/// `f` plus eight base-36 digits of the hash of `path`, `k` and `text`.
pub fn class_name(path: &str, k: usize, text: &str) -> String {
    class_of(&format!("{path}\0{k}\0{text}"))
}

fn class_of(key: &str) -> String {
    const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    let mut rest = hash53(key) % 36u64.pow(8);
    let mut name = [b'0'; 9];
    name[0] = b'f';
    for slot in name[1..].iter_mut().rev() {
        *slot = DIGITS[(rest % 36) as usize];
        rest /= 36;
    }
    String::from_utf8_lossy(&name).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(serde::Deserialize)]
    struct Vector {
        input: String,
        hash: u64,
        class: String,
    }

    /// SPEC 6.3: the vectors come from the TypeScript reference (spec/vectors/hash53.ts).
    #[test]
    fn matches_the_reference_runtime() {
        let vectors: Vec<Vector> =
            serde_json::from_str(include_str!("../../../spec/vectors/hash53.json")).unwrap();
        assert!(vectors.len() > 10);
        for vector in vectors {
            assert_eq!(
                hash53(&vector.input),
                vector.hash,
                "hash53({:?})",
                vector.input
            );
            assert_eq!(
                class_of(&vector.input),
                vector.class,
                "className({:?})",
                vector.input
            );
        }
    }
}
