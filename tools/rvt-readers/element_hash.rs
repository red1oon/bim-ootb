// SPDX-License-Identifier: MIT
//! The two hashes of every element of one IFC the reader wrote, for `after_patch.py --db` (SPEC: prompts/RVT_LANE.md §RVT-FACTS-DB, §RVT-PRESTAGE).
//! ISSUE IT EXPOSES: "this patch changed these elements and no other" can not be read off two IFC texts: one new element renumbers every line after it.
//! DRAWING = the representation with its styles (a wall's centre line, 'Axis', is not drawn: it counts in FULL only), the placement in the world to 0.01 mm, the holes cut in it. FULL = the element's line, the drawing and every relation it stands in.
//! Both follow every reference to its end; entity numbers and the owner history are left out. Lifted from the study's probe (2026-12-24), where it was witnessed; std only.
//! build: rustc -O --edition 2021 element_hash.rs     usage: element_hash FILE.ifc   -> one line per element: entity number, key (Tag, else GlobalId; ~n for a repeat), class, drawing, full
use std::collections::hash_map::DefaultHasher;
use std::collections::{BTreeMap, HashMap};
use std::hash::{Hash, Hasher};
use std::io::Write;

fn h<T: Hash + ?Sized>(v: &T) -> u64 {
    let mut s = DefaultHasher::new();
    v.hash(&mut s);
    s.finish()
}

// ---------- the IFC text, element by element ----------
struct Step<'a> {
    lines: Vec<Option<(&'a str, &'a str)>>,
    style: HashMap<usize, Vec<usize>>,
    memo: Vec<Option<u64>>,
}
fn split_top(args: &str) -> Vec<&str> {
    let (mut out, mut depth, mut quote, mut start) = (Vec::new(), 0i32, false, 0usize);
    for (i, b) in args.bytes().enumerate() {
        match b {
            b'\'' => quote = !quote,
            b'(' if !quote => depth += 1,
            b')' if !quote => depth -= 1,
            b',' if !quote && depth == 0 => {
                out.push(&args[start..i]);
                start = i + 1;
            }
            _ => {}
        }
    }
    out.push(&args[start..]);
    out
}
/// The text pieces between references, and the references, outside quotes.
fn refs<'t>(args: &'t str, mut piece: impl FnMut(&'t str), mut reference: impl FnMut(usize)) {
    let b = args.as_bytes();
    let (mut i, mut start, mut quote) = (0usize, 0usize, false);
    while i < b.len() {
        if b[i] == b'\'' {
            quote = !quote;
        }
        if b[i] == b'#' && !quote {
            piece(&args[start..i]);
            let mut j = i + 1;
            while j < b.len() && b[j].is_ascii_digit() {
                j += 1;
            }
            reference(args[i + 1..j].parse().unwrap_or(0));
            i = j;
            start = j;
            continue;
        }
        i += 1;
    }
    piece(&args[start..]);
}
fn list(args: &str) -> Vec<usize> {
    let mut out = Vec::new();
    refs(args, |_| {}, |r| out.push(r));
    out
}
fn text(arg: &str) -> &str {
    arg.trim_matches('\'')
}
impl<'a> Step<'a> {
    fn parse(s: &'a str) -> Self {
        let mut lines: Vec<Option<(&str, &str)>> = Vec::new();
        let mut style: HashMap<usize, Vec<usize>> = HashMap::new();
        for line in s.lines() {
            let Some((id, rest)) = line.strip_prefix('#').and_then(|l| l.split_once('=')) else {
                continue;
            };
            let Ok(id) = id.parse::<usize>() else { continue };
            let Some((kind, args)) = rest.split_once('(') else { continue };
            let args = args.trim_end().trim_end_matches(';');
            let args = args.strip_suffix(')').unwrap_or(args);
            if lines.len() <= id {
                lines.resize(id + 1, None);
            }
            lines[id] = Some((kind, args));
            if kind == "IFCSTYLEDITEM" {
                let a = split_top(args);
                if let Some(&item) = a.first().and_then(|a| list(a).first().copied()).as_ref() {
                    style.entry(item).or_default().extend(list(a[1]));
                }
            }
        }
        let memo = vec![None; lines.len()];
        Step { lines, style, memo }
    }
    fn get(&self, id: usize) -> Option<(&'a str, &'a str)> {
        self.lines.get(id).copied().flatten()
    }
    /// A line's hash with every reference replaced by the hash of what it names; the owner history is a constant.
    fn hash(&mut self, id: usize) -> u64 {
        if let Some(Some(v)) = self.memo.get(id) {
            return *v;
        }
        let Some((kind, args)) = self.get(id) else { return 0 };
        let mut s = DefaultHasher::new();
        kind.hash(&mut s);
        if kind != "IFCOWNERHISTORY" {
            let mut parts: Vec<(Option<&str>, usize)> = Vec::new();
            {
                let cell = std::cell::RefCell::new(&mut parts);
                refs(args, |p| cell.borrow_mut().push((Some(p), 0)), |r| cell.borrow_mut().push((None, r)));
            }
            for (p, r) in parts {
                match p {
                    Some(p) => p.hash(&mut s),
                    None => self.hash(r).hash(&mut s),
                }
            }
            for r in self.style.get(&id).cloned().unwrap_or_default() {
                self.hash(r).hash(&mut s);
            }
        }
        let v = s.finish();
        self.memo[id] = Some(v);
        v
    }
    /// The representations of a product that are drawn: every one but its centre line.
    fn drawn(&mut self, shape: usize) -> u64 {
        let Some(("IFCPRODUCTDEFINITIONSHAPE", args)) = self.get(shape) else { return self.hash(shape) };
        let shown: Vec<usize> = split_top(args)
            .get(2)
            .map(|r| list(r))
            .unwrap_or_default()
            .into_iter()
            .filter(|&r| !self.get(r).is_some_and(|(_, a)| split_top(a).get(1).is_some_and(|n| text(n) == "Axis")))
            .collect();
        let v: Vec<u64> = shown.into_iter().map(|r| self.hash(r)).collect();
        h(&v)
    }
    fn floats(&self, id: usize) -> Vec<f64> {
        self.get(id)
            .map(|(_, a)| {
                a.trim_matches(|c| c == '(' || c == ')')
                    .split(',')
                    .filter_map(|v| v.trim().parse().ok())
                    .collect()
            })
            .unwrap_or_default()
    }
    /// A placement in the world: the axes' and the origin's twelve numbers, metres to the micron.
    fn world(&self, placement: usize, depth: usize) -> [f64; 12] {
        let mut m = [1., 0., 0., 0., 1., 0., 0., 0., 1., 0., 0., 0.];
        let Some(("IFCLOCALPLACEMENT", args)) = self.get(placement) else { return m };
        let a = split_top(args);
        if let Some((_, ax)) = a.get(1).and_then(|r| list(r).first().copied()).and_then(|r| self.get(r)) {
            let p: Vec<Vec<f64>> = split_top(ax)
                .iter()
                .map(|r| list(r).first().map(|&r| self.floats(r)).unwrap_or_default())
                .collect();
            let pick = |i: usize, d: [f64; 3]| match p.get(i) {
                Some(v) if v.len() == 3 => [v[0], v[1], v[2]],
                _ => d,
            };
            let (o, z, r) = (pick(0, [0.; 3]), pick(1, [0., 0., 1.]), pick(2, [1., 0., 0.]));
            let dot = r[0] * z[0] + r[1] * z[1] + r[2] * z[2];
            let mut x = [r[0] - dot * z[0], r[1] - dot * z[1], r[2] - dot * z[2]];
            let n = (x[0] * x[0] + x[1] * x[1] + x[2] * x[2]).sqrt().max(1e-12);
            x = [x[0] / n, x[1] / n, x[2] / n];
            let y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
            m = [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2], o[0], o[1], o[2]];
        }
        if let Some(&up) = list(a[0]).first().filter(|_| depth < 64) {
            let u = self.world(up, depth + 1);
            let turn = |v: [f64; 3]| [0, 1, 2].map(|k| u[k] * v[0] + u[3 + k] * v[1] + u[6 + k] * v[2]);
            let (x, y, z) = (turn([m[0], m[1], m[2]]), turn([m[3], m[4], m[5]]), turn([m[6], m[7], m[8]]));
            let o = turn([m[9], m[10], m[11]]);
            m = [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2], o[0] + u[9], o[1] + u[10], o[2] + u[11]];
        }
        m
    }
    fn world_key(&self, placement: usize) -> [i64; 12] {
        self.world(placement, 0).map(|v| (v * 1e5).round() as i64)
    }
}
#[derive(Clone, PartialEq, Debug)]
struct El {
    id: usize,
    kind: String,
    draw: u64,
    all: u64,
}
/// key (Tag, or GlobalId where the model names no ElementId, with a count for repeats) -> the element
fn elements(ifc: &str) -> BTreeMap<String, El> {
    let mut step = Step::parse(ifc);
    let mut products: Vec<(usize, String, String)> = Vec::new();
    let mut rels: Vec<usize> = Vec::new();
    for id in 0..step.lines.len() {
        let Some((kind, args)) = step.get(id) else { continue };
        if kind.starts_with("IFCREL") {
            rels.push(id);
            continue;
        }
        if kind.ends_with("TYPE") || matches!(kind, "IFCPROJECT" | "IFCSITE" | "IFCBUILDING" | "IFCBUILDINGSTOREY" | "IFCOPENINGELEMENT") {
            continue;
        }
        let a = split_top(args);
        if a.len() < 8 || text(a[0]).len() != 22 || !a[0].starts_with('\'') || a[1] != "#5" {
            continue;
        }
        let guid = text(a[0]).to_string();
        let t = text(a[7]);
        let tag = (a[7].starts_with('\'') && !t.is_empty() && t.bytes().all(|b| b.is_ascii_digit())).then(|| t.to_string());
        products.push((id, kind.to_string(), tag.unwrap_or(guid)));
    }
    let index: HashMap<usize, usize> = products.iter().enumerate().map(|(i, p)| (p.0, i)).collect();
    let mut related: Vec<Vec<u64>> = vec![Vec::new(); products.len()];
    let mut holes: Vec<Vec<u64>> = vec![Vec::new(); products.len()];
    for rel in rels {
        let Some((kind, args)) = step.get(rel) else { continue };
        let a = split_top(args);
        let mut singles: Vec<usize> = Vec::new();
        let mut many: Vec<usize> = Vec::new();
        for x in a.iter().skip(2) {
            if x.starts_with('#') {
                singles.extend(list(x));
            } else if x.starts_with('(') {
                many.extend(list(x));
            }
        }
        let single_hash: Vec<u64> = singles.iter().map(|&r| step.hash(r)).collect();
        let many_hash = if singles.iter().any(|r| index.contains_key(r)) {
            let mut v: Vec<u64> = many.iter().map(|&r| step.hash(r)).collect();
            v.sort_unstable();
            h(&v)
        } else {
            0
        };
        for m in &many {
            if let Some(&i) = index.get(m) {
                related[i].push(h(&(kind, 0u8, &single_hash)));
            }
        }
        for (k, s) in singles.iter().enumerate() {
            if let Some(&i) = index.get(s) {
                let others: Vec<u64> = single_hash.iter().enumerate().filter(|(j, _)| *j != k).map(|(_, v)| *v).collect();
                related[i].push(h(&(kind, 1u8, others, many_hash)));
                if kind == "IFCRELVOIDSELEMENT" && k == 0 {
                    if let Some((_, oa)) = singles.get(1).and_then(|&o| step.get(o)) {
                        let o = split_top(oa);
                        let rep = list(o[6]).first().copied().unwrap_or(0);
                        let at = step.world_key(list(o[5]).first().copied().unwrap_or(0));
                        let rep = step.hash(rep);
                        holes[i].push(h(&(rep, at)));
                    }
                }
            }
        }
    }
    let mut out = BTreeMap::new();
    let mut seen: HashMap<String, usize> = HashMap::new();
    for (i, (id, kind, key)) in products.into_iter().enumerate() {
        let (_, args) = step.get(id).expect("a product line");
        let a = split_top(args);
        let at = step.world_key(list(a[5]).first().copied().unwrap_or(0));
        let rep = step.drawn(list(a[6]).first().copied().unwrap_or(0));
        holes[i].sort_unstable();
        related[i].sort_unstable();
        let draw = h(&(rep, at, &holes[i]));
        let all = h(&(step.hash(id), draw, &related[i]));
        let n = seen.entry(key.clone()).or_default();
        *n += 1;
        out.insert(if *n == 1 { key } else { format!("{key}~{n}") }, El { id, kind, draw, all });
    }
    out
}

fn main() -> std::io::Result<()> {
    let path = std::env::args().nth(1).expect("usage: element_hash FILE.ifc");
    let ifc = std::fs::read_to_string(path)?;
    let mut out = std::io::BufWriter::new(std::io::stdout().lock());
    for (k, e) in elements(&ifc) {
        writeln!(out, "{}\t{k}\t{}\t{:016x}\t{:016x}", e.id, e.kind, e.draw, e.all)?;
    }
    out.flush()
}
