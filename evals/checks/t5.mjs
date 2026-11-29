import { tokens } from './shared.mjs';

export default async function t5(t) {
  for (const system of ['light', 'dark']) {
    const flipped = system === 'light' ? 'dark' : 'light';
    const steps = { start: system, 'click-1': flipped, 'click-2': system };
    await t.open({ scheme: system });
    for (const [step, scheme] of Object.entries(steps)) {
      const at = (id) => `${system}-system/${step}/${id}`;
      if (step !== 'start') await t.click('toggle');
      await t.color(
        at('page-background'),
        'page',
        'background-color',
        tokens.surface[scheme],
      );
      await t.color(at('page-color'), 'page', 'color', tokens.text[scheme]);
      await t.color(at('muted-color'), 'muted', 'color', tokens.muted[scheme]);
    }
  }
  await t.style('page-height', 'page', 'min-height', '800px');
  t.equal('toggle-tag', 'toggle is a button', 'button', await t.tag('toggle'));
  await t.within('toggle-place', 'toggle', 'page', true);
}
