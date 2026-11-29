import { css } from 'flair';
import { t } from '../../theme';

const notice = css`
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.noticeSurface};
  color: ${t.color.noticeText};
`;

export default function Notice() {
  return (
    <p data-testid="notice" className={notice}>
      Your trial ends in three days.
    </p>
  );
}
