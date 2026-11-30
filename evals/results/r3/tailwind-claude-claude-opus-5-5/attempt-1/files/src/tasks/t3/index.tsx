import { Tag } from './Tag';

export default function ParentOverride() {
  return (
    <div className="flex items-start gap-md p-md">
      <Tag data-testid="tag-plain">New</Tag>
      <Tag data-testid="tag-big" className="p-md uppercase">
        Featured
      </Tag>
    </div>
  );
}
