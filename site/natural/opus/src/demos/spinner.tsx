import { css } from 'flair';
import { t } from '../theme';

css.global`
  @keyframes spin { to { rotate: 1turn; } }
`;

const status = css`
  display: inline-flex;
  align-items: center;
  gap: ${t.space.md};
  color: ${t.color.muted};
`;

const spinner = css`
  width: 40px;
  height: 40px;
  border: 4px solid ${t.color.accentSoft};
  border-top-color: ${t.color.accent};
  border-radius: ${t.radius.full};
  animation: spin 0.8s linear infinite;

  @media (prefers-reduced-motion: reduce) { animation-duration: 2.4s; }
`;

export default function Spinner() {
  return (
    <div className={status} role="status">
      <span className={spinner} aria-hidden="true" />
      Loading…
    </div>
  );
}
