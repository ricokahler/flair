import { hover, tokens } from './shared.mjs';

// Each button and the brand in effect where it sits.
const buttons = {
  'btn-default': 'brand',
  'btn-sale': 'sale-brand',
  'btn-nested': 'sale-brand',
  'btn-after': 'brand',
};

export default async function t2(t) {
  for (const scheme of ['light', 'dark']) {
    const at = (id) => `${scheme}/${id}`;
    const onBrand = tokens['on-brand'][scheme];
    await t.open({ scheme });
    for (const [id, name] of Object.entries(buttons)) {
      const brand = tokens[name][scheme];
      await t.color(at(`${id}-background`), id, 'background-color', brand);
      await t.color(at(`${id}-color`), id, 'color', onBrand);
      await t.hover(id);
      await t.color(at(`${id}-hover`), id, 'background-color', hover(brand));
    }
    // Dark whatever the system prefers.
    const { surface, text } = tokens;
    const panel = 'dark-panel';
    await t.color(at('panel-bg'), panel, 'background-color', surface.dark);
    await t.color(at('panel-color'), panel, 'color', text.dark);
  }

  await t.within('btn-default-place', 'btn-default', 'sale', false);
  await t.within('btn-sale-place', 'btn-sale', 'sale', true);
  await t.within('dark-panel-place', 'dark-panel', 'sale', true);
  await t.within('btn-nested-place', 'btn-nested', 'dark-panel', true);
  await t.within('btn-after-place', 'btn-after', 'sale', false);
}
