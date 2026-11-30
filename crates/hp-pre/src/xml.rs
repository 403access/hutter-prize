//! Streaming XML/MediaWiki lexer (task 01-01).
//!
//! Tokens are zero-copy spans into the input. Concatenating every token's raw
//! bytes reproduces the input exactly, including malformed tails, which keeps
//! the later canonical / patch stage byte-exact.

/// Token classification.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TokenKind {
    /// `<?xml ...?>` or another declaration.
    Declaration,
    /// `<?pi ...?>`.
    ProcessingInstruction,
    /// `<tag ...>`.
    OpenTag,
    /// `</tag>`.
    CloseTag,
    /// `<tag ... />`.
    EmptyTag,
    /// Character data.
    Text,
    /// `<!-- ... -->`.
    Comment,
    /// `<![CDATA[ ... ]]>`.
    CData,
}

impl TokenKind {
    /// Stable byte used by the channel meta stream.
    #[must_use]
    pub const fn code(self) -> u8 {
        match self {
            Self::Declaration => 0,
            Self::ProcessingInstruction => 1,
            Self::OpenTag => 2,
            Self::CloseTag => 3,
            Self::EmptyTag => 4,
            Self::Text => 5,
            Self::Comment => 6,
            Self::CData => 7,
        }
    }

    /// Decodes a meta-stream byte.
    #[must_use]
    pub const fn from_code(code: u8) -> Option<Self> {
        match code {
            0 => Some(Self::Declaration),
            1 => Some(Self::ProcessingInstruction),
            2 => Some(Self::OpenTag),
            3 => Some(Self::CloseTag),
            4 => Some(Self::EmptyTag),
            5 => Some(Self::Text),
            6 => Some(Self::Comment),
            7 => Some(Self::CData),
            _ => None,
        }
    }

    /// Whether the token belongs to the markup channel.
    #[must_use]
    pub const fn is_markup(self) -> bool {
        !matches!(self, Self::Text)
    }
}

/// A token span.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct XmlToken {
    /// Token kind.
    pub kind: TokenKind,
    /// Start byte.
    pub start: usize,
    /// End byte (exclusive).
    pub end: usize,
}

impl XmlToken {
    /// Raw bytes for this token.
    #[must_use]
    pub fn raw<'a>(&self, input: &'a [u8]) -> &'a [u8] {
        &input[self.start..self.end]
    }

    /// Length in bytes.
    #[must_use]
    pub const fn len(&self) -> usize {
        self.end - self.start
    }

    /// Whether the token is empty.
    #[must_use]
    pub const fn is_empty(&self) -> bool {
        self.start == self.end
    }
}

/// A pull lexer over a byte slice.
#[derive(Debug, Clone)]
pub struct XmlLexer<'a> {
    input: &'a [u8],
    pos: usize,
}

impl<'a> XmlLexer<'a> {
    /// Creates a lexer.
    #[must_use]
    pub const fn new(input: &'a [u8]) -> Self {
        Self { input, pos: 0 }
    }

    /// Current byte position.
    #[must_use]
    pub const fn position(&self) -> usize {
        self.pos
    }

    /// Returns the next token, or `None` at end of input.
    pub fn next_token(&mut self) -> Option<XmlToken> {
        if self.pos >= self.input.len() {
            return None;
        }
        let start = self.pos;
        let (kind, end) = if self.input[start] == b'<' {
            self.lex_markup(start)
        } else {
            (
                TokenKind::Text,
                self.find_byte(start, b'<').unwrap_or(self.input.len()),
            )
        };
        self.pos = end;
        Some(XmlToken { kind, start, end })
    }

    fn lex_markup(&self, start: usize) -> (TokenKind, usize) {
        let rest = &self.input[start..];
        if rest.starts_with(b"<!--") {
            return (
                TokenKind::Comment,
                self.find_subslice(start + 4, b"-->")
                    .map_or(self.input.len(), |index| index + 3),
            );
        }
        if rest.starts_with(b"<![CDATA[") {
            return (
                TokenKind::CData,
                self.find_subslice(start + 9, b"]]>")
                    .map_or(self.input.len(), |index| index + 3),
            );
        }
        if rest.starts_with(b"<?") {
            let kind = if rest.starts_with(b"<?xml") {
                TokenKind::Declaration
            } else {
                TokenKind::ProcessingInstruction
            };
            return (
                kind,
                self.find_subslice(start + 2, b"?>")
                    .map_or(self.input.len(), |index| index + 2),
            );
        }
        if rest.starts_with(b"<!") {
            return (
                TokenKind::Declaration,
                self.find_tag_end(start + 2).unwrap_or(self.input.len()),
            );
        }

        let kind = if rest.starts_with(b"</") {
            TokenKind::CloseTag
        } else {
            TokenKind::OpenTag
        };
        let Some(end) = self.find_tag_end(start + 1) else {
            // Malformed tail: keep every byte in the text channel.
            return (TokenKind::Text, self.input.len());
        };
        let is_empty = self.input[end - 2..end] == *b"/>";
        if kind == TokenKind::OpenTag && is_empty {
            (TokenKind::EmptyTag, end)
        } else {
            (kind, end)
        }
    }

    fn find_byte(&self, from: usize, needle: u8) -> Option<usize> {
        self.input[from..]
            .iter()
            .position(|&byte| byte == needle)
            .map(|offset| from + offset)
    }

    fn find_subslice(&self, from: usize, needle: &[u8]) -> Option<usize> {
        if from >= self.input.len() {
            return None;
        }
        self.input[from..]
            .windows(needle.len())
            .position(|window| window == needle)
            .map(|offset| from + offset)
    }

    fn find_tag_end(&self, from: usize) -> Option<usize> {
        let mut quote = None;
        let mut index = from;
        while index < self.input.len() {
            let byte = self.input[index];
            match quote {
                Some(active) => {
                    if byte == active {
                        quote = None;
                    }
                }
                None => match byte {
                    b'"' | b'\'' => quote = Some(byte),
                    b'>' => return Some(index + 1),
                    _ => {}
                },
            }
            index += 1;
        }
        None
    }
}

/// Tokenizes an entire buffer.
#[must_use]
pub fn tokenize(input: &[u8]) -> Vec<XmlToken> {
    let mut lexer = XmlLexer::new(input);
    let mut tokens = Vec::new();
    while let Some(token) = lexer.next_token() {
        tokens.push(token);
    }
    tokens
}

/// Extracts the local tag name from an open/close/empty token.
#[must_use]
pub fn tag_name(raw: &[u8]) -> Option<&str> {
    let mut index = 0;
    if raw.get(index) != Some(&b'<') {
        return None;
    }
    index += 1;
    if raw.get(index) == Some(&b'/') {
        index += 1;
    }
    let start = index;
    while let Some(&byte) = raw.get(index) {
        if byte.is_ascii_whitespace() || byte == b'/' || byte == b'>' {
            break;
        }
        index += 1;
    }
    if index == start {
        return None;
    }
    std::str::from_utf8(&raw[start..index]).ok()
}

/// Detects a MediaWiki XML dump without loading the whole file.
#[must_use]
pub fn is_mediawiki_xml(input: &[u8]) -> bool {
    let head = &input[..input.len().min(4096)];
    head.starts_with(b"<?xml") || head.windows(10).any(|window| window == b"<mediawiki")
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &[u8] = br#"<?xml version="1.0"?>
<mediawiki xmlns="http://www.mediawiki.org/xml/export-0.10/">
  <page>
    <title>Hutter Prize</title>
    <revision>
      <id>42</id>
      <text xml:space="preserve">The '''Hutter Prize''' is a prize.
== Rules ==
See [[Hutter Prize|the contest]].
</text>
    </revision>
  </page>
</mediawiki>"#;

    #[test]
    fn tokens_cover_input_exactly() {
        let tokens = tokenize(SAMPLE);
        let mut rebuilt = Vec::new();
        for token in &tokens {
            rebuilt.extend_from_slice(token.raw(SAMPLE));
        }
        assert_eq!(rebuilt, SAMPLE);
    }

    #[test]
    fn classifies_mediawiki_tokens() {
        let tokens = tokenize(SAMPLE);
        assert_eq!(tokens[0].kind, TokenKind::Declaration);
        let names: Vec<&str> = tokens
            .iter()
            .filter(|token| token.kind == TokenKind::OpenTag)
            .filter_map(|token| tag_name(token.raw(SAMPLE)))
            .collect();
        assert!(names.contains(&"mediawiki"));
        assert!(names.contains(&"page"));
        assert!(names.contains(&"title"));
        assert!(names.contains(&"text"));
        assert!(is_mediawiki_xml(SAMPLE));
    }

    #[test]
    fn handles_comments_cdata_and_quotes() {
        let input = br#"<a title="x > y"><!-- c > d --><b/><![CDATA[<raw>]]><c d='>'/></a>"#;
        let tokens = tokenize(input);
        let kinds: Vec<TokenKind> = tokens.iter().map(|token| token.kind).collect();
        assert_eq!(
            kinds,
            [
                TokenKind::OpenTag,
                TokenKind::Comment,
                TokenKind::EmptyTag,
                TokenKind::CData,
                TokenKind::EmptyTag,
                TokenKind::CloseTag,
            ]
        );
        let mut rebuilt = Vec::new();
        for token in &tokens {
            rebuilt.extend_from_slice(token.raw(input));
        }
        assert_eq!(rebuilt, input);
    }

    #[test]
    fn malformed_tail_stays_in_text_channel() {
        let input = b"abc<unterminated";
        let tokens = tokenize(input);
        assert_eq!(tokens.len(), 2);
        assert_eq!(tokens[0].kind, TokenKind::Text);
        assert_eq!(tokens[1].kind, TokenKind::Text);
        assert_eq!(tokens[1].raw(input), b"<unterminated");
    }

    #[test]
    fn tag_name_parser() {
        assert_eq!(tag_name(b"<page>"), Some("page"));
        assert_eq!(tag_name(b"</page>"), Some("page"));
        assert_eq!(tag_name(b"<text xml:space=\"preserve\">"), Some("text"));
        assert_eq!(tag_name(b"<br/>"), Some("br"));
        assert_eq!(tag_name(b"<>"), None);
    }
}
