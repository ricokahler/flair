export default function NoticeBanner() {
  return (
    <div className="p-md">
      <div
        data-testid="notice"
        role="status"
        className="rounded-md bg-notice-surface p-md text-notice-text"
      >
        Scheduled maintenance starts Sunday at 02:00 UTC.
      </div>
    </div>
  );
}
