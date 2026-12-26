const SECOND = 1000;
const MINUTE = 60 * SECOND;

/**
 * How long to wait before checking the workspace again, or null to stop until
 * the person returns. An unused tab must not keep the database awake, because
 * the backend sleeps, and costs nothing, only without traffic.
 */
export function refreshDelay({
  hidden,
  idle,
  reminders,
}: {
  hidden: boolean;
  /** Milliseconds since the person last did something in this tab. */
  idle: number;
  reminders: boolean;
}) {
  if (hidden || idle >= 10 * MINUTE) return reminders ? MINUTE : null;
  return idle >= 2 * MINUTE ? 30 * SECOND : 5 * SECOND;
}
