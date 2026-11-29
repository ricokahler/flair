import { createStyles } from 'flair';
import { Tag } from './Tag';

const useStyles = createStyles(({ css, theme }) => ({
  big: css`
    padding: ${theme.space.md};
    text-transform: uppercase;
  `,
}));

export default function ParentOverride() {
  const { styles } = useStyles({});
  return (
    <>
      <Tag data-testid="tag-plain">Plain</Tag>{' '}
      <Tag data-testid="tag-big" className={styles.big}>
        Big
      </Tag>
    </>
  );
}
