// What an attempt's result.json means, read the same way by score, report
// and selftest.

/** The typecheck and the build reported nothing, so attempt 2 is not needed. */
export const clean = (result) => result.typecheck.pass && result.build.pass;
