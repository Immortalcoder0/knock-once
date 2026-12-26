import { useState, type FormEvent } from "react";
import { api, explain } from "../../team/backend";
import { remindersOn, remindersSupported, setReminders } from "../../reminders";
import { Alert, Btn, PasswordInput, Switch } from "../../ui";
import { useWorkspace } from "../context";

export default function AccountPanel() {
  const { account } = useWorkspace();
  if (!account) return null;
  return (
    <>
      <EmailStatus email={account.email} verified={account.verified} />
      <Reminders />
      <PasswordForm />
    </>
  );
}

function EmailStatus({
  email,
  verified,
}: {
  email: string;
  verified: boolean;
}) {
  const [status, setStatus] = useState("");
  async function send() {
    setStatus("Sending…");
    const r = await api!.auth.resendVerificationEmail({
      email,
      callbackURL: location.origin + "/#/app",
    });
    setStatus(r.error ? explain(r.error) : "Check your email for the link.");
  }
  return (
    <section className="setting">
      <h3>Email</h3>
      <p>
        {email} · {verified ? "Confirmed" : "Not confirmed"}
      </p>
      {!verified && (
        <>
          <p>Confirm it to be sure password reset emails can reach you.</p>
          <Btn className="secondary" onClick={send}>
            Send confirmation link
          </Btn>
        </>
      )}
      <p role="status">{status}</p>
    </section>
  );
}

function Reminders() {
  const [on, setOn] = useState(remindersOn);
  const [blocked, setBlocked] = useState(false);
  return (
    <section className="setting">
      <h3>Reminders</h3>
      <Switch
        label="Notify me when my check-in opens"
        checked={on}
        disabled={!remindersSupported}
        onChange={async (e) => {
          const wanted = e.currentTarget.checked;
          const now = await setReminders(wanted);
          setOn(now);
          setBlocked(wanted && !now);
        }}
      />
      <p>
        {!remindersSupported
          ? "This browser doesn’t support notifications."
          : blocked
            ? "Notifications are blocked. Allow them for this site in your browser settings."
            : "Works while Knock Once is open in a tab, even in the background."}
      </p>
    </section>
  );
}

function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError("");
    setDone(false);
    const r = await api!.auth.changePassword({
      currentPassword: String(data.get("current")),
      newPassword: String(data.get("next")),
    });
    setBusy(false);
    if (r.error) {
      setError(explain(r.error));
      return;
    }
    form.reset();
    setDone(true);
  }
  return (
    <section className="setting">
      <h3>Password</h3>
      <form onSubmit={submit}>
        <PasswordInput
          label="Current password"
          withAsterisk={false}
          name="current"
          autoComplete="current-password"
          required
        />
        <PasswordInput
          label="New password"
          withAsterisk={false}
          name="next"
          autoComplete="new-password"
          minLength={8}
          required
        />
        {error && <Alert color="red">{error}</Alert>}
        {done && <Alert role="status">Password changed.</Alert>}
        <Btn className="secondary" disabled={busy}>
          Change password
        </Btn>
      </form>
    </section>
  );
}
