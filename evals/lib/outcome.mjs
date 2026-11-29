// What an attempt's result.json means, read the same way by score, report
// and selftest.

/** The typecheck and the build reported nothing, so attempt 2 is not needed. */
export const clean = (result) => result.typecheck.pass && result.build.pass;

/**
 * Whether a planted defect reached the page: `yes` or `no`, or `blocked` when
 * the build failed and nothing shipped.
 */
export const shipped = (result) => {
  if (!result.build.pass) return 'blocked';
  const failed = Object.values(result.defects).some((d) => d.failures.length);
  return failed ? 'yes' : 'no';
};
