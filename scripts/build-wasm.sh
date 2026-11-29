#!/bin/sh
# Builds the compiler for WebAssembly and puts it where packages/flair/src/compiler.ts
# loads it. Cargo reads RUSTFLAGS from the environment, so a custom sysroot works too.
set -eu
cd "$(dirname "$0")/.."
cargo build --release --target wasm32-unknown-unknown -p flair
cp target/wasm32-unknown-unknown/release/flair.wasm packages/flair/compiler.wasm
