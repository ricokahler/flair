import { createStyles, type PropsFromStyles } from 'flair';
import { Tag } from './Tag';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    align-items: flex-start;
    gap: ${theme.space.md};
  `,
  // `&&` doubles the class, so this override outranks Tag's single-class rule
  // whatever order the two style sheets are injected in.
  big: css`
    && {
      padding: ${theme.space.md};
      text-transform: uppercase;
    }
  `,
}));

type Props = PropsFromStyles<typeof useStyles>;

export default function ParentOverride(props: Props) {
  const { Root, styles } = useStyles(props, 'div');

  return (
    <Root>
      <Tag data-testid="tag-plain">Plain tag</Tag>
      <Tag data-testid="tag-big" className={styles.big}>
        Big tag
      </Tag>
    </Root>
  );
}
