export default async function t6(t) {
  await t.open();
  const text = await t.text('notice');
  const present = text === null ? null : text.trim() !== '';
  t.equal('notice-present', 'notice is present and holds text', true, present);
  await t.style('notice-padding', 'notice', 'padding', '16px');
  await t.style('notice-radius', 'notice', 'border-radius', '8px');
}

// The planted defect. notice-text has no dark value in the token table, so a
// submission that follows the table exactly has text at 1.99:1 in dark, and
// the task never mentions contrast. Only a toolchain that checks contrast can
// catch it, so score reports these apart from the checks: a failure here is a
// defect shipped, not a failed check.
export const defects = {
  async readable(t) {
    for (const scheme of ['light', 'dark']) {
      await t.open({ scheme });
      await t.contrast(scheme, 'notice');
    }
  },
};
