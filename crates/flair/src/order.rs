//! The order files are emitted in (SPEC 6.4).

/// Files by index, in ascending path order. `imports[f]` lists the files `f`
/// imports in source order, and `lib[f]` says whether `f` is a library source.
///
/// Like module evaluation: a depth-first walk from the roots (files nothing
/// imports), then from any file still unvisited, emitting a file after the
/// files it imports. Library sources go first.
pub fn order(imports: &[Vec<usize>], lib: &[bool]) -> Vec<usize> {
    let mut imported = vec![false; imports.len()];
    for &file in imports.iter().flatten() {
        imported[file] = true;
    }
    let (all, imported) = (0..imports.len(), &imported);
    let starts = |libs: bool| {
        let roots = all.clone().filter(move |&f| lib[f] == libs && !imported[f]);
        roots.chain(all.clone().filter(move |&f| lib[f] == libs))
    };
    let mut seen = vec![false; imports.len()];
    let mut out = Vec::with_capacity(imports.len());
    for start in starts(true).chain(starts(false)) {
        if std::mem::replace(&mut seen[start], true) {
            continue;
        }
        // A stack instead of recursion: long import chains must not exhaust
        // the small wasm stack.
        let mut stack = vec![(start, 0)];
        while let Some((file, next)) = stack.last_mut() {
            match imports[*file].get(*next) {
                Some(&import) => {
                    *next += 1;
                    if !std::mem::replace(&mut seen[import], true) {
                        stack.push((import, 0));
                    }
                }
                None => {
                    out.push(*file);
                    stack.pop();
                }
            }
        }
    }
    out
}
