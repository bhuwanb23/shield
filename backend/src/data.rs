//! Phase 2.7/2.8 data layer — triage flows and resource links, embedded at
//! compile time from `src/data/*.json`.
//!
//! Triage walk is deterministic (branch by yes/no answers) and computes
//! severity points server-side. The LLM is consulted only to validate
//! severity on completion; it never invents questions (§2.7 step 6).
//!
//! Spec: docs/plans/phase_2.md §2.7, §2.8.

use std::collections::HashMap;

use serde::Deserialize;

use crate::models::{CrisisLine, Resource, Severity};

/// Embedded data files (no runtime filesystem dependency).
const TRIAGE_FLOWS_JSON: &str = include_str!("data/triageFlows.json");
const RESOURCE_LINKS_JSON: &str = include_str!("data/resourceLinks.json");

/// One triage question (§2.7 flow definition).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct TriageQuestion {
    pub index: u8,
    pub text: String,
    #[serde(default)]
    pub yes_label: Option<String>,
    #[serde(default)]
    pub no_label: Option<String>,
    #[serde(default)]
    pub is_sensitive: bool,
    /// Next question index on "yes"; null = flow complete.
    pub yes_next: Option<u8>,
    /// Next question index on "no"; null = flow complete.
    pub no_next: Option<u8>,
    /// `high` = 2 pts, `medium` = 1 pt, `low`/absent = 0 pts when answered yes.
    #[serde(default)]
    pub severity_contribution: Option<String>,
}

/// One scenario flow.
#[derive(Debug, Clone, Deserialize)]
pub struct TriageFlow {
    pub scenario_id: String,
    pub questions: Vec<TriageQuestion>,
}

#[derive(Debug, Deserialize)]
struct TriageFlowsFile {
    scenarios: Vec<TriageFlow>,
}

/// One resource entry (§2.8 resource table).
#[derive(Debug, Clone, Deserialize)]
pub struct ResourceEntry {
    pub id: String,
    pub name: String,
    pub url: String,
    pub description: String,
    /// `"under_18"`, `"18_plus"`, or null (both).
    #[serde(default)]
    pub age_restricted: Option<String>,
    /// Scenario ids this entry applies to, or `["all"]`.
    pub scenarios: Vec<String>,
    /// Lowercase substrings matched against LLM step text.
    #[serde(default)]
    pub keywords: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct ResourceLinksFile {
    resources: Vec<ResourceEntry>,
}

/// Outcome of walking a flow with the answers collected so far.
#[derive(Debug, Clone, PartialEq)]
pub enum WalkOutcome {
    /// More questions remain; `question` is the next one to ask.
    Next { question: TriageQuestion },
    /// Flow finished; `severity_points` drives the severity band.
    Complete { severity_points: u32 },
}

/// Loaded, validated data store. Built once at startup; fail-fast on bad data.
pub struct DataStore {
    flows: HashMap<String, TriageFlow>,
    resources: Vec<ResourceEntry>,
}

impl DataStore {
    /// Parse the embedded JSON. Panics with a clear message on malformed
    /// embedded data (build-time assets — a panic here is a compile-time bug,
    /// discovered at startup before binding, which is the correct fail-fast).
    // Startup-class exception (§9.2): these parse `include_str!` assets, so a
    // failure is a build-time bug that aborts before the port binds. Audited
    // exception to `clippy::expect_used` — see SECURITY.md.
    #[allow(clippy::expect_used)]
    pub fn load() -> Self {
        let flows_file: TriageFlowsFile = serde_json::from_str(TRIAGE_FLOWS_JSON)
            .expect("embedded triageFlows.json must be valid JSON");
        let resources_file: ResourceLinksFile = serde_json::from_str(RESOURCE_LINKS_JSON)
            .expect("embedded resourceLinks.json must be valid JSON");

        let mut flows = HashMap::new();
        for flow in flows_file.scenarios {
            flows.insert(flow.scenario_id.clone(), flow);
        }
        assert!(
            !flows.is_empty(),
            "triageFlows.json must define at least one scenario"
        );
        assert!(
            !resources_file.resources.is_empty(),
            "resourceLinks.json must define at least one resource"
        );
        Self {
            flows,
            resources: resources_file.resources,
        }
    }

    /// All scenario ids, sorted for deterministic error bodies.
    /// Used by the unit tests that pin the embedded dataset's shape.
    #[allow(dead_code)]
    pub fn scenario_ids(&self) -> Vec<String> {
        let mut ids: Vec<String> = self.flows.keys().cloned().collect();
        ids.sort();
        ids
    }

    #[allow(dead_code)]
    pub fn has_scenario(&self, scenario: &str) -> bool {
        self.flows.contains_key(scenario)
    }

    /// Walk `scenario`'s flow consuming `answers` in visit order (§2.7: the
    /// frontend sends the full answer history; position is recomputed from
    /// branching, NOT from the answers' index into the question list).
    /// Returns `None` only if the scenario/question graph is malformed.
    pub fn walk(&self, scenario: &str, answers: &[bool]) -> Option<WalkOutcome> {
        let flow = self.flows.get(scenario)?;
        let by_index: HashMap<u8, &TriageQuestion> = flow
            .questions
            .iter()
            .map(|q| (q.index, q))
            .collect();

        let mut current_idx: u8 = 0;
        let mut points: u32 = 0;
        for &yes in answers.iter().take(8) {
            let q = by_index.get(&current_idx)?;
            if yes {
                points = points.saturating_add(severity_points(q.severity_contribution.as_deref()));
            }
            match if yes { q.yes_next } else { q.no_next } {
                Some(n) => current_idx = n,
                None => return Some(WalkOutcome::Complete { severity_points: points }),
            }
        }
        // Answers exhausted (or cycle guard): next question is current_idx.
        // If extra answers remain beyond a completion we already returned.
        let q = by_index.get(&current_idx)?;
        Some(WalkOutcome::Next {
            question: (*q).clone(),
        })
    }

    /// Progress 0–99 for an incomplete flow, 100 for a complete one (§2.7).
    /// Denominator is determined by the walk outcome itself: callers pass the
    /// number of answers consumed and whether the flow completed.
    pub fn progress_pct(&self, scenario: &str, answers_consumed: usize, complete: bool) -> u8 {
        if complete {
            return 100;
        }
        let longest = self
            .flows
            .get(scenario)
            .map(longest_path_len)
            .unwrap_or(0);
        if longest == 0 {
            return 100;
        }
        let pct = (100.0 * answers_consumed as f64 / longest as f64).round() as i64;
        pct.clamp(0, 99) as u8
    }

    /// Human-readable flow summary for the LLM triage prompt (§2.5.3).
    /// Deterministic server-side text; the LLM never invents questions.
    pub fn flow_summary(&self, scenario: &str) -> String {
        let Some(flow) = self.flows.get(scenario) else {
            return String::new();
        };
        let mut lines = Vec::new();
        for q in &flow.questions {
            let yes = q.yes_next.map(|n| n.to_string()).unwrap_or_else(|| "END".into());
            let no = q.no_next.map(|n| n.to_string()).unwrap_or_else(|| "END".into());
            lines.push(format!(
                "Q{}: {} (yes -> {}, no -> {})",
                q.index, q.text, yes, no
            ));
        }
        lines.join("\n")
    }

    /// Merge curated resources into the plan (§2.8): an entry is included iff
    /// (a) any of its keywords appears (case-insensitive) in any LLM step's
    /// title/description/resource_name, (b) the scenario matches (or `all`),
    /// and (c) the age gate passes. Deduplicated by id.
    pub fn merge_resources(
        &self,
        scenario: &str,
        is_minor: bool,
        step_texts: &[String],
    ) -> Vec<Resource> {
        let haystacks: Vec<String> = step_texts.iter().map(|s| s.to_lowercase()).collect();
        let mut seen: Vec<String> = Vec::new();
        let mut out: Vec<Resource> = Vec::new();
        for entry in &self.resources {
            // Age gate.
            match entry.age_restricted.as_deref() {
                Some("under_18") if !is_minor => continue,
                Some("18_plus") if is_minor => continue,
                _ => {}
            }
            // Scenario gate.
            let scenario_ok = entry.scenarios.iter().any(|s| s == "all" || s == scenario);
            if !scenario_ok {
                continue;
            }
            if seen.contains(&entry.id) {
                continue;
            }
            // Keyword gate.
            let hit = entry
                .keywords
                .iter()
                .any(|k| haystacks.iter().any(|h| h.contains(k)));
            if !hit {
                continue;
            }
            seen.push(entry.id.clone());
            out.push(Resource {
                name: entry.name.clone(),
                url: entry.url.clone(),
                description: entry.description.clone(),
                age_restricted: entry.age_restricted.clone(),
            });
        }
        out
    }

    /// Crisis lines for sextortion/deepfake scenarios only (§2.8, verbatim).
    pub fn crisis_lines(&self, scenario: &str) -> Vec<CrisisLine> {
        if scenario != "sextortion" && scenario != "deepfake" {
            return Vec::new();
        }
        vec![
            CrisisLine {
                name: "988 Suicide & Crisis Lifeline".to_string(),
                contact: "Call or text 988".to_string(),
                url: "988lifeline.org".to_string(),
            },
            CrisisLine {
                name: "Crisis Text Line".to_string(),
                contact: "Text HOME to 741741".to_string(),
                url: "crisistextline.org".to_string(),
            },
        ]
    }
}

/// Severity points for one question answered "yes" (§2.7 bands).
pub fn severity_points(contribution: Option<&str>) -> u32 {
    match contribution {
        Some("high") => 2,
        Some("medium") => 1,
        _ => 0,
    }
}

/// Map accumulated points to a severity band (§2.7):
/// 0–1 low, 2–3 medium, 4–5 high, 6+ critical.
pub fn severity_for_points(points: u32) -> Severity {
    match points {
        0..=1 => Severity::Low,
        2..=3 => Severity::Medium,
        4..=5 => Severity::High,
        _ => Severity::Critical,
    }
}

/// Longest yes/no path length (answers) in a flow, DFS with depth guard 8.
fn longest_path_len(flow: &TriageFlow) -> usize {
    let by_index: HashMap<u8, &TriageQuestion> =
        flow.questions.iter().map(|q| (q.index, q)).collect();

    fn dfs(by_index: &HashMap<u8, &TriageQuestion>, idx: u8, depth: usize) -> usize {
        if depth >= 8 {
            return depth;
        }
        let Some(q) = by_index.get(&idx) else {
            return depth;
        };
        let mut best = depth.saturating_add(1); // this question itself counts
        if let Some(y) = q.yes_next {
            best = best.max(dfs(by_index, y, depth.saturating_add(1)));
        }
        if let Some(n) = q.no_next {
            best = best.max(dfs(by_index, n, depth.saturating_add(1)));
        }
        best
    }

    if by_index.contains_key(&0) {
        dfs(&by_index, 0, 0)
    } else {
        0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> DataStore {
        DataStore::load()
    }

    #[test]
    fn data_loads_all_six_scenarios() {
        let s = store();
        let ids = s.scenario_ids();
        assert_eq!(ids.len(), 6, "ids: {ids:?}");
        for expected in [
            "sextortion",
            "deepfake",
            "money_sent",
            "account_hacked",
            "impersonation",
            "not_sure",
        ] {
            assert!(s.has_scenario(expected), "missing {expected}");
        }
    }

    #[test]
    fn sextortion_all_yes_is_critical() {
        let s = store();
        // Q0 yes(2) -> Q1 yes(2) -> Q2 yes(2) -> Q3 yes(2) -> Q4 (medium, complete)
        match s.walk("sextortion", &[true, true, true, true, true]) {
            Some(WalkOutcome::Complete { severity_points }) => {
                assert_eq!(severity_points, 9);
                assert_eq!(severity_for_points(severity_points), Severity::Critical);
            }
            other => panic!("expected Complete, got {other:?}"),
        }
    }

    #[test]
    fn sextortion_no_first_answer_goes_to_q4() {
        let s = store();
        match s.walk("sextortion", &[false]) {
            Some(WalkOutcome::Next { question }) => assert_eq!(question.index, 4),
            other => panic!("expected Next Q4, got {other:?}"),
        }
    }

    #[test]
    fn money_sent_mixed_answers_medium() {
        let s = store();
        // Q0 yes(2) -> Q1 yes(1) -> Q2 yes(0) -> Q3 no -> complete, 3 pts
        match s.walk("money_sent", &[true, true, true, false]) {
            Some(WalkOutcome::Complete { severity_points }) => {
                assert_eq!(severity_points, 3);
                assert_eq!(severity_for_points(severity_points), Severity::Medium);
            }
            other => panic!("expected Complete, got {other:?}"),
        }
    }

    #[test]
    fn deepfake_under18_branch() {
        let s = store();
        // Q0 yes -> Q1, Q1 no -> Q2, Q2 yes -> Q3 (sequential visit order)
        match s.walk("deepfake", &[true, false, true]) {
            Some(WalkOutcome::Next { question }) => assert_eq!(question.index, 3),
            other => panic!("expected Next Q3, got {other:?}"),
        }
    }

    #[test]
    fn progress_incomplete_capped_at_99_complete_is_100() {
        let s = store();
        assert_eq!(s.progress_pct("sextortion", 0, false), 0);
        assert_eq!(s.progress_pct("sextortion", 5, true), 100);
        assert!(s.progress_pct("sextortion", 4, false) < 100);
    }

    #[test]
    fn severity_bands() {
        assert_eq!(severity_for_points(0), Severity::Low);
        assert_eq!(severity_for_points(1), Severity::Low);
        assert_eq!(severity_for_points(2), Severity::Medium);
        assert_eq!(severity_for_points(3), Severity::Medium);
        assert_eq!(severity_for_points(4), Severity::High);
        assert_eq!(severity_for_points(5), Severity::High);
        assert_eq!(severity_for_points(6), Severity::Critical);
        assert_eq!(severity_for_points(99), Severity::Critical);
    }

    #[test]
    fn resource_merge_age_gates() {
        let s = store();
        let texts = vec![
            "Report to the CyberTipline and use Take It Down".to_string(),
            "StopNCII can help remove the content".to_string(),
        ];
        // Minor: TakeItDown + CyberTipline in, StopNCII out (assert by URL).
        let minor = s.merge_resources("sextortion", true, &texts);
        let urls: Vec<&str> = minor.iter().map(|r| r.url.as_str()).collect();
        assert!(urls.iter().any(|u| u.contains("takeitdown")), "minor: {urls:?}");
        assert!(urls.iter().any(|u| u.contains("cybertipline")), "minor: {urls:?}");
        assert!(!urls.iter().any(|u| u.contains("stopncii")), "minor must exclude StopNCII: {urls:?}");

        // Adult: StopNCII in, TakeItDown out.
        let adult = s.merge_resources("sextortion", false, &texts);
        let urls: Vec<&str> = adult.iter().map(|r| r.url.as_str()).collect();
        assert!(urls.iter().any(|u| u.contains("stopncii")), "adult: {urls:?}");
        assert!(!urls.iter().any(|u| u.contains("takeitdown")), "adult must exclude TakeItDown: {urls:?}");
    }

    #[test]
    fn resource_merge_scenario_gate() {
        let s = store();
        let texts = vec!["Report fraud to the FTC".to_string()];
        let links = s.merge_resources("money_sent", false, &texts);
        assert_eq!(links.len(), 1);
        assert!(links[0].url.contains("reportfraud.ftc.gov"), "got {}", links[0].url);
    }

    #[test]
    fn crisis_lines_only_for_sextortion_and_deepfake() {
        let s = store();
        assert_eq!(s.crisis_lines("sextortion").len(), 2);
        assert_eq!(s.crisis_lines("deepfake").len(), 2);
        assert!(s.crisis_lines("money_sent").is_empty());
        let lines = s.crisis_lines("sextortion");
        assert_eq!(lines[0].contact, "Call or text 988");
        assert_eq!(lines[0].url, "988lifeline.org");
        assert_eq!(lines[1].contact, "Text HOME to 741741");
        assert_eq!(lines[1].url, "crisistextline.org");
    }

    #[test]
    fn flow_summary_mentions_questions() {
        let s = store();
        let summary = s.flow_summary("sextortion");
        assert!(summary.contains("Q0"));
        assert!(summary.contains("END") || summary.contains("yes ->"));
    }
}
