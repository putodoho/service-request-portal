const DATE_TIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** "May 16, 2024, 10:24 AM" — matches the design reference. */
export function formatDateTime(iso: string): string {
  return DATE_TIME.format(new Date(iso));
}
