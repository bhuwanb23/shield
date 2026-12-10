//! SHIELD ML engine — Phase 1.1–1.5 (Rust → WASM, runs entirely on-device).
//!
//! Modules: `feature_extractor` (1.2), `pii_stripper` (1.3),
//! `classifier` (1.4 Random Forest Layer 1), `rag_matcher` (1.5 Layer 3).
//! JS exports: `extract_features`, `strip_pii` (String), `classify_text`,
//! `match_patterns` (serde_json::Value). Phase 1.6/1.7 (wasm-pack build,
//! browser test) pending. See docs/plans/phase_1.md.

pub mod classifier;
pub mod feature_extractor;
pub mod pii_stripper;
pub mod rag_matcher;

use wasm_bindgen::prelude::*;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(js_name = consoleLog)]
    fn console_log(s: &str);
}

fn init_hook() {
    #[cfg(target_arch = "wasm32")]
    console_error_panic_hook::set_once();
}

/// Phase 1.2 export: raw text → 9-float feature vector (each 0.0–1.0).
#[wasm_bindgen]
pub fn extract_features(text: &str) -> Vec<f32> {
    init_hook();
    feature_extractor::extract_features(text)
}

/// Phase 1.3 export: strip PII before any text leaves the device.
#[wasm_bindgen]
pub fn strip_pii(text: &str) -> String {
    init_hook();
    pii_stripper::strip_pii(text)
}

/// Phase 1.4 export: Layer 1 RF risk score (JSON: score/contributing_flags/layer/processing_ms).
#[wasm_bindgen]
pub fn classify_text(text: &str) -> JsValue {
    init_hook();
    serde_wasm_bindgen::to_value(&classifier::classify_text(text))
        .unwrap_or_else(|_| JsValue::from_str(r#"{"score":0,"contributing_flags":[],"layer":"on_device_rf","error":"serialize failed"}"#))
}

/// Phase 1.5 export: Layer 3 RAG matches (JSON: score/matched_patterns/layer/match_count).
#[wasm_bindgen]
pub fn match_patterns(text: &str) -> JsValue {
    init_hook();
    serde_wasm_bindgen::to_value(&rag_matcher::match_patterns(text))
        .unwrap_or_else(|_| JsValue::from_str(r#"{"score":0,"matched_patterns":[],"layer":"rag_pattern_match","error":"serialize failed"}"#))
}

pub fn log(message: &str) {
    console_log(message);
}
