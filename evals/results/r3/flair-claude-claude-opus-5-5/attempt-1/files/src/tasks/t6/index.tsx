import { css } from 'flair';
import { t } from '../../theme';

const notice = css`
  margin: 0;
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.noticeSurface};
  color: ${t.color.noticeText};
`;

export default function NoticeBanner() {
  return (
    <p data-testid="notice" role="note" className={notice}>
      Scheduled maintenance starts Sunday at 02:00 UTC.
    </p>
  );
}
