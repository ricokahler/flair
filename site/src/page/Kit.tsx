import { useState } from 'react';
import { css } from 'flair';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Tabs } from '../components/Tabs';
import { t } from '../theme';

const header = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: ${t.space.sm};
`;

const title = css`
  font-size: ${t.fontSize.lg};
  font-weight: 700;
`;

const badges = css`
  display: flex;
  flex-wrap: wrap;
  gap: ${t.space.xs};
`;

const fields = css`
  display: grid;
  gap: ${t.space.lg};
  padding-top: ${t.space.lg};
`;

const actions = css`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: ${t.space.sm};
`;

// Kit.tsx imports Card, so this padding beats Card's own.
const form = css`
  width: min(100%, 420px);
  padding: ${t.space.xl} ${t.space.xl} ${t.space.lg};
`;

/** A settings form made of this site's components. */
export function Kit() {
  const [handle, setHandle] = useState('flair-fan');
  const invalid = /\s/.test(handle);
  return (
    <Card className={form} aria-labelledby="kit-title">
      <div className={header}>
        <h3 id="kit-title" className={title}>
          Settings
        </h3>
        <div className={badges}>
          <Badge>Pro</Badge>
          <Badge>Beta</Badge>
        </div>
      </div>
      <Tabs
        label="Settings"
        tabs={[
          {
            label: 'Profile',
            content: (
              <div className={fields}>
                <Input label="Name" defaultValue="Ada Lovelace" />
                <Input
                  label="Handle"
                  value={handle}
                  onChange={(event) => setHandle(event.currentTarget.value)}
                  hint="Letters, numbers and dashes."
                  error={invalid ? 'A handle has no spaces.' : undefined}
                />
              </div>
            ),
          },
          {
            label: 'Email',
            content: (
              <div className={fields}>
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  hint="One short email a month."
                />
              </div>
            ),
          },
        ]}
      />
      <div className={actions}>
        <Button variant="ghost">Cancel</Button>
        <Button>Save</Button>
      </div>
    </Card>
  );
}
