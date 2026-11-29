//! The Flair compiler: a pure function library. `analyze` reads one file.
//! See spec/SPEC.md sections 4 to 7.

mod analyze;
mod css;
mod hash;
mod model;
mod sfc;
mod tokens;
mod tree;

pub use analyze::analyze;
pub use model::*;
