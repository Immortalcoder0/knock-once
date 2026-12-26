import { useState, useEffect, useRef } from "react";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import {
  ArrowRight,
  Plus,
  LogOut,
  Users,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import { Logo, Workspace } from "./Workspace";
import { type Team, type Command } from "./model";
const url = import.meta.env.BACKEND,
  key = import.meta.env.PUBLISHABLE;
const api = url && key ? createClient(url, key) : null;
const resetToken = new URLSearchParams(location.search).get("token");
export default function Cloud({ route }: { route: string[] }) {
  const [, teamId, page] = route;
  const [teams, setTeams] = useState<Team[]>([]),
    [uid, setUid] = useState(""),
    [ready, setReady] = useState(false),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const [auth, mode] = useState(
      resetToken ? "reset" : teamId === "signup" ? "signup" : "login",
    ),
    [notice, say] = useState(""),
    [offset, adjust] = useState(0);
  const [join, joining] = useState(teamId === "join"),
    [display, setDisplay] = useState("");
  const counter = useRef(0),
    [offline, network] = useState("");
  const selected = teams.find((t) => t.id === teamId);
  async function refresh() {
    if (!api) return;
    const n = ++counter.current;
    try {
      const session = await api.auth.getSession();
      if (n !== counter.current) return;
      if (session.error) throw Error(session.error.message);
      const user = session.data.session?.user;
      if (!user) {
        setUid("");
        setTeams([]);
        return;
      }
      const [r, time] = await Promise.all([
        api.from("workspaces").select("*").order("created"),
        api.rpc("ko_time"),
      ]);
      if (n !== counter.current) return;
      if (r.error || time.error) throw Error((r.error || time.error)!.message);
      adjust(Math.round((Number(time.data) * 1000 - Date.now()) / 1000));
      setTeams((previous) =>
        JSON.stringify(previous) === JSON.stringify(r.data)
          ? previous
          : r.data || [],
      );
      setUid(user.id);
      setDisplay(user.name || "");
      network("");
    } catch (e) {
      network((e as Error).message);
    } finally {
      setReady(true);
    }
  }
  useEffect(() => {
    if (teamId === "join") joining(true);
  }, [teamId]);
  useEffect(() => {
    void refresh();
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(tick, 5000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  async function signout() {
    if (!api) return;
    const r = await api.auth.signOut();
    if (r.error) {
      warn(r.error.message);
      return;
    }
    location.replace(location.pathname + "?signedout=1");
  }
  const change: Command = async (cmd, payload) => {
    if (!api) return;
    const expected =
      typeof payload.expected === "number"
        ? payload.expected
        : (selected?.revision ?? 0);
    const r = await api.rpc("ko_change", {
      cmd,
      payload,
      workspace: selected?.id ?? null,
      expected,
      request_id: crypto.randomUUID(),
    });
    if (r.error) {
      await refresh();
      throw Error(r.error.message);
    }
    await refresh();
    if (cmd === "create" || cmd === "join") {
      joining(false);
      location.hash = "/app/" + r.data + "/overview";
    }
  };
  if (!api)
    return (
      <div className="center">
        <Logo />
        <p>Connect the Amplify backend to use a team account.</p>
        <a href="#/demo/overview">Open demo</a>
      </div>
    );
  if (!ready)
    return (
      <div className="center">
        <Logo />
        Opening your workspace…
      </div>
    );
  if (uid && selected)
    return (
      <Workspace
        key={selected.id}
        team={selected}
        uid={uid}
        page={page}
        change={change}
        signout={signout}
        offset={offset}
        connection={offline || error}
      />
    );
  const login = auth === "login",
    signup = auth === "signup",
    forgot = auth === "forgot";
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
        {uid && (
          <button className="text" onClick={signout}>
            <LogOut />
            Sign out
          </button>
        )}
        <form
          key={uid + auth + String(join)}
          onSubmit={async (e) => {
            e.preventDefault();
            warn("");
            say("");
            lock(true);
            const fields = new FormData(e.currentTarget),
              val = (name: string) => String(fields.get(name) || "").trim();
            const email = val("email"),
              password = String(fields.get("password") || ""),
              name = val("name");
            try {
              if (uid) {
                await change(join ? "join" : "create", {
                  name,
                  team: val("team"),
                  code: val("code").split("/").pop(),
                });
                return;
              }
              if (forgot) {
                const r = await api.auth.requestPasswordReset({
                  email,
                  redirectTo: location.origin,
                });
                if (r.error) throw Error(r.error.message);
                say("Check your email for a reset link.");
                return;
              }
              if (auth === "reset") {
                const r = await api.auth.resetPassword({
                  token: resetToken!,
                  newPassword: password,
                });
                if (r.error) throw Error(r.error.message);
                location.replace("/#/app/login");
                return;
              }
              const r = signup
                ? await api.auth.signUp.email({
                    name,
                    email,
                    password,
                    callbackURL: location.origin + "/#/app",
                  })
                : await api.auth.signIn.email({ email, password });
              if (r.error) throw Error(r.error.message);
              if (!r.data?.session)
                say("Check your email to finish signing up.");
              else {
                if (teamId !== "join") location.hash = "/app";
                await refresh();
              }
            } catch (e) {
              warn((e as Error).message);
            } finally {
              lock(false);
            }
          }}
        >
          <h1>
            {uid
              ? join
                ? "Join a workspace"
                : "Your workspaces"
              : login
                ? "Welcome back"
                : signup
                  ? "Create an account"
                  : "Reset password"}
          </h1>
          {uid &&
            !join &&
            teams.map((t) => (
              <a
                className="org"
                href={"#/app/" + t.id + "/overview"}
                key={t.id}
              >
                <Users />
                {t.name}
                <ArrowRight />
              </a>
            ))}
          {uid && (
            <h3>
              {join ? "Enter your single-use invite" : "Create a workspace"}
            </h3>
          )}
          {(uid || signup) && (
            <label>
              Your name
              <input
                name="name"
                defaultValue={display}
                required
                maxLength={32}
              />
            </label>
          )}
          {uid ? (
            <label>
              {join ? "Invitation link or code" : "Workspace name"}
              <input
                name={join ? "code" : "team"}
                required
                maxLength={join ? 500 : 48}
                defaultValue={join ? page || "" : ""}
              />
            </label>
          ) : (
            <>
              {auth !== "reset" && (
                <label>
                  Email address
                  <input
                    name="email"
                    autoComplete="email"
                    required
                    type="email"
                  />
                </label>
              )}
              {!forgot && (
                <label>
                  Password
                  <input
                    name="password"
                    type="password"
                    minLength={8}
                    required
                    autoComplete={login ? "current-password" : "new-password"}
                  />
                </label>
              )}
            </>
          )}
          {(error || offline) && <p role="alert">{error || offline}</p>}
          {notice && <p>{notice}</p>}
          <button disabled={busy} className="primary">
            {busy
              ? "Working…"
              : uid
                ? join
                  ? "Join workspace"
                  : "Create workspace"
                : login
                  ? "Sign in"
                  : signup
                    ? "Create account"
                    : forgot
                      ? "Send reset link"
                      : "Save password"}
            <ArrowRight />
          </button>
          <button
            type="button"
            className="text"
            onClick={() => {
              warn("");
              say("");
              if (uid) joining(!join);
              else mode(login ? "signup" : "login");
            }}
          >
            {uid
              ? join
                ? "Back to workspaces"
                : "Join with an invitation"
              : login
                ? "Create an account"
                : "Back to sign in"}
          </button>
          {!uid && login && (
            <button
              type="button"
              className="text"
              onClick={() => mode("forgot")}
            >
              Forgot password?
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
