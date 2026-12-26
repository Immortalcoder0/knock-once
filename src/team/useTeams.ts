import { useEffect, useRef, useState } from "react";
import type { Command, Team } from "../model";
import { remindersOn } from "../reminders";
import { api, explain } from "./backend";
import { refreshDelay } from "./refresh";

export type Account = {
  id: string;
  name: string;
  email: string;
  verified: boolean;
};

/** Holds the signed-in account and its workspaces, and keeps them current. */
export function useTeams(selectedId?: string) {
  const [account, setAccount] = useState<Account | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const [offline, setOffline] = useState("");
  const [offset, setOffset] = useState(0);
  const [paused, setPaused] = useState(false);
  const signedIn = useRef(false);
  const latest = useRef(0);
  const selected = teams.find((team) => team.id === selectedId);

  // Hide team data and ask for a new sign-in. Unsent drafts stay in memory.
  function endSession() {
    if (signedIn.current) setExpired(true);
    signedIn.current = false;
    setAccount(null);
    setTeams([]);
    setOffline("");
  }

  async function refresh() {
    if (!api) return;
    // Only the newest request may update the screen.
    const request = ++latest.current;
    const stale = () => request !== latest.current;
    try {
      const session = await api.auth.getSession();
      if (stale()) return;
      if (session.error) throw Error(explain(session.error));
      const user = session.data.session?.user;
      if (!user) return endSession();
      const [rows, time] = await Promise.all([
        api.from("workspaces").select("*").order("created"),
        api.rpc("ko_time"),
      ]);
      if (stale()) return;
      if (rows.status === 401 || time.status === 401) return endSession();
      const failure = rows.error || time.error;
      if (failure) throw Error(explain(failure));
      setOffset(Math.round((Number(time.data) * 1000 - Date.now()) / 1000));
      setTeams((previous) =>
        JSON.stringify(previous) === JSON.stringify(rows.data)
          ? previous
          : rows.data || [],
      );
      setAccount({
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        verified: !!user.emailVerified,
      });
      signedIn.current = true;
      setExpired(false);
      setOffline("");
    } catch (e) {
      if (!stale()) setOffline((e as Error).message);
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = Date.now();
    let checked = 0;
    let stopped = false;

    async function check() {
      clearTimeout(timer);
      checked = Date.now();
      await refresh();
      plan();
    }
    function plan() {
      clearTimeout(timer);
      if (stopped) return;
      const delay = refreshDelay({
        hidden: document.hidden,
        idle: Date.now() - active,
        reminders: remindersOn(),
      });
      setPaused(delay === null);
      if (delay !== null) timer = setTimeout(check, delay);
    }
    function wake() {
      if (document.hidden) return plan();
      active = Date.now();
      // Catch up at once if the last check is older than the normal pace.
      if (active - checked > 5000) void check();
    }
    void check();
    const events = ["pointermove", "pointerdown", "keydown", "focus"] as const;
    events.forEach((name) => window.addEventListener(name, wake));
    document.addEventListener("visibilitychange", wake);
    return () => {
      stopped = true;
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  const change: Command = async (cmd, payload) => {
    if (!api) return;
    const workspace = selected?.id ?? null;
    const call = {
      leave: () => api!.rpc("ko_leave", { workspace }),
      rename: () => api!.rpc("ko_rename", { workspace, title: payload.title }),
      delete: () => api!.from("workspaces").delete().eq("id", workspace!),
    }[cmd];
    const r = call
      ? await call()
      : await api.rpc("ko_change", {
          cmd,
          payload,
          workspace,
          expected:
            typeof payload.expected === "number"
              ? payload.expected
              : (selected?.revision ?? 0),
          request_id: crypto.randomUUID(),
        });
    await refresh();
    if (r.error) throw Error(explain(r.error));
    if (cmd === "create" || cmd === "join")
      location.hash = `/app/${r.data}/overview`;
    if (cmd === "leave" || cmd === "delete") location.hash = "/app";
  };

  async function signOut() {
    const r = await api!.auth.signOut();
    if (r.error) {
      setOffline(explain(r.error));
      return;
    }
    // A full reload clears every draft and workspace from memory.
    location.replace(location.pathname + "?signedout=1");
  }

  return {
    account,
    teams,
    selected,
    ready,
    expired,
    offline,
    offset,
    paused,
    refresh,
    change,
    signOut,
  };
}
