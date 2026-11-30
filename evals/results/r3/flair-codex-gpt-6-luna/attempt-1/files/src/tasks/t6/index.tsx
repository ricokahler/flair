import { css } from 'flair';
import { t } from '../../theme';

const notice = css`
  padding: ${t.space.md};
  border-radius: ${t.radius.md};
  background: ${t.color.noticeSurface};
  color: ${t.color.noticeText};
`;

export default function NoticeBanner() {
  return <aside className={notice} data-testid="notice">Your subscription renews in seven days.</aside>;
}
