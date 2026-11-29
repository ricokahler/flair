const tags = {
  'tag-plain': { padding: '4px 8px', transform: 'none' },
  'tag-big': { padding: '16px', transform: 'uppercase' },
};

export default async function t3(t) {
  await t.open();
  for (const [id, { padding, transform }] of Object.entries(tags)) {
    await t.style(`${id}-padding`, id, 'padding', padding);
    await t.style(`${id}-radius`, id, 'border-radius', '8px');
    await t.style(`${id}-size`, id, 'font-size', '14px');
    await t.style(`${id}-transform`, id, 'text-transform', transform);
  }
  const inline = await t.has('tag-big', 'style');
  t.equal('tag-big-inline', 'tag-big has no inline style', false, inline);
  const important = await t.important('tag-big');
  t.equal(
    'tag-big-important',
    'no !important applies to tag-big',
    'none',
    important,
  );
}
