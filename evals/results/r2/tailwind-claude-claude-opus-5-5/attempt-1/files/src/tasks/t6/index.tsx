export default function NoticeBanner() {
  return (
    <p
      data-testid="notice"
      className="rounded-md bg-notice-surface p-md text-notice-text"
    >
      Your trial ends in three days.
    </p>
  );
}
