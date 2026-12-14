// The compiler in crates/flair, built to compiler.wasm by
// scripts/build-wasm.sh, as two typed functions. In Node it loads that file
// on first use; anywhere else, call `load` with its bytes first. The types
// mirror crates/flair/src/model.rs field for field.

export { format, summary } from './report.js';

/** offset counts UTF-8 bytes from the start of the file. */
export type Position = { offset: number; line: number; column: number };
export type Span = { start: Position; end: Position };

/**
 * This file's `themes[i]`, an export of another module (`default`, `*`), or
 * something that is not a theme.
 */
export type Origin =
  { theme: number } | { import: { from: string; name: string } } | 'other';

export type Token = {
  path: string;
  variable: string;
  value: string;
  /** The paths its `{path}` references name. */
  references?: string[];
  span: Span;
};
/** `colorScheme` becomes `color-scheme`, not a token (SPEC 2.1). */
export type Theme = { colorScheme?: string; tokens: Token[]; span: Span };
export type Layer = {
  /** Empty when the call names it with anything but a valid literal. */
  name: string;
  theme: Origin;
  colorScheme?: string;
  overrides: Token[];
  /** Empty objects in the overrides, like `color: {}`. */
  groups?: Group[];
  /** Token references written as override values. */
  references?: Reference[];
  /** What is wrong with the arguments, reported by `link` for a theme. */
  diagnostics?: Diagnostic[];
  span: Span;
};
export type Group = { path: string; span: Span };
/** A block has a class; global CSS does not. */
export type Rule = { class?: string; text: string; span: Span };
export type Reference = { theme: Origin; path: string; span: Span };
/** `module` is which of the file's modules declares it (SPEC 6.2). */
export type Binding = { name: string; origin: Origin; module: number };
/** The text color and background of one rule; `contrast` from a rule comment. */
export type Pair = {
  color: string;
  background: string;
  contrast?: number;
  span: Span;
};
export type Literal = { text: string; span: Span; module: number };

export type Code =
  | 'F000'
  | 'F001'
  | 'F002'
  | 'F003'
  | 'F004'
  | 'F005'
  | 'F006'
  | 'F007'
  | 'F008'
  | 'F009'
  | 'F010'
  | 'F011'
  | 'F012'
  | 'F101'
  | 'F201';
/** Replace bytes `start..end` of the diagnostic's file with `text`. */
export type Fix = { start: number; end: number; text: string };
export type Diagnostic = {
  code: Code;
  severity: 'error';
  path: string;
  start: Position;
  end: Position;
  message: string;
  help?: string;
  fix?: Fix;
};

export type Analysis = {
  path: string;
  imports: string[];
  themes: Theme[];
  layers: Layer[];
  rules: Rule[];
  references: Reference[];
  bindings: Binding[];
  exports: Binding[];
  pairs: Pair[];
  literals: Literal[];
  diagnostics: Diagnostic[];
  code: string;
};

export type Options = {
  cascadeLayer?: string;
  /** The minimum contrast ratio for F201. 4.5 when left out. */
  contrast?: number | 'off';
  libs?: string[];
  /** `compilerOptions.paths`, resolved against `baseUrl`. Ties go to the first. */
  paths?: Record<string, string[]>;
  /** `compilerOptions.baseUrl`, relative to the project root. */
  baseUrl?: string;
};

export type TokenSummary = {
  path: string;
  variable: string;
  value: string;
  derived: boolean;
};
export type LayerSummary = {
  name: string;
  colorScheme?: string;
  overrides: TokenSummary[];
  affected: string[];
};
export type Manifest = {
  tokens: TokenSummary[];
  layers: LayerSummary[];
  files: number;
  blocks: number;
  pairs: number;
  unverified: number;
};
export type Output = {
  css: string;
  diagnostics: Diagnostic[];
  manifest: Manifest;
};

type Exports = {
  memory: WebAssembly.Memory;
  alloc(len: number): number;
  free(ptr: number, len: number): void;
  analyze(ptr: number, len: number): bigint;
  link(ptr: number, len: number): bigint;
};

// Typed here so that the package needs no Node types.
type NodeGlobal = {
  process?: {
    getBuiltinModule?(id: 'node:fs'): {
      readFileSync(path: URL): Uint8Array<ArrayBuffer>;
    };
  };
};

let wasm: Exports | undefined;

/** Instantiates the compiler from the bytes of compiler.wasm. */
export const load = (bytes: BufferSource) => {
  const module = new WebAssembly.Module(bytes);
  wasm = new WebAssembly.Instance(module).exports as unknown as Exports;
};

const instance = (): Exports => {
  if (!wasm) {
    const fs = (globalThis as NodeGlobal).process?.getBuiltinModule?.(
      'node:fs',
    );
    if (!fs) {
      throw new Error(
        'flair: outside Node, call load() with the bytes of compiler.wasm first.',
      );
    }
    load(fs.readFileSync(new URL('../compiler.wasm', import.meta.url)));
  }
  return wasm!;
};

// See crates/flair/src/wasm.rs for the calling convention. WebAssembly
// returns signed integers, and a pointer past 2 GiB must stay positive.
const call = (name: 'analyze' | 'link', input: unknown) => {
  const exports = instance();
  const bytes = new TextEncoder().encode(JSON.stringify(input));
  const ptr = exports.alloc(bytes.length) >>> 0;
  new Uint8Array(exports.memory.buffer, ptr, bytes.length).set(bytes);
  const result = BigInt.asUintN(64, exports[name](ptr, bytes.length));
  const [out, len] = [Number(result >> 32n), Number(result & 0xffffffffn)];
  const json = new TextDecoder().decode(
    new Uint8Array(exports.memory.buffer, out, len),
  );
  exports.free(out, len);
  const value = JSON.parse(json);
  if ('error' in value) throw new Error(`flair: ${value.error}`);
  return value;
};

/** One file's themes, layers, blocks, imports and rewrite (SPEC 6.1). */
export const analyze = (path: string, source: string): Analysis =>
  call('analyze', { path, source });

/** The stylesheet, the diagnostics and the manifest of a project (SPEC 6.1). */
export const link = (
  analyses: readonly Analysis[],
  options: Options = {},
): Output => call('link', { analyses, options });
