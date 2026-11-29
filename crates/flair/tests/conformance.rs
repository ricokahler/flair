//! SPEC 6.6: every program in spec/fixtures compiles to its expected.css,
//! compared after the canonical class renaming of spec/fixtures/README.md.

use std::{fs, path::Path};

use flair::{Options, analyze, link};

#[test]
fn every_fixture_compiles_to_its_expected_stylesheet() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../spec/fixtures");
    let mut fixtures: Vec<_> = fs::read_dir(&root)
        .into_iter()
        .flatten()
        .flatten()
        .map(|entry| entry.path())
        .filter(|path| path.is_dir())
        .collect();
    fixtures.sort();
    for fixture in fixtures {
        let name = fixture.file_name().unwrap().to_string_lossy().into_owned();
        let analyses: Vec<_> = fs::read_dir(&fixture)
            .unwrap()
            .flatten()
            .map(|entry| entry.file_name().to_string_lossy().into_owned())
            .filter(|file| file.ends_with(".ts"))
            .map(|file| analyze(&file, &fs::read_to_string(fixture.join(&file)).unwrap()))
            .collect();
        let output = link(&analyses, &Options::default()).unwrap();
        assert_eq!(
            output.diagnostics,
            [],
            "fixture {name} has diagnostics (SPEC 6.6)"
        );
        let expected = fs::read_to_string(fixture.join("expected.css")).unwrap();
        assert_eq!(
            canonical(&output.css),
            expected,
            "fixture {name} (SPEC 6.6)"
        );
    }
}

/// Renames each class (`.f`, eight base-36 digits, an optional `-N`, not
/// followed by a name character) to `c0`, `c1`, ... in order of first appearance.
fn canonical(stylesheet: &str) -> String {
    let bytes = stylesheet.as_bytes();
    let name_char = |b: &u8| b.is_ascii_alphanumeric() || *b == b'_' || *b == b'-';
    let mut names: Vec<&str> = Vec::new();
    let (mut out, mut copied, mut at) = (String::new(), 0, 0);
    while at < bytes.len() {
        let digits = bytes.get(at + 2..at + 10);
        let class = bytes[at] == b'.'
            && bytes.get(at + 1) == Some(&b'f')
            && digits.is_some_and(|d| {
                d.iter()
                    .all(|b| b.is_ascii_digit() || b.is_ascii_lowercase())
            });
        if class {
            let mut end = at + 10;
            if bytes.get(end) == Some(&b'-') && bytes.get(end + 1).is_some_and(u8::is_ascii_digit) {
                end += 1;
                while bytes.get(end).is_some_and(u8::is_ascii_digit) {
                    end += 1;
                }
            }
            if !bytes.get(end).is_some_and(name_char) {
                let name = &stylesheet[at + 1..end];
                let index = names.iter().position(|n| *n == name).unwrap_or_else(|| {
                    names.push(name);
                    names.len() - 1
                });
                out.push_str(&stylesheet[copied..at]);
                out.push_str(&format!(".c{index}"));
                (copied, at) = (end, end);
                continue;
            }
        }
        at += 1;
    }
    out.push_str(&stylesheet[copied..]);
    out
}
