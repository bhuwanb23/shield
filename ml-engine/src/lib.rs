//! SHIELD ML engine — Phase 1.1–1.7 (Rust → WASM, runs entirely on-device).
//!
//! Modules: `feature_extractor` (1.2), `pii_stripper` (1.3),
//! `classifier` (1.4 Random Forest Layer 1), `rag_matcher` (1.5 Layer 3).
//! JS exports: `extract_features`, `strip_pii` (String), `classify_text`,
//! `match_patterns` (plain JS objects built manually — 1.6 size pass
//! dropped serde-wasm-bindgen/js-sys/futures from the WASM budget).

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

/// Build a plain JS object from key/value pairs without serde-wasm-bindgen
/// (1.6 size pass). Values are JsValues (strings/numbers/arrays/objects).
fn js_object(pairs: &[(&str, JsValue)]) -> JsValue {
    let obj = js_sys::Object::new();
    let obj_val: JsValue = obj.into();
    for (k, v) in pairs {
        let _ = js_sys::Reflect::set(&obj_val, &JsValue::from_str(k), v);
    }
    obj_val
}

fn js_str_array(items: &[String]) -> JsValue {
    js_sys::Array::from_iter(items.iter().map(|s| JsValue::from_str(s))).into()
}

/// Phase 1.4 export: Layer 1 RF risk score
/// (JS object: score/contributing_flags/layer/processing_ms).
#[wasm_bindgen]
pub fn classify_text(text: &str) -> JsValue {
    init_hook();
    let r = classifier::classify_text(text);
    js_object(&[
        ("score", JsValue::from(r.score as u32)),
        ("contributing_flags", js_str_array(&r.contributing_flags)),
        ("layer", JsValue::from_str(&r.layer)),
        ("processing_ms", JsValue::from(r.processing_ms as f64)),
    ])
}

/// Phase 1.5 export: Layer 3 RAG matches
/// (JS object: score/matched_patterns/layer/match_count; each match:
///  name/category/severity/explanation/weight).
#[wasm_bindgen]
pub fn match_patterns(text: &str) -> JsValue {
    init_hook();
    let r = rag_matcher::match_patterns(text);
    let matches: Vec<JsValue> = r
        .matched_patterns
        .iter()
        .map(|p| {
            js_object(&[
                ("name", JsValue::from_str(&p.name)),
                ("category", JsValue::from_str(&p.category)),
                ("severity", JsValue::from_str(&p.severity)),
                ("explanation", JsValue::from_str(&p.explanation)),
                ("weight", JsValue::from(p.weight as f64)),
            ])
        })
        .collect();
    js_object(&[
        ("score", JsValue::from(r.score as u32)),
        (
            "matched_patterns",
            js_sys::Array::from_iter(matches.iter()).into(),
        ),
        ("layer", JsValue::from_str(&r.layer)),
        ("match_count", JsValue::from(r.match_count as u32)),
    ])
}

pub fn log(message: &str) {
    console_log(message);
}
