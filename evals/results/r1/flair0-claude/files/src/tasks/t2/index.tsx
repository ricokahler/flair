import type { ReactNode } from 'react';
import { createStyles, useTheme, type PropsFromStyles } from 'flair';
import { ThemeScope } from '../../root';

// One Button. It reads the brand from the theme in effect where it renders,
// so a subtree that re-themes the brand re-colors it, hover included.
const useButtonStyles = createStyles(({ css, theme }) => ({
  root: css`
    padding: ${theme.space.sm} ${theme.space.md};
    border: none;
    border-radius: ${theme.radius.md};
    background-color: ${theme.colors.brand};
    color: ${theme.colors.onBrand};
    cursor: pointer;

    &:hover {
      background-color: ${theme.colors.brandHover};
    }

    &:focus-visible {
      outline: 2px solid ${theme.colors.brand};
      outline-offset: 2px;
    }
  `,
}));

interface ButtonProps extends PropsFromStyles<typeof useButtonStyles> {
  children: ReactNode;
  onClick?: () => void;
}

function Button(props: ButtonProps) {
  const { Root, styles, ...rest } = useButtonStyles(props, 'button');
  return <Root type="button" {...rest} />;
}

const useStackStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: ${theme.space.md};
  `,
}));

interface BoxProps extends PropsFromStyles<typeof useStackStyles> {
  children: ReactNode;
}

const useSectionStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: ${theme.space.md};
    padding: ${theme.space.md};
    border: 1px solid ${theme.colors.brand};
    border-radius: ${theme.radius.md};
  `,
}));

function Section(props: BoxProps) {
  const { Root, styles, ...rest } = useSectionStyles(props, 'section');
  return <Root {...rest} />;
}

const usePanelStyles = createStyles(({ css, theme }) => ({
  root: css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: ${theme.space.md};
    padding: ${theme.space.md};
    border-radius: ${theme.radius.md};
    background-color: ${theme.colors.surface};
    color: ${theme.colors.text};
  `,
}));

function Panel(props: BoxProps) {
  const { Root, styles, ...rest } = usePanelStyles(props, 'div');
  return <Root {...rest} />;
}

type Props = PropsFromStyles<typeof useStackStyles>;

export default function ThemeASubtree(props: Props) {
  const { Root } = useStackStyles(props, 'div');
  const { colors } = useTheme();

  return (
    <Root>
      <Button data-testid="btn-default">Default brand</Button>

      <ThemeScope brand={colors.saleBrand}>
        <Section data-testid="sale">
          <Button data-testid="btn-sale">Sale brand</Button>

          <ThemeScope scheme="dark">
            <Panel data-testid="dark-panel">
              <Button data-testid="btn-nested">Sale brand, always dark</Button>
            </Panel>
          </ThemeScope>
        </Section>
      </ThemeScope>

      <Button data-testid="btn-after">Default brand again</Button>
    </Root>
  );
}
