import { hover, tokens } from './shared.mjs';

export default async function t1(t) {
  for (const scheme of ['light', 'dark']) {
    const { surface, text, muted, brand } = tokens;
    const at = (id) => `${scheme}/${id}`;
    await t.open({ scheme });
    await t.color(
      at('card-background'),
      'card',
      'background-color',
      surface[scheme],
    );
    await t.color(at('card-color'), 'card', 'color', text[scheme]);
    await t.color(at('note-color'), 'note', 'color', muted[scheme]);
    await t.color(
      at('buy-background'),
      'buy',
      'background-color',
      brand[scheme],
    );
    await t.color(at('buy-color'), 'buy', 'color', tokens['on-brand'][scheme]);
    await t.hover('buy');
    await t.color(
      at('buy-hover'),
      'buy',
      'background-color',
      hover(brand[scheme]),
    );
  }

  await t.open();
  await t.style('card-width', 'card', 'width', '320px');
  await t.style('card-padding', 'card', 'padding', '24px');
  await t.style('card-radius', 'card', 'border-radius', '8px');
  t.equal('title-tag', 'title is an h2', 'h2', await t.tag('title'));
  await t.style('title-weight', 'title', 'font-weight', '600');
  await t.style('title-margin', 'title', 'margin', '0px 0px 8px');
  await t.style('price-size', 'price', 'font-size', '32px');
  await t.style('note-size', 'note', 'font-size', '14px');
  t.equal('buy-tag', 'buy is a button', 'button', await t.tag('buy'));
  await t.style('buy-padding', 'buy', 'padding', '8px 16px');
  await t.style('buy-radius', 'buy', 'border-radius', '8px');
  await t.style('buy-border', 'buy', 'border-width', '0px');
  t.equal('buy-focus', 'Tab reaches buy', true, await t.tab('buy'));
  await t.style('buy-focus-style', 'buy', 'outline-style', 'solid');
  await t.style('buy-focus-width', 'buy', 'outline-width', '2px');
  await t.style('buy-focus-offset', 'buy', 'outline-offset', '2px');
  await t.color('buy-focus-color', 'buy', 'outline-color', tokens.brand.light);

  await t.open({ width: 390, height: 844 });
  await t.style('narrow/card-width', 'card', 'width', '320px');
  await t.style('narrow/card-padding', 'card', 'padding', '16px');
}
