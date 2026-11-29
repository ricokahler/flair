import { createStyles } from 'flair';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    padding: ${theme.space.md};
    border-radius: ${theme.radius.md};
    background: ${theme.colors.noticeSurface};
    color: ${theme.colors.noticeText};
  `,
}));

export default function Notice() {
  const { Root } = useStyles({}, 'p');
  return <Root data-testid="notice">Your trial ends in three days.</Root>;
}
