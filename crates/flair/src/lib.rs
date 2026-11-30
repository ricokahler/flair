//! The Flair compiler: a pure function library. `analyze` reads one file,
//! `link` puts the project together. See spec/SPEC.md sections 4 to 7.

mod analyze;
mod calls;
mod check;
mod colors;
mod css;
mod hash;
mod link;
mod model;
mod order;
mod resolve;
mod sfc;
mod source;
mod tokens;
mod tree;
#[cfg(target_arch = "wasm32")]
mod wasm;

pub use analyze::analyze;
pub use link::link;
pub use model::*;
