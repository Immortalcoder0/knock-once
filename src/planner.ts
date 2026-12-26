export const skills = [
  "Copy",
  "Design",
  "Pricing",
  "Pickup",
  "Engineering",
  "Operations",
];
export type Question = {
  id: string;
  ask: string;
  skill: string;
  due: number;
  context?: string;
  declined?: string[];
};
export type Offer = {
  reviewer: string;
  start: number;
  end: number;
  skills: string[];
};
export type Board = {
  questions: Question[];
  windows: Offer[];
  done: { ask: string; answer: string; by: string }[];
};
export const time = (m: number) => {
  const h = Math.floor(m / 60) + 9;
  return (
    (h % 12 || 12) +
    ":" +
    String(m % 60).padStart(2, "0") +
    (h % 24 < 12 ? " AM" : " PM") +
    (h >= 24 ? " +1d" : "")
  );
};
export function seed(step = 0): Board {
  return {
    questions: [
      {
        id: "headline",
        ask: "Which headline goes live?",
        skill: "Copy",
        due: 9,
      },
      {
        id: "crop",
        ask: "Is the mobile crop approved?",
        skill: "Design",
        due: 9,
      },
      {
        id: "code",
        ask: "Is the 15% code still valid?",
        skill: "Pricing",
        due: step ? 3 : 6,
      },
      {
        id: "pickup",
        ask: "Does the deal cover pickup?",
        skill: "Pickup",
        due: 6,
      },
    ],
    windows: [
      {
        reviewer: "Sam",
        start: 4,
        end: 6,
        skills: ["Copy", "Pricing", "Pickup"],
      },
      { reviewer: "Jo", start: 7, end: 9, skills: ["Copy", "Design"] },
      ...(step === 2
        ? [{ reviewer: "Aya", start: 2, end: 3, skills: ["Pricing"] }]
        : []),
    ],
    done: [],
  };
}
export function validate(b: Board) {
  const { questions: q, windows: w } = b;
  if (
    !Array.isArray(q) ||
    !Array.isArray(w) ||
    !Array.isArray(b.done) ||
    b.done.some((d) =>
      [d.by, d.ask, d.answer].some((x) => typeof x !== "string"),
    ) ||
    q.some(
      (t) =>
        typeof t.id !== "string" ||
        typeof t.skill !== "string" ||
        typeof t.ask !== "string" ||
        typeof (t.context ?? "") !== "string" ||
        (t.declined !== undefined && !Array.isArray(t.declined)),
    ) ||
    w.some(
      (o) =>
        !Array.isArray(o.skills) ||
        o.skills.some((x) => typeof x !== "string") ||
        typeof o.reviewer !== "string",
    )
  )
    throw Error("This saved plan is invalid.");
  if (
    q.length > 8 ||
    w.length > 6 ||
    new Set(q.map((t) => t.id)).size !== q.length
  )
    throw Error("Limit of 8 distinct questions and 6 windows.");
  if (
    q.some(
      (t) =>
        !t.ask.trim() ||
        t.ask.length > 140 ||
        !Number.isInteger(t.due) ||
        t.due < 1 ||
        t.due > 1440 ||
        !t.skill,
    )
  )
    throw Error("Enter a question and a deadline within 1–1440 minutes.");
  w.forEach((v, i) => {
    if (
      !v.reviewer.trim() ||
      !v.skills.length ||
      !Number.isInteger(v.start) ||
      !Number.isInteger(v.end) ||
      v.start < 0 ||
      v.end > 1440 ||
      v.start >= v.end ||
      v.end - v.start > 5
    )
      throw Error(
        "Choose a reviewer, skills and 1–5 minutes within the next day.",
      );
    if (
      w
        .slice(0, i)
        .some(
          (o) =>
            o.reviewer.toLowerCase() === v.reviewer.toLowerCase() &&
            o.start < v.end &&
            v.start < o.end,
        )
    )
      throw Error("This reviewer already offered time here.");
  });
}
type Plan = {
  covered: number;
  bundles: number;
  sum: number;
  groups: number[][];
};
const eligible = (q: Question, w: Offer) =>
  w.skills.includes(q.skill) && !q.declined?.includes(w.reviewer.toLowerCase());
const better = (p: Plan, b?: Plan) =>
  !b ||
  p.covered > b.covered ||
  (p.covered === b.covered &&
    (p.bundles < b.bundles || (p.bundles === b.bundles && p.sum < b.sum)));
export function plan(board: Board, first = false): Plan {
  validate(board);
  const { questions: q, windows: w } = board;
  const initial: Plan = {
    covered: 0,
    bundles: 0,
    sum: 0,
    groups: w.map(() => []),
  };
  if (first) {
    q.forEach((t, i) => {
      const available = w
        .map((o, j) => ({ o, j, end: o.start + initial.groups[j].length + 1 }))
        .filter((v) => eligible(t, v.o) && v.end <= Math.min(t.due, v.o.end))
        .sort(
          (a, b) => a.end - b.end || a.o.reviewer.localeCompare(b.o.reviewer),
        )[0];
      if (available) {
        initial.groups[available.j].push(i);
        initial.covered++;
        initial.sum += available.end;
      }
    });
    initial.bundles = initial.groups.filter((g) => g.length).length;
    return initial;
  }
  let states = new Map([[0, initial]]);
  const order = q.map((_, i) => i).sort((a, b) => q[a].due - q[b].due || a - b);
  for (const { o, j } of w
    .map((o, j) => ({ o, j }))
    .sort(
      (a, b) =>
        a.o.start - b.o.start || a.o.reviewer.localeCompare(b.o.reviewer),
    )) {
    const next = new Map(states);
    for (let mask = 1; mask < 1 << q.length; mask++) {
      const batch = order.filter((i) => mask & (1 << i)),
        n = batch.length;
      if (
        n > o.end - o.start ||
        batch.some((i, k) => !eligible(q[i], o) || q[i].due < o.start + k + 1)
      )
        continue;
      for (const [used, p] of states) {
        if (used & mask) continue;
        const candidate = {
          covered: p.covered + n,
          bundles: p.bundles + 1,
          sum: p.sum + n * o.start + (n * (n + 1)) / 2,
          groups: p.groups.slice(),
        };
        if (better(candidate, next.get(used | mask))) {
          candidate.groups[j] = batch;
          next.set(used | mask, candidate);
        }
      }
    }
    states = next;
  }
  return [...states.values()].reduce((a, b) => (better(b, a) ? b : a));
}
export function reason(q: Question, w: Offer[]) {
  if (!w.some((o) => o.skills.includes(q.skill)))
    return "No reviewer offers this skill.";
  const options = w.filter((o) => eligible(q, o));
  if (!options.length) return "All matching reviewers declined.";
  if (options.every((o) => o.start >= q.due))
    return "No matching window before " + time(q.due) + ".";
  return "Compatible windows are full.";
}
