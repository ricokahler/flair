import { Tag } from './Tag';

export default function ParentOverride() {
  return (
    <>
      <Tag data-testid="tag-plain">Plain</Tag>{' '}
      <Tag data-testid="tag-big" className="p-4 uppercase">
        Big
      </Tag>
    </>
  );
}
