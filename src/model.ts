import {
  plan,
  seed,
  reason,
  validate,
  skills,
  type Question,
  type Offer,
} from "./planner";
export { skills };
export type Decision = Question & {
  author: string;
  created: number;
  outcome?: "answer" | "discuss" | "cancel";
  by?: string;
  answer?: string;
  at?: number;
  window?: string;
};
export type Slot = Omit<Offer, "reviewer"> & {
  id: string;
  user: string;
  locked?: string[];
  opened?: number;
};
export type Team = {
  id: string;
  name: string;
  owner: string;
  members: Record<string, string>;
  questions: Record<string, Decision>;
  windows: Record<string, Slot>;
  invite: string | null;
  expires: string | null;
  revision: number;
};
export const minute = () => Math.floor(Date.now() / 60000);
export const start = new Date(2026, 0, 5, 9).getTime() / 60000;
export const fmt = (m: number) =>
  new Date(m * 60000).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
export const date = (m: number) =>
  new Date(m * 60000).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
export const initial = (step = 0): Team => {
  const b = seed(step);
  return {
    id: "demo",
    name: "Studio North",
    owner: "me",
    members: {
      me: "Alex Morgan",
      sam: "Sam Rivera",
      jo: "Jo Chen",
      aya: "Aya Patel",
    },
    revision: step + 1,
    invite: null,
    expires: null,
    questions: Object.fromEntries(
      b.questions.map((q, i) => [
        q.id,
        {
          ...q,
          due: start + q.due,
          author: "me",
          created: (start - 4 + i) * 60,
          context: [
            "We need a final choice between the short and long versions.",
            "Check the square crop for the campaign.",
            "Confirm the launch discount before the email goes out.",
            "Can customers collect orders locally?",
          ][i],
        },
      ]),
    ),
    windows: Object.fromEntries(
      b.windows.map((w) => [
        w.reviewer,
        {
          id: w.reviewer,
          user: w.reviewer.toLowerCase(),
          start: start + w.start,
          end: start + w.end,
          skills: w.skills,
        },
      ]),
    ),
  };
};
export function schedule(t: Team, now: number, first = false) {
  const all = Object.values(t.questions).sort((a, b) => a.created - b.created);
  const open = all.filter((q) => !q.outcome);
  const live = open.filter((q) => q.due > now);
  const windows = Object.values(t.windows)
    .filter((w) => w.end > now && w.user in t.members)
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const pinned = (o: Slot) =>
    o.locked
      ?.map((id) =>
        live.find((q) => q.id === id && !q.declined?.includes(o.user)),
      )
      .filter((q): q is Decision => !!q) ?? [];
  const reserved = new Set(windows.flatMap(pinned));
  const remaining = live.filter((q) => !reserved.has(q));
  const free = windows.filter((o) => !o.locked);
  const input = {
    questions: remaining.map((q) => ({ ...q, due: q.due - now })),
    windows: free.map((w) => ({
      ...w,
      start: Math.max(0, w.start - now),
      end: w.end - now,
      reviewer: w.user,
    })),
    done: [],
  };
  const p = plan(input, first);
  const assignments = new Map<string, { slot: Slot; finish: number }>();
  const batches = windows.map((slot) => {
    const items = slot.locked
      ? pinned(slot)
      : p.groups[free.indexOf(slot)].map((i) => remaining[i]);
    items.forEach((q, i) =>
      assignments.set(q.id, {
        slot,
        finish: Math.max(now, slot.start) + i + 1,
      }),
    );
    return { slot, items };
  });
  const why = (q: Decision) =>
    q.due <= now
      ? "Deadline passed. Set a new time."
      : reason({ ...q, due: q.due - now }, input.windows).replace(
          /before .+$/,
          "before " + fmt(q.due) + ".",
        );
  return {
    all,
    open,
    windows,
    assignments,
    batches,
    why,
    missed: open.filter((q) => !assignments.has(q.id)),
    ...p,
    covered: assignments.size,
    bundles: batches.filter((b) => b.items.length).length,
  };
}
export type Schedule = ReturnType<typeof schedule>;
export type Command = (
  cmd: string,
  payload: Record<string, unknown>,
) => Promise<void>;
export function simulate(team: Team, cmd: string, p: any) {
  const t = structuredClone(team),
    q = t.questions[p.id],
    w = t.windows[p.window];
  if (cmd === "ask")
    t.questions[p.id] = {
      ...p,
      author: q?.author || "me",
      created: q?.created || start * 60,
    };
  if (cmd === "offer") t.windows[p.id] = p;
  if (cmd === "withdraw") delete t.windows[p.id];
  if (cmd === "decline") q.declined = [...(q.declined || []), w.user];
  if (cmd === "retry") q.declined = [];
  if (["answer", "cancel", "discuss"].includes(cmd))
    Object.assign(q, {
      outcome: cmd,
      answer: p.answer,
      window: p.window,
      by: w?.user || "me",
      at: (w?.start || start) * 60 + 20,
    });
  schedule(t, start);
  return t;
}
