/**
 * Renames every class in a stylesheet to `c0`, `c1`, ... in order of first
 * appearance, so that the runtime's class names and the compiler's compare
 * equal (SPEC 6.6). A class is `.f`, eight base-36 digits and an optional
 * `-N` counter, not followed by a name character. Layer names are kept.
 * spec/fixtures/README.md states the same rule for other implementations.
 */
export const canonical = (stylesheet: string) => {
  const names = new Map<string, string>();
  return stylesheet.replace(
    /\.(f[0-9a-z]{8}(?:-[0-9]+)?)(?![A-Za-z0-9_-])/g,
    (_, name: string) => {
      if (!names.has(name)) names.set(name, `c${names.size}`);
      return `.${names.get(name)}`;
    },
  );
};
