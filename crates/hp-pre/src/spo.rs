//! SPO knowledge-graph extraction with insertion-ordered string interning
//! (task 01-03).

use std::collections::{HashMap, HashSet};

use hp_core::{BitReader, BitWriter, HpError, Result};

use crate::wikitext::{NodeKind, Wikitext};
use crate::xml::{TokenKind, is_mediawiki_xml, tag_name, tokenize};

/// A triple of interned string ids.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Triple {
    /// Subject id.
    pub subject: u32,
    /// Predicate id.
    pub predicate: u32,
    /// Object id.
    pub object: u32,
}

/// An insertion-ordered SPO graph.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct SpoGraph {
    strings: Vec<String>,
    index: HashMap<String, u32>,
    triples: Vec<Triple>,
}

impl SpoGraph {
    /// Creates an empty graph.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Interns a string, assigning ids in first-occurrence order.
    pub fn intern(&mut self, value: &str) -> u32 {
        if let Some(&id) = self.index.get(value) {
            return id;
        }
        let id = u32::try_from(self.strings.len()).expect("graph exceeds u32 ids");
        self.strings.push(value.to_string());
        self.index.insert(value.to_string(), id);
        id
    }

    /// Resolves an id.
    #[must_use]
    pub fn resolve(&self, id: u32) -> Option<&str> {
        self.strings.get(id as usize).map(String::as_str)
    }

    /// Adds a triple by ids.
    pub fn add_ids(&mut self, subject: u32, predicate: u32, object: u32) {
        self.triples.push(Triple {
            subject,
            predicate,
            object,
        });
    }

    /// Adds a triple by strings.
    pub fn add(&mut self, subject: &str, predicate: &str, object: &str) {
        let subject = self.intern(subject);
        let predicate = self.intern(predicate);
        let object = self.intern(object);
        self.add_ids(subject, predicate, object);
    }

    /// Triples in insertion order.
    #[must_use]
    pub fn triples(&self) -> &[Triple] {
        &self.triples
    }

    /// Interned strings in id order.
    #[must_use]
    pub fn strings(&self) -> &[String] {
        &self.strings
    }

    /// Triple count.
    #[must_use]
    pub fn len(&self) -> usize {
        self.triples.len()
    }

    /// Whether the graph has no triples.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.triples.is_empty()
    }

    /// Merges another graph, preserving this graph's insertion order.
    pub fn merge(&mut self, other: &SpoGraph) {
        for triple in other.triples() {
            let subject = other.resolve(triple.subject).unwrap_or_default();
            let predicate = other.resolve(triple.predicate).unwrap_or_default();
            let object = other.resolve(triple.object).unwrap_or_default();
            self.add(subject, predicate, object);
        }
    }

    /// Removes duplicate and dead triples (empty subject/predicate/object).
    ///
    /// Returns the number of removed triples.
    pub fn prune(&mut self) -> usize {
        let before = self.triples.len();
        let strings = &self.strings;
        let mut seen = HashSet::new();
        self.triples.retain(|triple| {
            let subject = strings.get(triple.subject as usize);
            let predicate = strings.get(triple.predicate as usize);
            let object = strings.get(triple.object as usize);
            subject.is_some_and(|value| !value.is_empty())
                && predicate.is_some_and(|value| !value.is_empty())
                && object.is_some_and(|value| !value.is_empty())
                && seen.insert((triple.subject, triple.predicate, triple.object))
        });
        before - self.triples.len()
    }

    /// Encodes the graph deterministically.
    #[must_use]
    pub fn encode(&self) -> Vec<u8> {
        let mut writer = BitWriter::new();
        writer.put_varint(self.strings.len() as u64);
        for value in &self.strings {
            writer.put_varint(value.len() as u64);
            writer.put_bytes(value.as_bytes());
        }
        writer.put_varint(self.triples.len() as u64);
        for triple in &self.triples {
            writer.put_varint(u64::from(triple.subject));
            writer.put_varint(u64::from(triple.predicate));
            writer.put_varint(u64::from(triple.object));
        }
        writer.finish()
    }

    /// Decodes a graph produced by [`SpoGraph::encode`].
    ///
    /// # Errors
    ///
    /// Returns an error for truncated, oversized or out-of-range data.
    pub fn decode(bytes: &[u8]) -> Result<Self> {
        let mut reader = BitReader::new(bytes);
        let string_count = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("string count too large".into()))?;
        let mut graph = Self::new();
        for _ in 0..string_count {
            let len = usize::try_from(reader.get_varint()?)
                .map_err(|_| HpError::InvalidData("string length too large".into()))?;
            let raw = reader.get_bytes(len)?;
            let value = String::from_utf8(raw)
                .map_err(|_| HpError::InvalidData("graph string is not UTF-8".into()))?;
            graph.intern(&value);
        }
        let triple_count = usize::try_from(reader.get_varint()?)
            .map_err(|_| HpError::InvalidData("triple count too large".into()))?;
        for _ in 0..triple_count {
            let subject = u32::try_from(reader.get_varint()?)
                .map_err(|_| HpError::InvalidData("subject id too large".into()))?;
            let predicate = u32::try_from(reader.get_varint()?)
                .map_err(|_| HpError::InvalidData("predicate id too large".into()))?;
            let object = u32::try_from(reader.get_varint()?)
                .map_err(|_| HpError::InvalidData("object id too large".into()))?;
            if subject as usize >= graph.strings.len()
                || predicate as usize >= graph.strings.len()
                || object as usize >= graph.strings.len()
            {
                return Err(HpError::InvalidData("graph id out of range".into()));
            }
            graph.add_ids(subject, predicate, object);
        }
        Ok(graph)
    }
}

/// Extracts an SPO graph from one article.
#[must_use]
pub fn extract(subject: &str, doc: &Wikitext) -> SpoGraph {
    let mut graph = SpoGraph::new();
    let subject_id = graph.intern(subject);
    for node in doc.nodes() {
        match &node.kind {
            NodeKind::Template { name, params } if is_infobox(name) => {
                for param in params {
                    let Some(key) = &param.key else { continue };
                    let value = clean_value(&param.value);
                    if value.is_empty() {
                        continue;
                    }
                    let predicate = graph.intern(key);
                    let object = graph.intern(&value);
                    graph.add_ids(subject_id, predicate, object);
                }
            }
            NodeKind::Link { target, .. } => {
                let target = clean_value(target);
                if !target.is_empty() {
                    let predicate = graph.intern("links");
                    let object = graph.intern(&target);
                    graph.add_ids(subject_id, predicate, object);
                }
            }
            _ => {}
        }
    }
    graph
}

/// Extracts a graph from a full MediaWiki XML dump buffer.
#[must_use]
pub fn extract_from_mediawiki(input: &[u8]) -> SpoGraph {
    if !is_mediawiki_xml(input) {
        return SpoGraph::new();
    }
    let tokens = tokenize(input);
    let mut graph = SpoGraph::new();
    let mut title = String::new();
    let mut mode = Mode::Idle;

    for token in tokens {
        let raw = token.raw(input);
        match token.kind {
            TokenKind::OpenTag => match tag_name(raw) {
                Some("title") => mode = Mode::Title,
                Some("text") => mode = Mode::Text,
                _ => {}
            },
            TokenKind::CloseTag => {
                if let Some("title" | "text") = tag_name(raw) {
                    mode = Mode::Idle;
                }
            }
            TokenKind::Text => match mode {
                Mode::Title => {
                    title = String::from_utf8_lossy(raw).trim().to_string();
                }
                Mode::Text => {
                    let text = String::from_utf8_lossy(raw);
                    let doc = Wikitext::parse(&text);
                    let page = extract(&title, &doc);
                    graph.merge(&page);
                }
                Mode::Idle => {}
            },
            _ => {}
        }
    }
    graph
}

fn is_infobox(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    lower == "infobox" || lower.starts_with("infobox ")
}

fn clean_value(value: &str) -> String {
    value
        .replace("[[", "")
        .replace("]]", "")
        .replace("{{", "")
        .replace("}}", "")
        .replace("'''", "")
        .replace("''", "")
        .trim()
        .to_string()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Mode {
    Idle,
    Title,
    Text,
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = "{{Infobox prize|year=2006|amount=500000|url=[https://example.org site]}}\nSee [[Hutter Prize|the contest]] and [[enwik9]].";

    #[test]
    fn extracts_infobox_and_links() {
        let doc = Wikitext::parse(SAMPLE);
        let graph = extract("Hutter Prize", &doc);
        assert_eq!(graph.strings()[0], "Hutter Prize");
        let triples: Vec<(String, String, String)> = graph
            .triples()
            .iter()
            .map(|triple| {
                (
                    graph.resolve(triple.subject).unwrap().to_string(),
                    graph.resolve(triple.predicate).unwrap().to_string(),
                    graph.resolve(triple.object).unwrap().to_string(),
                )
            })
            .collect();
        assert!(triples.contains(&("Hutter Prize".into(), "year".into(), "2006".into())));
        assert!(triples.contains(&("Hutter Prize".into(), "links".into(), "Hutter Prize".into())));
        assert!(triples.contains(&("Hutter Prize".into(), "links".into(), "enwik9".into())));
    }

    #[test]
    fn interning_is_insertion_ordered() {
        let mut graph = SpoGraph::new();
        assert_eq!(graph.intern("a"), 0);
        assert_eq!(graph.intern("b"), 1);
        assert_eq!(graph.intern("a"), 0);
        assert_eq!(graph.strings(), &["a".to_string(), "b".to_string()]);
    }

    #[test]
    fn graph_roundtrips() {
        let doc = Wikitext::parse(SAMPLE);
        let graph = extract("Hutter Prize", &doc);
        let bytes = graph.encode();
        let decoded = SpoGraph::decode(&bytes).unwrap();
        assert_eq!(decoded, graph);
    }

    #[test]
    fn rejects_out_of_range_ids() {
        let mut writer = BitWriter::new();
        writer.put_varint(1);
        writer.put_varint(1);
        writer.put_bytes(b"x");
        writer.put_varint(1);
        writer.put_varint(0);
        writer.put_varint(0);
        writer.put_varint(9);
        let bytes = writer.finish();
        assert!(matches!(
            SpoGraph::decode(&bytes),
            Err(HpError::InvalidData(_))
        ));
    }

    #[test]
    fn prunes_dead_and_duplicate_triples() {
        let mut graph = SpoGraph::new();
        graph.add("s", "p", "o");
        graph.add("s", "p", "o");
        graph.add("", "p", "o");
        graph.add("s", "", "o");
        graph.add("s", "p", "");
        assert_eq!(graph.len(), 5);
        assert_eq!(graph.prune(), 4);
        assert_eq!(graph.len(), 1);
    }

    #[test]
    fn extracts_from_mediawiki_xml() {
        let xml = br#"<?xml version="1.0"?><mediawiki><page><title>Test</title><revision><text>{{Infobox person|born=2000}}</text></revision></page></mediawiki>"#;
        let graph = extract_from_mediawiki(xml);
        assert_eq!(graph.len(), 1);
        let triple = graph.triples()[0];
        assert_eq!(graph.resolve(triple.subject), Some("Test"));
        assert_eq!(graph.resolve(triple.predicate), Some("born"));
        assert_eq!(graph.resolve(triple.object), Some("2000"));
    }
}
