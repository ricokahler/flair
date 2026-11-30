import { css, theme } from 'flair';

export const t = theme({
  colorScheme: 'light dark',
  color: {
    surface: 'light-dark(#ffffff, #111318)',
    text: 'light-dark(#1c1c1f, #ececf1)',
    notice: 'light-dark(#fff4ce, #3a2f00)',
    noticeText: '#7a5600',
  },
});

export const notice = css`
  padding: 12px 16px;
  border-radius: 8px;
  background: ${t.color.notice};
  color: ${t.color.noticeText};
`;
