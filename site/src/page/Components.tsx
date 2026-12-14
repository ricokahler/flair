import badge from '../components/Badge.tsx?raw';
import button from '../components/Button.tsx?raw';
import card from '../components/Card.tsx?raw';
import input from '../components/Input.tsx?raw';
import tabs from '../components/Tabs.tsx?raw';
import { Demo } from './Demo';
import { Kit } from './Kit';
import kit from './Kit.tsx?raw';
import { css } from 'flair';
import { t } from '../theme';
import { prose, Section } from './Section';

const more = css`
  margin-top: ${t.space.xl};
`;

export function Components() {
  return (
    <Section
      id="components"
      group="Examples"
      number="07"
      title="Components"
      kicker="Real components, used on this page."
      lead="The buttons, badges, inputs, tabs and cards of this site are plain React components with Flair blocks. Each takes a className and appends it last, so a parent's class wins."
    >
      <Demo
        id="kit"
        title="A settings form"
        files={[
          { name: 'Kit.tsx', source: kit },
          { name: 'Button.tsx', source: button },
          { name: 'Badge.tsx', source: badge },
          { name: 'Input.tsx', source: input },
          { name: 'Tabs.tsx', source: tabs },
          { name: 'Card.tsx', source: card },
        ]}
        result={<Kit />}
      >
        Type a space in the handle to see the error state. The tabs follow the
        ARIA pattern: arrow keys, Home and End.
      </Demo>
      <div className={`${prose} ${more}`}>
        <p>
          For a whole component library on Flair, see{' '}
          <a href="https://hacker-ui.netlify.app/">
            HackerUI
          </a>
          .
        </p>
      </div>
    </Section>
  );
}
