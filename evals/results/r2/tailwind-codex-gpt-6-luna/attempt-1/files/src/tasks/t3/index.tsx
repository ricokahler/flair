import { Tag } from './Tag';

export default function Tags() {
  return <div className="flex gap-md"><Tag data-testid="tag-plain">Plain</Tag><Tag data-testid="tag-big" className="p-md uppercase">Big tag</Tag></div>;
}
