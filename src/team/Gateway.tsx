import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, LogOut, Users } from "lucide-react";
import { Logo } from "../components/Logo";
import { Alert, Btn, PasswordInput, TextInput } from "../ui";
import { api, explain } from "./backend";
import type { useTeams } from "./useTeams";

type Session = ReturnType<typeof useTeams>;
type Mode = "login" | "signup" | "forgot" | "reset";

const resetToken = new URLSearchParams(location.search).get("token");

/** Everything before a workspace opens: accounts, invitations and the list. */
export function Gateway({
  session,
  section,
  code,
}: {
  session: Session;
  section?: string;
  code?: string;
}) {
  return (
    <div className="gateway">
      <div className="gateart">
        <Logo />
        <div className="gatequote">
          Give good work
          <br />
          room to <em>breathe.</em>
        </div>
        <div className="rays" />
      </div>
      <div className="gatewaypanel">
        <a href="#/">
          <ArrowLeft /> Home
        </a>
        {session.account ? (
          <>
            <Btn className="text" onClick={session.signOut}>
              <LogOut />
              Sign out
            </Btn>
            <Workspaces session={session} section={section} code={code} />
          </>
        ) : (
          <SignIn session={session} section={section} />
        )}
      </div>
    </div>
  );
}

/** Runs one form submission at a time and keeps its error message. */
function useSubmit(action: (data: FormData) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await action(data);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

const text = (data: FormData, name: string) =>
  String(data.get(name) || "").trim();

function SubmitButton({
  busy,
  children,
}: {
  busy: boolean;
  children: ReactNode;
}) {
  return (
    <Btn disabled={busy} className="primary">
      {busy ? "Working…" : children}
      <ArrowRight />
    </Btn>
  );
}

function Workspaces({
  session,
  section,
  code,
}: {
  session: Session;
  section?: string;
  code?: string;
}) {
  const { account, teams, offline, change } = session;
  const [joining, setJoining] = useState(section === "join");
  useEffect(() => {
    if (section === "join") setJoining(true);
  }, [section]);
  const { busy, error, setError, submit } = useSubmit((data) =>
    change(joining ? "join" : "create", {
      name: text(data, "name"),
      team: text(data, "team"),
      // Accept a whole invitation link as well as its code.
      code: text(data, "code").split("/").pop(),
    }),
  );
  const missing = section && /^[0-9a-f-]{36}$/.test(section);
  return (
    <form key={String(joining)} onSubmit={submit}>
      <h1>{joining ? "Join a workspace" : "Your workspaces"}</h1>
      {missing && !joining && (
        <Alert role="status">
          That workspace was deleted or you’re no longer a member.
        </Alert>
      )}
      {!joining &&
        teams.map((team) => (
          <a
            className="org"
            href={"#/app/" + team.id + "/overview"}
            key={team.id}
          >
            <Users />
            {team.name}
            <ArrowRight />
          </a>
        ))}
      <h3>{joining ? "Enter your single-use invite" : "Create a workspace"}</h3>
      <TextInput
        label="Your name"
        withAsterisk={false}
        name="name"
        defaultValue={account?.name}
        required
        maxLength={32}
      />
      {joining ? (
        <TextInput
          label="Invitation link or code"
          withAsterisk={false}
          name="code"
          required
          maxLength={500}
          defaultValue={code}
        />
      ) : (
        <TextInput
          label="Workspace name"
          withAsterisk={false}
          name="team"
          required
          maxLength={48}
        />
      )}
      {(error || offline) && <Alert color="red">{error || offline}</Alert>}
      <SubmitButton busy={busy}>
        {joining ? "Join workspace" : "Create workspace"}
      </SubmitButton>
      <Btn
        className="text"
        onClick={() => {
          setError("");
          setJoining(!joining);
        }}
      >
        {joining ? "Back to workspaces" : "Join with an invitation"}
      </Btn>
    </form>
  );
}

const copy: Record<Mode, { title: string; action: string }> = {
  login: { title: "Welcome back", action: "Sign in" },
  signup: { title: "Create an account", action: "Create account" },
  forgot: { title: "Reset password", action: "Send reset link" },
  reset: { title: "Reset password", action: "Save password" },
};

function SignIn({ session, section }: { session: Session; section?: string }) {
  const [mode, setMode] = useState<Mode>(
    resetToken ? "reset" : section === "signup" ? "signup" : "login",
  );
  const [notice, setNotice] = useState(
    session.expired ? "Your session ended. Sign in again to continue." : "",
  );

  async function send(data: FormData) {
    setNotice("");
    const email = text(data, "email");
    // Passwords are used exactly as typed, spaces included.
    const password = String(data.get("password") || "");
    if (mode === "forgot") {
      const r = await api!.auth.requestPasswordReset({
        email,
        redirectTo: location.origin,
      });
      if (r.error) throw Error(explain(r.error));
      // The answer is the same for unknown addresses, so nobody can probe them.
      setNotice(
        "If that address has an account, a reset link is on its way. Check your spam folder too.",
      );
      return;
    }
    if (mode === "reset") {
      const r = await api!.auth.resetPassword({
        token: resetToken!,
        newPassword: password,
      });
      if (r.error) throw Error(explain(r.error));
      location.replace("/#/app/login");
      return;
    }
    const r =
      mode === "signup"
        ? await api!.auth.signUp.email({
            name: text(data, "name"),
            email,
            password,
            callbackURL: location.origin + "/#/app",
          })
        : await api!.auth.signIn.email({ email, password });
    if (r.error) throw Error(explain(r.error));
    if (!r.data?.session) {
      setNotice("Check your email to finish signing up.");
      return;
    }
    if (!section || ["login", "signup"].includes(section))
      location.hash = "/app";
    await session.refresh();
  }
  const { busy, error, setError, submit } = useSubmit(send);
  function switchTo(next: Mode) {
    setError("");
    setNotice("");
    setMode(next);
  }
  const shown = error || session.offline;
  return (
    <form key={mode} onSubmit={submit}>
      <h1>{copy[mode].title}</h1>
      {mode === "signup" && (
        <TextInput
          label="Your name"
          withAsterisk={false}
          name="name"
          autoComplete="name"
          required
          maxLength={32}
        />
      )}
      {mode !== "reset" && (
        <TextInput
          label="Email address"
          withAsterisk={false}
          name="email"
          autoComplete="email"
          required
          type="email"
        />
      )}
      {mode !== "forgot" && (
        <PasswordInput
          label={mode === "reset" ? "New password" : "Password"}
          withAsterisk={false}
          name="password"
          minLength={8}
          required
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      )}
      {shown && <Alert color="red">{shown}</Alert>}
      {notice && <Alert role="status">{notice}</Alert>}
      <SubmitButton busy={busy}>{copy[mode].action}</SubmitButton>
      <Btn
        className="text"
        onClick={() => switchTo(mode === "login" ? "signup" : "login")}
      >
        {mode === "login" ? "Create an account" : "Back to sign in"}
      </Btn>
      {mode === "login" && (
        <Btn className="text" onClick={() => switchTo("forgot")}>
          Forgot password?
        </Btn>
      )}
      {mode === "signup" && (
        <p className="note">
          See <a href="#/privacy">what Knock Once stores</a>.
        </p>
      )}
    </form>
  );
}
