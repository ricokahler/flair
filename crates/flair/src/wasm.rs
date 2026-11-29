//! The WebAssembly interface: four C ABI functions over UTF-8 JSON, with no
//! bindings generator. packages/flair/src/compiler.ts is its only caller.
//!
//! - `alloc(len)` returns a buffer of `len` bytes for the caller to write
//!   its input into.
//! - `analyze(ptr, len)` reads `{"path": "...", "source": "..."}` and returns
//!   an `Analysis`.
//! - `link(ptr, len)` reads `{"analyses": [...], "options": {...}}` and
//!   returns an `Output`.
//! - Both free their input and return their output's pointer in the high 32
//!   bits of a u64 and its length in the low 32. Input that does not parse,
//!   or that `link` cannot link, returns `{"error": "..."}` instead.
//! - `free(ptr, len)` releases an output once the caller has read it.

use serde::{Deserialize, Serialize, de::DeserializeOwned};

use crate::{Analysis, Options};

#[derive(Deserialize)]
struct Analyze {
    path: String,
    source: String,
}

#[derive(Deserialize)]
struct Link {
    analyses: Vec<Analysis>,
    #[serde(default)]
    options: Options,
}

#[derive(Serialize)]
struct Error {
    error: String,
}

#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; len].into_boxed_slice()).cast()
}

/// # Safety
/// `ptr` and `len` describe a buffer from `alloc` or an output, freed once.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn free(ptr: *mut u8, len: usize) {
    drop(unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) });
}

/// # Safety
/// `ptr` and `len` describe a buffer from `alloc`, which this frees.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn analyze(ptr: *mut u8, len: usize) -> u64 {
    unsafe {
        call(ptr, len, |input: Analyze| {
            Ok(crate::analyze(&input.path, &input.source))
        })
    }
}

/// # Safety
/// `ptr` and `len` describe a buffer from `alloc`, which this frees.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn link(ptr: *mut u8, len: usize) -> u64 {
    unsafe {
        call(ptr, len, |input: Link| {
            crate::link(&input.analyses, &input.options)
        })
    }
}

unsafe fn call<I: DeserializeOwned, O: Serialize>(
    ptr: *mut u8,
    len: usize,
    run: impl FnOnce(I) -> Result<O, String>,
) -> u64 {
    let input = unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) };
    let result = serde_json::from_slice(&input)
        .map_err(|error| error.to_string())
        .and_then(run);
    let output = match result {
        Ok(output) => serde_json::to_vec(&output),
        Err(error) => serde_json::to_vec(&Error { error }),
    };
    drop(input);
    let output = output.unwrap_or_default().into_boxed_slice();
    let len = output.len() as u64;
    (Box::into_raw(output).cast::<u8>() as usize as u64) << 32 | len
}
