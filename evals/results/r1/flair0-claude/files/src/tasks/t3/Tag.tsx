import type { ReactNode } from 'react';
import { createStyles, type PropsFromStyles } from 'flair';

const useStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: inline-block;
    padding: 4px ${theme.space.sm};
    border-radius: ${theme.radius.md};
    background-color: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    font-size: 14px;
  `,
}));

// `className` (with `style` and `styles`) comes from PropsFromStyles, and flair
// applies it to Root next to Tag's own class.
interface Props extends PropsFromStyles<typeof useStyles> {
  children: ReactNode;
}

export function Tag(props: Props) {
  const { Root, styles, ...rest } = useStyles(props, 'span');
  return <Root {...rest} />;
}
