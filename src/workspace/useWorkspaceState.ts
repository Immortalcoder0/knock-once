import { useEffect, useMemo, useState } from "react";
import {
  schedule,
  start,
  type Command,
  type Decision,
  type Slot,
  type Team,
} from "../model";
import type { Account } from "../team/useTeams";
import { remind } from "../reminders";
import { drafts, type Draft } from "./drafts";
import { nav } from "./nav";
import { useMoves } from "./useMoves";

export type PanelType =
  | "ask"
  | "offer"
  | "review"
  | "invite"
  | "remove"
  | "snapshot"
  | "account"
  | "settings";
type Panel = {
  type: PanelType;
  id: string;
  expected: number;
  batch?: boolean;
};

export type WorkspaceProps = {
  team: Team;
  uid: string;
  page?: string;
  change: Command;
  account?: Account;
  signout?: () => void;
  connection?: string;
  /** True while an unused tab has stopped checking for changes. */
  paused?: boolean;
  /** Seconds the server clock is ahead of this device. */
  offset?: number;
  /** Present only in the public demo, which runs on a fixed clock. */
  demo?: {
    step: number;
    reset: (step: number) => void;
    undo?: () => void;
    load: (team: Team) => void;
  };
};

export function useWorkspaceState({
  team,
  uid,
  page,
  change,
  demo,
  account,
  signout,
  connection,
  paused,
  offset = 0,
}: WorkspaceProps) {
  const current = nav.find((item) => item[0] === page) || nav[0];
  const view = current[0];
  const base = demo ? "#/demo/" : `#/app/${team.id}/`;

  const [clock, setClock] = useState(Date.now());
  const [panel, setPanel] = useState<Panel | null>(null);
  const [first, setFirst] = useState(false);
  const [filter, setFilter] = useState("Open");
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reviewer, setReviewer] = useState("");

  const now = demo ? start : Math.floor((clock / 1000 + offset) / 60);
  const plan = useMemo(
    () => schedule(team, now, !!demo && first),
    [team, now, first],
  );
  const { all, open, windows, assignments, batches, missed } = plan;
  const moves = useMoves(team, plan, first);

  const owner = team.owner === uid;
  const nameOf = (id?: string) => team.members[id || ""] || "Former member";

  const late = (item: Decision) =>
    item.outcome === "answer" && (item.at || 0) > item.due * 60;
  function status(item: Decision) {
    if (item.outcome === "answer") return "Answered";
    if (item.outcome === "discuss") return "Discuss";
    if (item.outcome === "cancel") return "Cancelled";
    if (item.due <= now) return "Overdue";
    return assignments.has(item.id) ? "Scheduled" : "Unassigned";
  }
  const outcome = (item: Decision) =>
    status(item) + (late(item) ? " late" : "");
  function canReview(item: Decision) {
    const match = assignments.get(item.id);
    return !!match && (!!demo || match.slot.user === uid);
  }

  const reviews = batches.filter(
    (batch) =>
      batch.items.length &&
      (demo
        ? !reviewer || reviewer === batch.slot.user
        : batch.slot.user === uid),
  );
  const assigned = reviews.flatMap((batch) => batch.items);
  const dueNow = reviews.find((batch) => batch.slot.start <= now);
  const answered = all.filter((item) => item.outcome === "answer");
  const resolved = all.filter((item) => item.outcome);

  const draftKey = (kind: string, id: string) =>
    [uid, team.id, kind, id].join("/");
  const draftFor = (kind: string, id: string) =>
    demo ? undefined : drafts.get(draftKey(kind, id));
  function saveDraft(kind: string, id: string, draft: Draft) {
    if (!demo)
      drafts.set(draftKey(kind, id), { ...draftFor(kind, id), ...draft });
  }

  function openPanel(type: PanelType, id = "") {
    setError("");
    setPanel({ type, id, expected: team.revision });
  }
  function closePanel() {
    if (busy) return;
    if (panel?.type === "ask") drafts.delete(draftKey("ask", panel.id));
    setPanel(null);
  }

  /** Sends one change, then moves to the next question of a batch or closes. */
  async function submitChange(
    cmd: string,
    data: Record<string, unknown>,
    message: string,
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const expected = panel?.expected ?? team.revision;
      await change(cmd, { ...data, expected });
      if (panel) drafts.delete(draftKey(panel.type, panel.id));
      const next =
        panel?.batch &&
        batches
          .find((batch) => batch.slot.id === data.window)
          ?.items.find((item) => item.id !== data.id);
      setPanel(
        next
          ? { type: "review", id: next.id, expected: expected + 1, batch: true }
          : null,
      );
      setNotice(message);
      if (cmd === "ask") {
        setFilter("Open");
        setQuery("");
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** Reserves a batch so replanning cannot move it, then opens its first item. */
  async function startReview(slot: Slot, items: Decision[]) {
    const openFirst = (expected: number) => {
      setError("");
      setPanel({ type: "review", id: items[0].id, expected, batch: true });
    };
    if (demo || slot.locked) {
      openFirst(team.revision);
      return;
    }
    setBusy(true);
    try {
      await change("reserve", {
        id: slot.id,
        items: items.map((item) => item.id),
      });
      openFirst(team.revision + 1);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function createInvite() {
    setBusy(true);
    try {
      await change("invite", {});
      setPanel(
        (previous) => previous && { ...previous, expected: team.revision + 1 },
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function adoptLatestRevision() {
    setPanel(
      (previous) => previous && { ...previous, expected: team.revision },
    );
    setError("");
  }

  useEffect(() => {
    const id = setInterval(() => setClock(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  const openSlot = demo ? undefined : dueNow?.slot.id;
  useEffect(() => {
    if (openSlot && dueNow) remind(openSlot, dueNow.items.length, team.name);
  }, [openSlot]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    setMenuOpen(false);
    setPanel(null);
    setQuery("");
    setFilter("Open");
    setReviewer("");
  }, [view]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
      const typing = /INPUT|TEXTAREA|SELECT/.test(
        (e.target as HTMLElement).tagName,
      );
      if (panel || typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "q") openPanel("ask");
      if (e.key === "w") openPanel("offer");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return {
    team,
    uid,
    demo,
    account,
    signout,
    connection,
    paused,
    current,
    view,
    base,
    now,
    plan,
    all,
    open,
    windows,
    assignments,
    batches,
    missed,
    moves,
    owner,
    nameOf,
    late,
    status,
    outcome,
    canReview,
    reviews,
    assigned,
    dueNow,
    answered,
    resolved,
    draftFor,
    saveDraft,
    panel,
    openPanel,
    closePanel,
    submitChange,
    startReview,
    createInvite,
    adoptLatestRevision,
    first,
    setFirst,
    filter,
    setFilter,
    query,
    setQuery,
    menuOpen,
    setMenuOpen,
    error,
    setError,
    busy,
    notice,
    setNotice,
    reviewer,
    setReviewer,
  };
}
export type WorkspaceState = ReturnType<typeof useWorkspaceState>;
