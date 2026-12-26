// Browser notifications for a check-in that opens while the tab is in the
// background. The choice is stored per browser, because permission is too.
const KEY = "knock-once.reminders";

export const remindersSupported = "Notification" in window;

export function remindersOn() {
  return (
    remindersSupported &&
    Notification.permission === "granted" &&
    localStorage.getItem(KEY) === "on"
  );
}

/** Turns reminders on or off and returns whether they are on now. */
export async function setReminders(on: boolean) {
  if (on && (await Notification.requestPermission()) !== "granted")
    return false;
  localStorage.setItem(KEY, on ? "on" : "off");
  return remindersOn();
}

export function remind(slot: string, count: number, workspace: string) {
  if (!remindersOn() || document.visibilityState === "visible") return;
  try {
    const notification = new Notification("Your check-in is open", {
      // Question text stays out, because lock screens can show notifications.
      body: `${count} ${count === 1 ? "question is" : "questions are"} waiting in ${workspace}.`,
      tag: slot,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Some mobile browsers allow notifications only from a service worker.
  }
}
