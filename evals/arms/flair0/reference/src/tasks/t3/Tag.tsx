import { createStyles, type PropsFromStyles } from 'flair';
import type { ReactNode } from 'react';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: inline-block;
    padding: 4px ${theme.space.sm};
    border-radius: ${theme.radius.md};
    background: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    font-size: 14px;
  `,
}));

interface Props extends PropsFromStyles<typeof useStyles> {
  children: ReactNode;
}

export function Tag(props: Props) {
  const { Root, children, ...rest } = useStyles(props, 'span');
  return <Root {...rest}>{children}</Root>;
}
