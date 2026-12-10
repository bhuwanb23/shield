//! SHIELD edge layer — Phase 0 placeholder.
//!
//! Phase 3 (docs/03) adds the `workers-rs` `#[event(fetch)]` entry point,
//! rate limiting, and Fly.io proxying. This dependency-free stub keeps
//! `cargo check --workspace` green on the host toolchain in Phase 0.

/// Worker entry-point name (real `#[event(fetch)]` handler lands in Phase 3).
pub const WORKER_NAME: &str = "shield-edge";

#[cfg(test)]
mod tests {
    use super::WORKER_NAME;

    #[test]
    fn worker_name_is_stable() {
        assert_eq!(WORKER_NAME, "shield-edge");
    }
}
