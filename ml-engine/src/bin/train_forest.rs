//! Phase 1.4 trainer (native only, never shipped to browser).
//! Usage:  cargo run --release --bin train_forest -- <training.csv> <out.rs>
//! CSV format: one sample per line is NOT supported (text contains commas);
//! use pipe-delimited rows: `label|text` where label is 0 (safe) or 1 (scam).
//! Trains 100 trees (depth ≤ 8, 3 features/split, bootstrap, soft voting)
//! and emits `src/trained_forest.rs` as static const arrays.

use shield_ml_engine::feature_extractor::extract_features;
use std::collections::HashSet;

const TREES: usize = 100;
const MAX_DEPTH: usize = 8;
const FEATURES_PER_SPLIT: usize = 3;

struct Rng(u64);
impl Rng {
    fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x << 13; x ^= x >> 7; x ^= x << 17;
        self.0 = x; x
    }
    fn below(&mut self, n: usize) -> usize { (self.next() % n as u64) as usize }
    fn f32(&mut self) -> f32 { (self.next() >> 40) as f32 / (1u64 << 24) as f32 }
}

#[derive(Clone)]
struct Node { feature: u8, threshold: f32, left: u16, right: u16, leaf: bool, value: f32 }

fn build_tree(data: &[(Vec<f32>, f32)], idxs: &[usize], depth: usize, rng: &mut Rng, out: &mut Vec<Node>) -> usize {
    let my = out.len();
    out.push(Node { feature: 0, threshold: 0.0, left: 0, right: 0, leaf: true, value: 0.0 });
    let pos = idxs.iter().filter(|&&i| data[i].1 > 0.5).count() as f32;
    let value = pos / idxs.len().max(1) as f32;
    let pure = pos == 0.0 || pos == idxs.len() as f32;
    if depth >= MAX_DEPTH || pure || idxs.len() < 4 {
        out[my].value = value;
        return my;
    }
    let mut feats: Vec<usize> = (0..9).collect();
    for i in (0..feats.len()).rev() { let j = rng.below(i + 1); feats.swap(i, j); }
    feats.truncate(FEATURES_PER_SPLIT);
    let mut best: Option<(usize, f32, f32)> = None;
    for &f in &feats {
        let mut vals: Vec<f32> = idxs.iter().map(|&i| data[i].0[f]).collect();
        vals.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
        for w in vals.windows(2) {
            if w[0] == w[1] { continue; }
            let t = (w[0] + w[1]) / 2.0;
            let (mut lp, mut ln, mut rp, mut rn) = (0.0f32, 0.0f32, 0.0f32, 0.0f32);
            for &i in idxs {
                if data[i].0[f] <= t { if data[i].1 > 0.5 { lp += 1.0 } else { ln += 1.0 } }
                else if data[i].1 > 0.5 { rp += 1.0 } else { rn += 1.0 }
            }
            let gini = |p: f32, n: f32| { let s = p + n; if s == 0.0 { 0.0 } else { let q = p / s; 2.0 * q * (1.0 - q) * s } };
            let score = gini(lp, ln) + gini(rp, rn);
            if best.map(|(_, _, s)| score < s).unwrap_or(true) { best = Some((f, t, score)); }
        }
    }
    let Some((f, t, _)) = best else { out[my].value = value; return my; };
    let (left_idxs, right_idxs): (Vec<_>, Vec<_>) = idxs.iter().partition(|&&i| data[i].0[f] <= t);
    if left_idxs.is_empty() || right_idxs.is_empty() { out[my].value = value; return my; }
    let li = build_tree(data, &left_idxs, depth + 1, rng, out);
    let ri = build_tree(data, &right_idxs, depth + 1, rng, out);
    out[my] = Node { feature: f as u8, threshold: t, left: li as u16, right: ri as u16, leaf: false, value: 0.0 };
    my
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let csv = args.get(1).map(|s| s.as_str()).unwrap_or("ml-engine/data/training.csv");
    let out_path = args.get(2).map(|s| s.as_str()).unwrap_or("ml-engine/src/trained_forest.rs");
    let raw = std::fs::read_to_string(csv).unwrap_or_else(|e| panic!("read {csv}: {e}"));
    let mut data: Vec<(Vec<f32>, f32)> = Vec::new();
    for line in raw.lines() {
        let Some((label, text)) = line.split_once('|') else { continue };
        let y = label.trim().parse::<f32>().unwrap_or(0.0);
        data.push((extract_features(text), y));
    }
    assert!(data.len() >= 50, "need >=50 training rows, got {}", data.len());
    let mut rng = Rng(0x5EED_1234_5678_9ABC);
    let mut trees: Vec<Vec<Node>> = Vec::new();
    for _ in 0..TREES {
        let sample: Vec<usize> = (0..data.len()).map(|_| rng.below(data.len())).collect();
        let mut nodes = Vec::new();
        build_tree(&data, &sample, 0, &mut rng, &mut nodes);
        trees.push(nodes);
    }
    // Holdout sanity: accuracy on the training set itself (overfit check is
    // meaningless, but catches a broken trainer/inference mismatch).
    let mut correct = 0;
    for (feats, y) in &data {
        let mut sum = 0.0;
        for tree in &trees {
            let mut i = 0usize;
            loop {
                let n = &tree[i];
                if n.leaf { sum += n.value; break; }
                i = if feats[n.feature as usize] <= n.threshold { n.left as usize } else { n.right as usize };
            }
        }
        let pred = sum / trees.len() as f32;
        if (pred > 0.5) == (*y > 0.5) { correct += 1; }
    }
    eprintln!("trained {TREES} trees on {} rows; train accuracy {:.1}%", data.len(), correct as f32 / data.len() as f32 * 100.0);

    let mut seen = HashSet::new();
    let mut s = String::from("// @generated by `cargo run --release --bin train_forest` — do not edit by hand.\n");
    for (ti, tree) in trees.iter().enumerate() {
        s.push_str(&format!("const TREE_{ti}: &[TreeNode] = &["));
        for n in tree {
            s.push_str(&format!("TreeNode{{feature:{},threshold:{:.6},left:{},right:{},leaf:{},value:{:.6}}},",
                n.feature, n.threshold, n.left, n.right, n.leaf, n.value));
        }
        s.push_str("];\n");
        seen.insert(ti);
    }
    s.push_str("pub static FOREST: &[&[TreeNode]] = &[");
    for ti in 0..trees.len() { s.push_str(&format!("&TREE_{ti},")); }
    s.push_str("];\n");
    std::fs::write(out_path, s).unwrap_or_else(|e| panic!("write {out_path}: {e}"));
    eprintln!("wrote {out_path} ({} trees)", trees.len());
    let _ = rng.f32();
}
