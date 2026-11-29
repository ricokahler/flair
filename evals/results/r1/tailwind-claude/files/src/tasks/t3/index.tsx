import { Tag } from './Tag';

export default function ParentOverride() {
  return (
    <div className="flex items-start gap-sm p-lg">
      <Tag data-testid="tag-plain">Plain</Tag>
      <Tag data-testid="tag-big" className="p-md uppercase">
        Big
      </Tag>
    </div>
  );
}
