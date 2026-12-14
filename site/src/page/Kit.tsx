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
  const [saved, setSaved] = useState({
    name: 'Ada Lovelace',
    handle: 'flair-fan',
    email: '',
  });
  const [draft, setDraft] = useState(saved);
  const [status, setStatus] = useState('');
  const invalid = !/^[a-z0-9-]+$/i.test(draft.handle);
  const badEmail = draft.email !== '' && !/^[^@\s]+@[^@\s]+$/.test(draft.email);
  const edit = (field: keyof typeof draft, value: string) => {
    setDraft({ ...draft, [field]: value });
    setStatus('');
  };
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
                <Input
                  label="Name"
                  value={draft.name}
                  onChange={(e) => edit('name', e.currentTarget.value)}
                />
                <Input
                  label="Handle"
                  value={draft.handle}
                  onChange={(event) =>
                    edit('handle', event.currentTarget.value)
                  }
                  hint="Letters, numbers and dashes."
                  error={
                    invalid
                      ? 'Use only letters, numbers and dashes.'
                      : undefined
                  }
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
                  hint="Use a sample address. This demo stays in the page."
                  value={draft.email}
                  onChange={(e) => edit('email', e.currentTarget.value)}
                  error={badEmail ? 'Enter an email address.' : undefined}
                />
              </div>
            ),
          },
        ]}
      />
      <div className={actions}>
        <Button
          variant="ghost"
          onClick={() => {
            setDraft(saved);
            setStatus('Changes discarded.');
          }}
        >
          Cancel
        </Button>
        <Button
          disabled={invalid || badEmail}
          onClick={() => {
            setSaved(draft);
            setStatus('Saved in this demo.');
          }}
        >
          Save
        </Button>
      </div>
      <output>
        {invalid
          ? 'Check the handle in Profile.'
          : badEmail
            ? 'Check the address in Email.'
            : status}
      </output>
    </Card>
  );
}
