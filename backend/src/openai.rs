//! Phase 2.4 — OpenAI client for SHIELD backend.
//!
//! Stateless `reqwest::Client` pool (reqwest clients are cheap to clone and
//! share a connection pool internally). Pinned model `gpt-4o-2024-11-20`,
//! JSON-mode responses, 10s per-request timeout, retry on transient statuses
//! (429/500/502/503) with doubling backoff + jitter, and a 5-failure circuit
//! breaker with a 60s half-open window (single probe).
//!
//! Spec: docs/plans/phase_2.md §2.4.

use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use reqwest::StatusCode;
use serde::{Deserialize, Serialize};
use tracing::{error, warn};

use crate::models::iso8601_now;

/// Pinned model per §2.4.
pub const MODEL: &str = "gpt-4o-2024-11-20";

/// Per-request timeout (§2.4).
pub const REQUEST_TIMEOUT_SECS: u64 = 10;

/// Total attempts per call including the first (1 initial + 2 retries).
pub const MAX_ATTEMPTS: u32 = 3;

/// Hard ceiling on `max_tokens` (§2.4 effective-cost guard).
pub const MAX_TOKENS_CEILING: u32 = 2000;

/// Consecutive failures required to open the circuit (§2.4).
pub const CIRCUIT_FAILURE_THRESHOLD: u8 = 5;

/// How long the circuit stays open before a probe is allowed through (§2.4).
pub const CIRCUIT_OPEN_DURATION: Duration = Duration::from_secs(60);

/// Endpoint path appended to the configured base URL.
const CHAT_PATH: &str = "/chat/completions";

/// Endpoint path used for `/ready` probing (§2.9 reuses the same pool).
const MODELS_PATH: &str = "/models";

/// One chat message in the OpenAI request shape (§2.4 `ChatCompletionsRequest`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

impl ChatMessage {
    pub fn new(role: &str, content: impl Into<String>) -> Self {
        Self {
            role: role.to_string(),
            content: content.into(),
        }
    }
}

/// Inner reasoning/temperature config (`json_object` response format).
#[derive(Debug, Clone, Serialize, Deserialize)]
struct ResponseFormat {
    #[serde(rename = "type")]
    kind: String,
}

/// Request body for `POST /chat/completions` (§2.4).
#[derive(Debug, Clone, Serialize, Deserialize)]
struct ChatCompletionsRequest {
    model: String,
    messages: Vec<ChatMessage>,
    temperature: f32,
    max_tokens: u32,
    response_format: ResponseFormat,
}

/// Minimal response shape we parse (§2.4: `choices[0].message.content`).
#[derive(Debug, Deserialize)]
struct ChatCompletionsResponse {
    choices: Vec<Choice>,
}

#[derive(Debug, Deserialize)]
struct Choice {
    message: ChoiceMessage,
}

#[derive(Debug, Deserialize)]
struct ChoiceMessage {
    content: String,
}

/// Typed client errors. Handlers map these per the §2.6/§2.7/§2.8 error matrix.
#[derive(Debug, thiserror::Error)]
pub enum OpenAiError {
    /// Circuit breaker is open; no request was sent.
    #[error("circuit breaker open")]
    CircuitOpen,

    /// HTTP 429.
    #[error("rate limited")]
    RateLimited,

    /// HTTP 401 (bad/expired key). Never retried.
    #[error("unauthorized")]
    Unauthorized,

    /// HTTP 400. Never retried.
    #[error("bad request")]
    BadRequest,

    /// HTTP 5xx after retries (or non-retryable 5xx).
    #[error("server error: {0}")]
    ServerError(u16),

    /// Transport-level failure (DNS, connect, TLS, timeout) after retries.
    #[error("network error: {0}")]
    Network(String),

    /// Response body did not match the expected OpenAI shape.
    #[error("malformed response: {0}")]
    MalformedResponse(String),

    /// `max_tokens` of 0 or above the hard ceiling (unclamped path).
    #[error("invalid max_tokens: {0}")]
    InvalidTokenCap(u32),

}

/// Result of a `/models` reachability probe for `/ready` (§2.9).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProbeResult {
    Reachable,
    AuthError,
    Timeout,
    NetworkError,
}

/// Gate decision of the circuit breaker at call time.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CircuitGate {
    /// Circuit closed — proceed normally.
    Allow,
    /// Circuit open and cooldown not elapsed — fail fast.
    Open,
    /// Cooldown elapsed — this caller may send the single probe.
    Probe,
}

/// OpenAI chat-completions client with retry + circuit breaker (§2.4).
pub struct OpenAiClient {
    client: reqwest::Client,
    api_key: String,
    base_url: String,
    /// Consecutive counted failures (reset on any success).
    consecutive_failures: AtomicU8,
    /// True while the circuit is open.
    circuit_open: AtomicBool,
    /// When the circuit last opened (for the 60s cooldown).
    opened_at: Mutex<Option<Instant>>,
    /// Half-open probe claim — at most one probe in flight while open.
    probe_in_flight: AtomicBool,
}

impl OpenAiClient {
    /// Build a client. `api_key` must be non-empty; `base_url` is the API
    /// base (`https://api.openai.com/v1`), overridable via `OPENAI_BASE_URL`.
    pub fn new(api_key: &str, base_url: &str) -> Result<Self, String> {
        if api_key.trim().is_empty() {
            return Err("OPENAI_API_KEY is empty".to_string());
        }
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(REQUEST_TIMEOUT_SECS))
            .build()
            .map_err(|e| format!("failed to build http client: {e}"))?;
        Ok(Self {
            client,
            api_key: api_key.to_string(),
            base_url: base_url.trim_end_matches('/').to_string(),
            consecutive_failures: AtomicU8::new(0),
            circuit_open: AtomicBool::new(false),
            opened_at: Mutex::new(None),
            probe_in_flight: AtomicBool::new(false),
        })
    }

    /// Clamp `max_tokens` to the hard ceiling; 0 is invalid (§2.4).
    pub fn clamp_max_tokens(max_tokens: u32) -> Result<u32, OpenAiError> {
        if max_tokens == 0 {
            return Err(OpenAiError::InvalidTokenCap(0));
        }
        Ok(max_tokens.min(MAX_TOKENS_CEILING))
    }

    /// Decide whether a call may proceed right now. Pure-ish helper driven by
    /// an explicit `now` so the state machine is unit-testable without sleeps.
    pub fn circuit_gate_at(&self, now: Instant) -> CircuitGate {
        if !self.circuit_open.load(Ordering::SeqCst) {
            return CircuitGate::Allow;
        }
        let opened_at = match self.opened_at.lock() {
            Ok(g) => *g,
            Err(poisoned) => *poisoned.into_inner(),
        };
        match opened_at {
            Some(t) if now.duration_since(t) >= CIRCUIT_OPEN_DURATION => {
                // Claim the single probe slot; concurrent callers fall to Open.
                if self
                    .probe_in_flight
                    .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
                    .is_ok()
                {
                    CircuitGate::Probe
                } else {
                    CircuitGate::Open
                }
            }
            _ => CircuitGate::Open,
        }
    }

    /// Release the probe slot (probe finished, success or failure).
    fn release_probe(&self) {
        self.probe_in_flight.store(false, Ordering::SeqCst);
    }

    /// Record a success: reset counter, close circuit, release probe slot.
    fn record_success(&self) {
        self.consecutive_failures.store(0, Ordering::SeqCst);
        self.circuit_open.store(false, Ordering::SeqCst);
        if let Ok(mut g) = self.opened_at.lock() {
            *g = None;
        }
        self.release_probe();
    }

    /// Record a counted failure; open the circuit at the threshold (§2.4 log line).
    fn record_failure(&self) {
        let failures = self
            .consecutive_failures
            .fetch_add(1, Ordering::SeqCst)
            .saturating_add(1);
        self.release_probe();
        if failures >= CIRCUIT_FAILURE_THRESHOLD && !self.circuit_open.load(Ordering::SeqCst) {
            self.circuit_open.store(true, Ordering::SeqCst);
            if let Ok(mut g) = self.opened_at.lock() {
                *g = Some(Instant::now());
            }
            // §2.4: Sentry capture + exact log line.
            let msg = format!(
                "CIRCUIT_BREAKER_OPEN consecutive_failures={} timestamp={}",
                failures,
                iso8601_now()
            );
            error!("{msg}");
            sentry::capture_message(&msg, sentry::Level::Error);
        } else if failures >= CIRCUIT_FAILURE_THRESHOLD {
            // Already open (failed probe): restart the cooldown window.
            if let Ok(mut g) = self.opened_at.lock() {
                *g = Some(Instant::now());
            }
        }
    }

    /// Current consecutive-failure counter. Used by the circuit-breaker tests.
    #[allow(dead_code)]
    pub fn consecutive_failures(&self) -> u8 {
        self.consecutive_failures.load(Ordering::SeqCst)
    }

    /// Whether the circuit is currently open. Used by the breaker tests.
    #[allow(dead_code)]
    pub fn is_circuit_open(&self) -> bool {
        self.circuit_open.load(Ordering::SeqCst)
    }

    /// Send a chat completion and return `choices[0].message.content`.
    ///
    /// Retries transient statuses (429/500/502/503) up to `MAX_ATTEMPTS` total
    /// with backoff 1s±200ms then 4s±500ms. 400/401 are never retried.
    /// Circuit-open fails fast with `OpenAiError::CircuitOpen`.
    pub async fn complete(
        &self,
        messages: &[ChatMessage],
        max_tokens: u32,
    ) -> Result<String, OpenAiError> {
        let max_tokens = Self::clamp_max_tokens(max_tokens)?;

        match self.circuit_gate_at(Instant::now()) {
            CircuitGate::Open => return Err(OpenAiError::CircuitOpen),
            CircuitGate::Allow | CircuitGate::Probe => {}
        }

        let body = ChatCompletionsRequest {
            model: MODEL.to_string(),
            messages: messages.to_vec(),
            temperature: 0.1,
            max_tokens,
            response_format: ResponseFormat {
                kind: "json_object".to_string(),
            },
        };

        let url = format!("{}{}", self.base_url, CHAT_PATH);
        let mut last_error: Option<OpenAiError> = None;

        for attempt in 0..MAX_ATTEMPTS {
            if attempt > 0 {
                tokio::time::sleep(backoff_delay(attempt)).await;
            }
            match self.send_once(&url, &body).await {
                Ok(content) => {
                    self.record_success();
                    return Ok(content);
                }
                Err(e) => {
                    let retryable = e.is_retryable();
                    last_error = Some(e);
                    if !retryable || attempt.saturating_add(1) >= MAX_ATTEMPTS {
                        break;
                    }
                }
            }
        }

        let err = last_error.unwrap_or(OpenAiError::Network("unknown failure".to_string()));
        self.record_failure();
        Err(err)
    }

    /// One HTTP attempt. Transport errors become `Network` (retryable).
    async fn send_once(
        &self,
        url: &str,
        body: &ChatCompletionsRequest,
    ) -> Result<String, OpenAiError> {
        let resp = self
            .client
            .post(url)
            .bearer_auth(&self.api_key)
            .json(body)
            .send()
            .await
            .map_err(|e| OpenAiError::Network(e.to_string()))?;

        let status = resp.status();
        match status {
            s if s.is_success() => {
                let parsed: ChatCompletionsResponse = resp
                    .json()
                    .await
                    .map_err(|e| OpenAiError::MalformedResponse(e.to_string()))?;
                parsed
                    .choices
                    .into_iter()
                    .next()
                    .map(|c| c.message.content)
                    .ok_or_else(|| {
                        OpenAiError::MalformedResponse("no choices in response".to_string())
                    })
            }
            StatusCode::TOO_MANY_REQUESTS => Err(OpenAiError::RateLimited),
            StatusCode::UNAUTHORIZED => Err(OpenAiError::Unauthorized),
            StatusCode::BAD_REQUEST => Err(OpenAiError::BadRequest),
            s => Err(OpenAiError::ServerError(s.as_u16())),
        }
    }

    /// Probe `GET {base}/models` for `/ready` (§2.9). Uses a 5s timeout so a
    /// hanging upstream cannot stall readiness checks.
    pub async fn probe_models(&self) -> ProbeResult {
        let url = format!("{}{}", self.base_url, MODELS_PATH);
        let probe_client = match reqwest::Client::builder()
            .timeout(Duration::from_secs(5))
            .build()
        {
            Ok(c) => c,
            Err(e) => {
                warn!("probe client build failed: {e}");
                return ProbeResult::NetworkError;
            }
        };
        match probe_client
            .get(&url)
            .bearer_auth(&self.api_key)
            .send()
            .await
        {
            Ok(resp) => {
                let status = resp.status();
                if status.is_success() {
                    ProbeResult::Reachable
                } else if status == StatusCode::UNAUTHORIZED {
                    ProbeResult::AuthError
                } else {
                    warn!("probe_models unexpected status: {status}");
                    ProbeResult::NetworkError
                }
            }
            Err(e) => {
                if e.is_timeout() {
                    ProbeResult::Timeout
                } else {
                    ProbeResult::NetworkError
                }
            }
        }
    }
}

impl OpenAiError {
    /// §2.4 retry policy: only 429/500/502/503 (network timeouts count as
    /// transient transport failures and are retried too). 400/401 never retry.
    pub fn is_retryable(&self) -> bool {
        match self {
            OpenAiError::RateLimited => true,
            OpenAiError::ServerError(code) => matches!(code, 500 | 502 | 503),
            OpenAiError::Network(_) => true,
            _ => false,
        }
    }
}

/// Backoff before retry attempt `n` (1-based retry index): 1s±200ms, then
/// 4s±500ms (§2.4). Jitter from a cheap nanos-based xorshift — no `rand` dep.
fn backoff_delay(retry_index: u32) -> Duration {
    let base_ms: u64 = match retry_index {
        1 => 1_000,
        _ => 4_000,
    };
    let jitter_window_ms: u64 = match retry_index {
        1 => 200,
        _ => 500,
    };
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(0x9E37_79B9);
    let mut x = nanos ^ (retry_index as u64).wrapping_mul(0x2545_F491);
    x ^= x << 13;
    x ^= x >> 7;
    x ^= x << 17;
    // `checked_rem` rather than `%`: the divisor is never zero, but the lint
    // (and any future edit to the window table) should not have to prove it.
    let jitter = x.checked_rem(jitter_window_ms.saturating_add(1)).unwrap_or(0);
    Duration::from_millis(base_ms.saturating_add(jitter))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn client() -> OpenAiClient {
        OpenAiClient::new("sk-test", "https://api.openai.com/v1").unwrap()
    }

    #[test]
    fn empty_key_rejected() {
        assert!(OpenAiClient::new("", "https://api.openai.com/v1").is_err());
        assert!(OpenAiClient::new("   ", "https://api.openai.com/v1").is_err());
    }

    #[test]
    fn max_tokens_clamp_and_cap() {
        assert_eq!(OpenAiClient::clamp_max_tokens(500).unwrap(), 500);
        assert_eq!(OpenAiClient::clamp_max_tokens(2000).unwrap(), 2000);
        assert_eq!(OpenAiClient::clamp_max_tokens(9999).unwrap(), 2000);
        assert!(matches!(
            OpenAiClient::clamp_max_tokens(0),
            Err(OpenAiError::InvalidTokenCap(0))
        ));
    }

    #[test]
    fn retryable_status_table() {
        assert!(OpenAiError::RateLimited.is_retryable());
        assert!(OpenAiError::ServerError(500).is_retryable());
        assert!(OpenAiError::ServerError(502).is_retryable());
        assert!(OpenAiError::ServerError(503).is_retryable());
        assert!(!OpenAiError::ServerError(504).is_retryable());
        assert!(!OpenAiError::BadRequest.is_retryable());
        assert!(!OpenAiError::Unauthorized.is_retryable());
        assert!(!OpenAiError::CircuitOpen.is_retryable());
        assert!(OpenAiError::Network("boom".into()).is_retryable());
    }

    #[test]
    fn circuit_gate_closed_allows() {
        let c = client();
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Allow);
        assert!(!c.is_circuit_open());
        assert_eq!(c.consecutive_failures(), 0);
    }

    #[test]
    fn circuit_opens_after_threshold() {
        let c = client();
        for _ in 0..(CIRCUIT_FAILURE_THRESHOLD - 1) {
            c.record_failure();
        }
        assert!(!c.is_circuit_open());
        c.record_failure();
        assert!(c.is_circuit_open());
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Open);
    }

    #[test]
    fn circuit_half_open_single_probe_and_success_resets() {
        let c = client();
        for _ in 0..CIRCUIT_FAILURE_THRESHOLD {
            c.record_failure();
        }
        assert!(c.is_circuit_open());
        // Simulate cooldown elapsed by backdating opened_at.
        {
            let mut g = c.opened_at.lock().unwrap();
            *g = Some(Instant::now() - (CIRCUIT_OPEN_DURATION + Duration::from_secs(1)));
        }
        // Exactly one caller gets the probe slot.
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Probe);
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Open);
        // Probe success closes the circuit and resets the counter.
        c.record_success();
        assert!(!c.is_circuit_open());
        assert_eq!(c.consecutive_failures(), 0);
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Allow);
    }

    #[test]
    fn failed_probe_restarts_cooldown() {
        let c = client();
        for _ in 0..CIRCUIT_FAILURE_THRESHOLD {
            c.record_failure();
        }
        {
            let mut g = c.opened_at.lock().unwrap();
            *g = Some(Instant::now() - (CIRCUIT_OPEN_DURATION + Duration::from_secs(1)));
        }
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Probe);
        c.record_failure(); // probe failed → still open, cooldown restarts
        assert!(c.is_circuit_open());
        assert_eq!(c.circuit_gate_at(Instant::now()), CircuitGate::Open);
    }

    #[test]
    fn backoff_within_bounds() {
        for _ in 0..50 {
            let d1 = backoff_delay(1);
            assert!(d1 >= Duration::from_millis(1_000) && d1 <= Duration::from_millis(1_200));
            let d2 = backoff_delay(2);
            assert!(d2 >= Duration::from_millis(4_000) && d2 <= Duration::from_millis(4_500));
        }
    }

    #[test]
    fn chat_message_serde_shape() {
        let m = ChatMessage::new("system", "hello");
        let v: serde_json::Value = serde_json::to_value(&m).unwrap();
        assert_eq!(v["role"], "system");
        assert_eq!(v["content"], "hello");
    }
}
