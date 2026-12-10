//! SHIELD ML engine — Phase 0 placeholder.
//!
//! Phase 1 (docs/03) adds the wasm-bindgen exports (`extract_features`,
//! `strip_pii`, `classify_text`, `match_patterns`) plus the classifier,
//! PII stripper, feature extractor, and RAG matcher modules. This stub
//! keeps `cargo check --workspace` green on the host toolchain.

/// ML engine crate name (wasm-bindgen exports land in Phase 1).
pub const ENGINE_NAME: &str = "shield-ml-engine";

#[cfg(test)]
mod tests {
    use super::ENGINE_NAME;

    #[test]
    fn engine_name_is_stable() {
        assert_eq!(ENGINE_NAME, "shield-ml-engine");
    }
}
