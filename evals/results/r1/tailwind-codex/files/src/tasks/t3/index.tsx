import { Tag } from './Tag';

export default function Tags() {
  return (
    <div className="flex items-center gap-sm">
      <Tag data-testid="tag-plain">Standard</Tag>
      <Tag data-testid="tag-big" className="p-md uppercase">
        Featured
      </Tag>
    </div>
  );
}
