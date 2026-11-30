//! Wikitext AST builder (task 01-02).
//!
//! The parser is span-preserving: every node points back into the source, and
//! concatenating node spans reproduces the input exactly. This lets the
//! structured pipeline use the AST for analysis while the exact bytes remain
//! available for reconstruction.

/// A template parameter.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Param {
    /// Optional `key=` (positional parameters have `None`).
    pub key: Option<String>,
    /// Parameter value.
    pub value: String,
}

/// Typed wikitext node.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum NodeKind {
    /// Plain text.
    Text,
    /// `== Heading ==`.
    Heading { level: u8, title: String },
    /// `[[Target|Label]]`.
    Link {
        target: String,
        label: Option<String>,
    },
    /// `{{Infobox|...}}`.
    Template { name: String, params: Vec<Param> },
    /// A table line (`{|`, `|}`, `|-`, `|`, `!`).
    Table { row: String },
    /// A list item (`*`, `#`, `;`, `:`).
    ListItem { marker: char, content: String },
}

/// A node with a byte span into the original source.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Node {
    /// Parsed kind.
    pub kind: NodeKind,
    /// Start byte (inclusive).
    pub start: usize,
    /// End byte (exclusive).
    pub end: usize,
}

/// A parsed wikitext document.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Wikitext {
    source: String,
    nodes: Vec<Node>,
}

impl Wikitext {
    /// Parses `source` into a span-preserving AST.
    #[must_use]
    pub fn parse(source: &str) -> Self {
        let bytes = source.as_bytes();
        let mut nodes = Vec::new();
        let mut index = 0;

        while index < bytes.len() {
            let line_start = index == 0 || bytes[index - 1] == b'\n';
            if line_start {
                let end = line_end(bytes, index);
                let line = &source[index..end];
                if let Some((level, title)) = parse_heading(line) {
                    nodes.push(Node {
                        kind: NodeKind::Heading { level, title },
                        start: index,
                        end,
                    });
                    index = end;
                    continue;
                }
                let trimmed = line.trim_end_matches(['\r', '\n']);
                if trimmed.starts_with("{|")
                    || trimmed.starts_with("|}")
                    || trimmed.starts_with("|-")
                    || trimmed.starts_with('|')
                    || trimmed.starts_with('!')
                {
                    nodes.push(Node {
                        kind: NodeKind::Table {
                            row: trimmed.to_string(),
                        },
                        start: index,
                        end,
                    });
                    index = end;
                    continue;
                }
                if let Some(marker) = trimmed
                    .chars()
                    .next()
                    .filter(|c| matches!(c, '*' | '#' | ';' | ':'))
                {
                    nodes.push(Node {
                        kind: NodeKind::ListItem {
                            marker,
                            content: trimmed[marker.len_utf8()..].trim().to_string(),
                        },
                        start: index,
                        end,
                    });
                    index = end;
                    continue;
                }
            }

            if bytes[index..].starts_with(b"[[") {
                if let Some(end) = find_matching(bytes, index, b"[[", b"]]") {
                    let raw = &source[index..end];
                    let (target, label) = parse_link(raw);
                    nodes.push(Node {
                        kind: NodeKind::Link { target, label },
                        start: index,
                        end,
                    });
                    index = end;
                    continue;
                }
            }
            if bytes[index..].starts_with(b"{{") {
                if let Some(end) = find_matching(bytes, index, b"{{", b"}}") {
                    let raw = &source[index..end];
                    let (name, params) = parse_template(raw);
                    nodes.push(Node {
                        kind: NodeKind::Template { name, params },
                        start: index,
                        end,
                    });
                    index = end;
                    continue;
                }
            }

            let mut next = index + 1;
            while next < bytes.len() {
                if bytes[next] == b'\n' {
                    next += 1;
                    break;
                }
                if (bytes[next] == b'[' && bytes[next..].starts_with(b"[["))
                    || (bytes[next] == b'{' && bytes[next..].starts_with(b"{{"))
                {
                    break;
                }
                next += 1;
            }
            nodes.push(Node {
                kind: NodeKind::Text,
                start: index,
                end: next,
            });
            index = next;
        }

        Self {
            source: source.to_string(),
            nodes,
        }
    }

    /// Original source.
    #[must_use]
    pub fn source(&self) -> &str {
        &self.source
    }

    /// Parsed nodes in source order.
    #[must_use]
    pub fn nodes(&self) -> &[Node] {
        &self.nodes
    }

    /// Rebuilds the exact source from node spans.
    #[must_use]
    pub fn render(&self) -> String {
        let mut out = String::with_capacity(self.source.len());
        for node in &self.nodes {
            out.push_str(&self.source[node.start..node.end]);
        }
        out
    }
}

fn line_end(bytes: &[u8], start: usize) -> usize {
    bytes[start..]
        .iter()
        .position(|&byte| byte == b'\n')
        .map_or(bytes.len(), |offset| start + offset + 1)
}

fn parse_heading(line: &str) -> Option<(u8, String)> {
    let trimmed = line.trim_end_matches(['\r', '\n']);
    let leading = trimmed.bytes().take_while(|&byte| byte == b'=').count();
    let trailing = trimmed
        .bytes()
        .rev()
        .take_while(|&byte| byte == b'=')
        .count();
    if leading == 0 || trailing == 0 || leading != trailing || trimmed.len() < leading * 2 {
        return None;
    }
    let level = u8::try_from(leading.min(6)).ok()?;
    let title = trimmed[leading..trimmed.len() - trailing]
        .trim()
        .to_string();
    Some((level, title))
}

fn find_matching(bytes: &[u8], start: usize, open: &[u8], close: &[u8]) -> Option<usize> {
    let mut depth = 0_u32;
    let mut index = start;
    while index + close.len() <= bytes.len() {
        if bytes[index..].starts_with(open) {
            depth += 1;
            index += open.len();
        } else if bytes[index..].starts_with(close) {
            depth = depth.saturating_sub(1);
            index += close.len();
            if depth == 0 {
                return Some(index);
            }
        } else {
            index += 1;
        }
    }
    None
}

fn parse_link(raw: &str) -> (String, Option<String>) {
    let inner = raw
        .strip_prefix("[[")
        .and_then(|value| value.strip_suffix("]]"))
        .unwrap_or(raw);
    match inner.split_once('|') {
        Some((target, label)) => (target.trim().to_string(), Some(label.trim().to_string())),
        None => (inner.trim().to_string(), None),
    }
}

fn parse_template(raw: &str) -> (String, Vec<Param>) {
    let inner = raw
        .strip_prefix("{{")
        .and_then(|value| value.strip_suffix("}}"))
        .unwrap_or(raw);
    let parts = split_top_level(inner, '|');
    let mut iter = parts.into_iter();
    let name = iter.next().unwrap_or_default().trim().to_string();
    let params = iter
        .map(|part| match split_top_level_once(part, '=') {
            Some((key, value)) => Param {
                key: Some(key.trim().to_string()),
                value: value.trim().to_string(),
            },
            None => Param {
                key: None,
                value: part.trim().to_string(),
            },
        })
        .collect();
    (name, params)
}

fn split_top_level(input: &str, delimiter: char) -> Vec<&str> {
    let bytes = input.as_bytes();
    let delimiter = delimiter as u8;
    let mut parts = Vec::new();
    let mut start = 0;
    let mut index = 0;
    let mut brace_depth = 0_u32;
    let mut link_depth = 0_u32;
    while index < bytes.len() {
        if bytes[index..].starts_with(b"{{") {
            brace_depth += 1;
            index += 2;
        } else if bytes[index..].starts_with(b"}}") {
            brace_depth = brace_depth.saturating_sub(1);
            index += 2;
        } else if bytes[index..].starts_with(b"[[") {
            link_depth += 1;
            index += 2;
        } else if bytes[index..].starts_with(b"]]") {
            link_depth = link_depth.saturating_sub(1);
            index += 2;
        } else if bytes[index] == delimiter && brace_depth == 0 && link_depth == 0 {
            parts.push(&input[start..index]);
            index += 1;
            start = index;
        } else {
            index += 1;
        }
    }
    parts.push(&input[start..]);
    parts
}

fn split_top_level_once(input: &str, delimiter: char) -> Option<(&str, &str)> {
    let parts = split_top_level(input, delimiter);
    if parts.len() < 2 {
        None
    } else {
        let first = parts[0];
        let offset = first.len();
        let (_, rest) = input.split_at(offset);
        Some((first, rest.strip_prefix(delimiter)?))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = "Lead text.\n== Rules ==\nThe [[Hutter Prize|contest]] is run by {{Infobox prize|year=2006|amount=500000}}.\n* first item\n* second item\n{| class=\"wikitable\"\n|-\n! Header\n|}\n";

    #[test]
    fn renders_exactly() {
        let doc = Wikitext::parse(SAMPLE);
        assert_eq!(doc.render(), SAMPLE);
    }

    #[test]
    fn recognizes_structural_nodes() {
        let doc = Wikitext::parse(SAMPLE);
        assert!(doc.nodes.iter().any(|node| matches!(
            node.kind,
            NodeKind::Heading { level: 2, ref title } if title == "Rules"
        )));
        assert!(doc.nodes.iter().any(|node| matches!(
            node.kind,
            NodeKind::Link { ref target, label: Some(ref label) } if target == "Hutter Prize" && label == "contest"
        )));
        assert!(doc.nodes.iter().any(|node| matches!(
            node.kind,
            NodeKind::Template { ref name, ref params } if name == "Infobox prize"
                && params.iter().any(|param| param.key.as_deref() == Some("year") && param.value == "2006")
        )));
        assert_eq!(
            doc.nodes
                .iter()
                .filter(|node| matches!(node.kind, NodeKind::ListItem { .. }))
                .count(),
            2
        );
        assert!(
            doc.nodes
                .iter()
                .any(|node| matches!(node.kind, NodeKind::Table { .. }))
        );
    }

    #[test]
    fn nested_templates_keep_pipes() {
        let source = "{{outer|a={{inner|x|y}}|b=2}}";
        let doc = Wikitext::parse(source);
        assert_eq!(doc.render(), source);
        let NodeKind::Template { params, .. } = &doc.nodes[0].kind else {
            panic!("expected template");
        };
        assert_eq!(params.len(), 2);
        assert_eq!(params[0].key.as_deref(), Some("a"));
        assert_eq!(params[0].value, "{{inner|x|y}}");
    }

    #[test]
    fn malformed_markup_stays_text() {
        let source = "before [[unterminated";
        let doc = Wikitext::parse(source);
        assert_eq!(doc.render(), source);
        assert!(matches!(doc.nodes[0].kind, NodeKind::Text));
    }

    #[test]
    fn unicode_spans_are_valid() {
        let source = "Grüße [[Hütter Preis|Preis]] — {{Infobox|land=Österreich}}";
        let doc = Wikitext::parse(source);
        assert_eq!(doc.render(), source);
    }
}
