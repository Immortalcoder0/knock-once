import {
  useState,
  useEffect,
  useMemo,
  useRef,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Clock3,
  ChevronRight,
  ChevronDown,
  Users,
  LogOut,
  Menu,
  Plus,
  Command as Key,
  ClipboardCheck,
  CalendarRange,
  Inbox,
  LayoutGrid,
  ChartNoAxesColumn,
  X,
  RefreshCw,
  Undo2,
  Clock4,
  CornerDownRight,
  Check,
  UserPlus,
  Trash2,
  Copy,
  Cloud,
  Download,
  Send,
  Ellipsis,
  ArrowDownRight,
  Search,
  AlarmClock,
  CheckCircle2,
  CalendarPlus,
  MousePointerClick,
  MessageSquare,
  Info,
} from "lucide-react";
import {
  type Team,
  type Command,
  type Decision,
  type Slot,
  fmt,
  date,
  start,
  skills,
  schedule,
  minute,
  initial,
} from "./model";
import type { Board } from "./planner";
import {
  Alert,
  Avatar,
  Badge,
  BarList,
  Box,
  Btn,
  Checkbox,
  NativeSelect,
  NavLink,
  Notification,
  ProgressCircle,
  Row,
  Sheet,
  Tag,
  Textarea,
  TextInput,
  Timeline,
  Toggle,
} from "./ui";
const Account = lazy(() => import("./Account"));
export function Logo() {
  return (
    <a className="brand" href="#/">
      <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden>
        <rect width="36" height="36" rx="10" fill="currentColor" />
        <path d="M9 8v20h5V8zm7 10 7-10h6l-7 10 7 10h-6z" fill="white" />
        <circle cx="26" cy="18" r="2.4" fill="#ff7949" />
      </svg>
      Knock Once
    </a>
  );
}
const nav = [
  ["overview", "Overview", LayoutGrid],
  ["inbox", "Decisions", Inbox],
  ["schedule", "Schedule", CalendarRange],
  ["reviews", "My reviews", ClipboardCheck],
  ["team", "Team", Users],
  ["insights", "Insights", ChartNoAxesColumn],
] as const;
function Face({ name }: { name: string }) {
  return (
    <Avatar
      aria-hidden
      size="sm"
      bordered={false}
      className={"face f" + (name.charCodeAt(0) % 5)}
      fallback={name
        .split(/\s+/)
        .slice(0, 2)
        .map((k) => k[0])
        .join("")}
    />
  );
}
function Chip({ name }: { name: string }) {
  return <Tag className={"skill f" + skills.indexOf(name)}>{name}</Tag>;
}
type Props = {
  team: Team;
  uid: string;
  page?: string;
  change: Command;
  signout?: () => void;
  connection?: string;
  offset?: number;
  demo?: {
    reset: (s: number) => void;
    step: number;
    undo?(): void;
    load: (t: Team) => void;
  };
};
type Panel = { type: string; id: string; expected: number; batch?: boolean };
type Draft = {
  answer?: string;
  ask?: string;
  context?: string;
  skill?: string;
  due?: number;
};
// Unsent team text lives only in this tab's memory, keyed by account, so it
// survives replans and an expired session without reaching another user.
const drafts = new Map<string, Draft>();
type Move = { slot?: string; user?: string; finish?: number };
export function Workspace({
  team: t,
  uid,
  page,
  change,
  demo,
  signout,
  connection,
  offset = 0,
}: Props) {
  const current = nav.find((n) => n[0] === page) || nav[0],
    view = current[0];
  const base = demo ? "#/demo/" : "#/app/" + t.id + "/";
  const [clock, tick] = useState(Date.now()),
    [panel, show] = useState<Panel | null>(null),
    [first, compare] = useState(false),
    [filter, choose] = useState("Open"),
    [query, search] = useState(""),
    [menu, expand] = useState(false),
    [err, warn] = useState(""),
    [issues, flag] = useState<Record<string, string>>({}),
    [busy, lock] = useState(false),
    [notice, notify] = useState(""),
    [target, aim] = useState(0),
    [agent, selectAgent] = useState("");
  const now = demo ? start : Math.floor((clock / 1000 + offset) / 60);
  const model = useMemo(
    () => schedule(t, now, !!demo && first),
    [t, now, first],
  );
  const { all, open, windows, assignments, batches, missed } = model;
  const last = useRef<{ team: Team; first: boolean; plan: Map<string, Move> }>(
      undefined,
    ),
    moves = useRef(new Map<string, Move>());
  // Compare plans only when the inputs change, so passing time is not a change.
  useMemo(() => {
    const plan = new Map<string, Move>(
      open.map((item) => {
        const a = assignments.get(item.id);
        return [
          item.id,
          a ? { slot: a.slot.id, user: a.slot.user, finish: a.finish } : {},
        ];
      }),
    );
    const before = last.current;
    if (before && (before.team !== t || before.first !== first))
      moves.current = new Map(
        [...plan].flatMap(([id, a]) => {
          const old = before.plan.get(id);
          return old && (old.slot !== a.slot || old.finish !== a.finish)
            ? [[id, old] as const]
            : [];
        }),
      );
    last.current = { team: t, first, plan };
  }, [model]);
  const owner = t.owner === uid;
  const title = (id?: string) => t.members[id || ""] || "Former member";
  const moved = (id: string) => {
    const old = moves.current.get(id);
    return (
      old && (
        <Badge variant="pending" look="outline" className="moved">
          Changed · was{" "}
          {old.user
            ? title(old.user).split(" ")[0] + " at " + fmt(old.finish!)
            : "unassigned"}
        </Badge>
      )
    );
  };
  const member = (id: string) => (
    <span className="user">
      <Face name={title(id)} />
      {title(id)}
    </span>
  );
  const slotKey = (kind: string, id: string) => [uid, t.id, kind, id].join("/");
  const saved = (kind: string, id: string) =>
    demo ? undefined : drafts.get(slotKey(kind, id));
  function keep(kind: string, id: string, draft: Draft) {
    if (!demo) drafts.set(slotKey(kind, id), { ...saved(kind, id), ...draft });
  }
  function launch(type: string, id = "") {
    warn("");
    flag({});
    aim(
      type === "offer"
        ? (t.windows[id]?.start ?? now + 1)
        : Math.max(
            now + 1,
            saved("ask", id)?.due ?? t.questions[id]?.due ?? now + 10,
          ),
    );
    show({ type, id, expected: t.revision });
  }
  const clear = (name: string) => flag(({ [name]: _, ...rest }) => rest);
  const close = () => {
    if (busy) return;
    if (type === "ask") drafts.delete(slotKey("ask", selected));
    show(null);
  };
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => notify(""), 3500);
      return () => clearTimeout(id);
    }
  }, [notice]);
  useEffect(() => {
    expand(false);
    show(null);
    search("");
    choose("Open");
    selectAgent("");
  }, [view]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
      if (
        panel ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      if (e.key === "q") launch("ask");
      if (e.key === "w") launch("offer");
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  const reviews = batches.filter(
    (b) =>
      b.items.length &&
      (demo ? !agent || agent === b.slot.user : b.slot.user === uid),
  );
  const assigned = reviews.flatMap((b) => b.items);
  const dueNow = reviews.find((b) => b.slot.start <= now);
  const done = all.filter((q) => q.outcome === "answer"),
    resolved = all.filter((q) => q.outcome);
  const late = (q: Decision) =>
    q.outcome === "answer" && (q.at || 0) > q.due * 60;
  const outcome = (q: Decision) => state(q) + (late(q) ? " late" : "");
  const state = (q: Decision) =>
    q.outcome === "answer"
      ? "Answered"
      : q.outcome === "discuss"
        ? "Discuss"
        : q.outcome === "cancel"
          ? "Cancelled"
          : q.due <= now
            ? "Overdue"
            : assignments.has(q.id)
              ? "Scheduled"
              : "Unassigned";
  const selected = panel?.id || "",
    q = t.questions[selected],
    w = t.windows[selected],
    match = q && assignments.get(q.id);
  const type = panel?.type;
  // Hold the absolute minute a person picked. "Start now" may slide forward,
  // but a deadline never moves on its own.
  const when = type === "offer" ? Math.max(target, now) : target,
    mins = when - now;
  function pick(minutes: number) {
    clear("minutes");
    aim(now + minutes);
    if (type === "ask") keep("ask", selected, { due: now + minutes });
  }
  async function act(
    cmd: string,
    data: Record<string, unknown>,
    message: string,
  ) {
    if (busy) return;
    lock(true);
    warn("");
    flag({});
    try {
      const expected = panel?.expected ?? t.revision;
      await change(cmd, { ...data, expected });
      if (type) drafts.delete(slotKey(type, selected));
      const next =
        panel?.batch &&
        batches
          .find((b) => b.slot.id === data.window)
          ?.items.find((item) => item.id !== data.id);
      show(
        next
          ? { type: "review", id: next.id, expected: expected + 1, batch: true }
          : null,
      );
      notify(message);
      if (cmd === "ask") {
        choose("Open");
        search("");
      }
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      data = new FormData(form),
      get = (k: string) => String(data.get(k) || "").trim();
    const whole = (n: number, min: number, max: number) =>
      Number.isInteger(n) && n >= min && n <= max;
    const found: Record<string, string> = {};
    if (type === "ask" && !get("ask")) found.ask = "Write a question.";
    if (type === "ask" && !whole(mins, 1, 1440))
      found.minutes = "Enter a whole number from 1 to 1440.";
    if (type === "offer") {
      if (!data.getAll("skills").length)
        found.skills = "Choose at least one skill.";
      if (!whole(mins, 0, 1439))
        found.minutes = "Enter a whole number from 0 to 1439.";
      if (!whole(Number(get("length")), 1, 5))
        found.length = "Enter 1 to 5 minutes.";
    }
    if (type === "review" && !get("answer")) found.answer = "Write an answer.";
    flag(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const id = selected || crypto.randomUUID();
    if (type === "ask")
      void act(
        "ask",
        {
          id,
          ask: get("ask"),
          context: get("context"),
          skill: get("skill"),
          due: when,
        },
        "Question saved · plan updated",
      );
    if (type === "offer")
      void act(
        "offer",
        {
          id,
          user: demo ? get("who") : uid,
          start: when,
          end: when + Number(get("length")),
          skills: data.getAll("skills"),
        },
        "Availability updated",
      );
    if (type === "review" && match && canReview(q) && get("answer"))
      void act(
        "answer",
        { id, answer: get("answer"), window: match.slot.id },
        "Answer recorded",
      );
  }
  async function begin(slot: Slot, items: Decision[]) {
    if (demo || slot.locked) {
      warn("");
      show({
        type: "review",
        id: items[0].id,
        expected: t.revision,
        batch: true,
      });
      return;
    }
    lock(true);
    try {
      await change("reserve", { id: slot.id, items: items.map((q) => q.id) });
      warn("");
      show({
        type: "review",
        id: items[0].id,
        expected: t.revision + 1,
        batch: true,
      });
    } catch (e) {
      notify((e as Error).message);
    } finally {
      lock(false);
    }
  }
  const canReview = (item: Decision) => {
    const a = assignments.get(item.id);
    return a && (demo || a.slot.user === uid);
  };
  const rows = (list: Decision[], empty = "No decisions here yet.") =>
    list.length ? (
      <div className="list">
        {list.map((item) => {
          const a = assignments.get(item.id),
            status = state(item);
          return (
            <Row
              key={item.id}
              className="line"
              onClick={() => launch("review", item.id)}
            >
              <span className={"statusMark " + status} />
              <span className="subject">
                {item.ask}
                <span>
                  {item.skill} <i /> {title(item.author)} <i /> Due{" "}
                  {fmt(item.due)}
                  {date(item.due) !== date(now) ? " · " + date(item.due) : ""}
                </span>
                {!item.outcome && moved(item.id)}
              </span>
              {a && (
                <span className="assigned">
                  <Face name={title(a.slot.user)} />
                  {title(a.slot.user).split(" ")[0]}
                </span>
              )}
              <Tag className={"status " + status}>{status}</Tag>
              <ChevronRight />
            </Row>
          );
        })}
      </div>
    ) : (
      <div className="empty">
        <Inbox />
        {empty}
      </div>
    );
  const ask = (
    <Btn className="primary" onClick={() => launch("ask")}>
      <Plus />
      Ask a question
    </Btn>
  );
  const offer = (
    <Btn className="secondary" onClick={() => launch("offer")}>
      <CalendarPlus />
      Offer time
    </Btn>
  );
  const strategy = demo && (
    <div className="segment">
      {["Optimized", "First available"].map((label, i) => (
        <Toggle
          key={label}
          pressed={first === !!i}
          onClick={() => compare(!!i)}
        >
          {label}
        </Toggle>
      ))}
    </div>
  );
  const availability = (
    <Box className="block">
      <div className="sectionHead">
        <h2>Availability</h2>
        {offer}
      </div>
      {windows.map((o) => (
        <Row
          className="avail"
          key={o.id}
          disabled={!demo && (o.user !== uid || !!o.locked)}
          onClick={() => launch("offer", o.id)}
        >
          {member(o.user)}
          <span className="weak">{o.skills.join(" · ")}</span>
          <strong>
            {fmt(o.start)} – {fmt(o.end)}
          </strong>
          {o.locked ? (
            <b>In review</b>
          ) : (
            (demo || o.user === uid) && <ChevronRight />
          )}
        </Row>
      ))}
      {!windows.length && (
        <div className="empty">
          Offer a few minutes and choose the skills you can review.
        </div>
      )}
    </Box>
  );
  const summary = (
    <section className="summary" aria-live="polite">
      {[
        [model.covered + " / " + open.length, "Covered", CheckCircle2],
        [model.bundles, "Check-ins", CalendarRange],
        [missed.length, "Unassigned", AlarmClock],
      ].map(([n, l, Icon]: any, i) => (
        <div key={l}>
          <Icon />
          <span>{l}</span>
          <strong className={i === 2 && missed.length ? "warn" : ""}>
            {n}
          </strong>
        </div>
      ))}
    </section>
  );
  const explanation = demo && (
    <div className="explain">
      <Info />
      <span>
        {demo.step === 0
          ? first
            ? "Sam takes the headline first. That leaves no room for pickup."
            : "Jo takes the headline so Sam can cover pricing and pickup. All four questions fit."
          : demo.step === 1
            ? "Pricing is due at 9:03, a minute before Sam starts. Give Aya a minute to help."
            : demo.step === 2
              ? "Aya handles pricing before Sam starts. All four answers fit in three check-ins."
              : "One minute per question. Switch strategies to compare coverage."}
      </span>
    </div>
  );
  const timeline = (
    <Box className="block">
      <div className="sectionHead">
        <h2>Review schedule</h2>
        {strategy}
      </div>
      {missed.map((item) => (
        <Row
          className="problem"
          key={item.id}
          onClick={() => launch("review", item.id)}
        >
          <AlarmClock />
          <span>
            {item.ask}
            <small>{model.why(item)}</small>
            {moved(item.id)}
          </span>
          <ChevronRight />
        </Row>
      ))}
      {batches.map(({ slot, items }) => (
        <div className="batch" key={slot.id}>
          <div className="between">
            {member(slot.user)}
            <span>
              {fmt(slot.start)} – {fmt(slot.end)}
            </span>
          </div>
          {items.map((item) => (
            <Row
              className="appointment"
              key={item.id}
              onClick={() => launch("review", item.id)}
            >
              <span>{fmt(assignments.get(item.id)!.finish)}</span>
              <strong>
                {item.ask}
                <small>
                  Matches {item.skill.toLowerCase()} · due {fmt(item.due)}
                </small>
                {moved(item.id)}
              </strong>
              <ChevronRight />
            </Row>
          ))}
          {!items.length && <small>Available · no questions assigned</small>}
        </div>
      ))}
      {!batches.length && !missed.length && (
        <div className="empty">
          Add a question and offer time to build a schedule.
        </div>
      )}
      {explanation}
    </Box>
  );
  const name = title(uid);
  const statsDue = all.filter((x) => x.due <= now && x.outcome !== "cancel");
  const ontime = statsDue.filter(
    (x) => x.outcome === "answer" && x.at! <= x.due * 60,
  );
  const archive = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              simulation: !!demo,
              asOf: now,
              covered: model.covered,
              checkins: model.bundles,
              unassigned: missed.length,
              answered: done.length,
              due: statsDue.length,
              ontime: ontime.length,
              late: done.filter(late).length,
              discussion: all.filter((x) => x.outcome === "discuss").length,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    a.download = "knock-once-insights.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };
  const scoped = all.filter(
    (item) =>
      (filter === "Open"
        ? !item.outcome
        : filter === "Mine"
          ? item.author === uid
          : filter === "Closed"
            ? !!item.outcome
            : filter === "Unassigned"
              ? missed.includes(item)
              : true) &&
      [item.ask, item.skill, title(item.author)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const link = t.invite
    ? location.origin + location.pathname + "#/app/join/" + t.invite
    : "";
  return (
    <div className={"shell " + (menu ? "expanded" : "")}>
      {menu && (
        <Row
          className="scrim"
          onClick={() => expand(false)}
          aria-label="Close navigation"
        />
      )}
      <aside>
        <Logo />
        <a className="company" href={demo ? "#/app/signup" : "#/app"}>
          <span>{t.name[0]}</span>
          <b>{t.name}</b>
          {demo ? <ArrowUpRight /> : <ChevronDown />}
        </a>
        <label>Workspace</label>
        {nav.map(([key, label, Icon]) => (
          <NavLink
            key={key}
            href={base + key}
            onClick={() => expand(false)}
            active={view === key}
            aria-current={view === key ? "page" : undefined}
            label={label}
            leftSection={<Icon />}
            rightSection={
              key === "reviews" &&
              assigned.length > 0 && <small>{assigned.length}</small>
            }
          />
        ))}
        <div className="spacer" />
        {demo ? (
          <>
            <Row onClick={() => launch("snapshot")}>
              <Cloud />
              Private saves
            </Row>
            <a className="launch" href="#/app/signup">
              <ArrowUpRight />
              Create workspace
            </a>
          </>
        ) : (
          <>
            <a href="#/demo/overview">
              <ArrowUpRight />
              Explore demo
            </a>
            <Row onClick={signout}>
              <LogOut />
              Sign out
            </Row>
          </>
        )}
        <div className="profile">
          <Face name={name} />
          <span>
            {name}
            <small>
              {demo ? "Demo workspace" : owner ? "Workspace owner" : "Member"}
            </small>
          </span>
        </div>
      </aside>
      <div className="desk">
        <header>
          <Btn
            className="icon hamburger"
            aria-label="Navigation"
            onClick={() => expand(true)}
          >
            <Menu />
          </Btn>
          <span className="crumb">
            {t.name}
            <ChevronRight />
          </span>
          {current[1]}
          <div className="spacer" />
          <span className="live">
            <i />
            {demo ? "Simulation" : connection ? "Offline" : "Live"}
          </span>
          <time>{fmt(now)}</time>
        </header>
        <main>
          {connection && (
            <Alert color="red">{connection} · Reconnecting…</Alert>
          )}
          {demo && (
            <div className="walk">
              <div>
                <b>Launch day</b>
                <small>Explore the example</small>
              </div>
              {["Original plan", "Earlier deadline", "Add Aya’s minute"].map(
                (label, i) => (
                  <Toggle
                    key={label}
                    pressed={demo.step === i}
                    onClick={() => {
                      demo.reset(i);
                      compare(false);
                      selectAgent("");
                      location.hash = base + "overview";
                    }}
                  >
                    <span>{i + 1}</span>
                    {label}
                  </Toggle>
                ),
              )}
              <Btn
                className="icon tool"
                aria-label="Undo"
                disabled={!demo.undo}
                onClick={demo.undo}
              >
                <Undo2 />
              </Btn>
              <Btn
                className="icon tool"
                aria-label="Reset"
                onClick={() => {
                  demo.reset(0);
                  compare(false);
                  selectAgent("");
                }}
              >
                <RefreshCw />
              </Btn>
            </div>
          )}
          {dueNow && !demo && view !== "reviews" && (
            <a className="due" href={base + "reviews"}>
              Your check-in is open · {dueNow.items.length} waiting{" "}
              <ArrowRight />
            </a>
          )}
          <div className="pagehead">
            <div>
              <div className="over">
                {date(now)} ·{" "}
                {demo
                  ? "Example team"
                  : Intl.DateTimeFormat().resolvedOptions().timeZone}
              </div>
              <h1>
                {view === "overview"
                  ? "Good " +
                    (new Date(now * 60000).getHours() < 12
                      ? "morning"
                      : new Date(now * 60000).getHours() < 18
                        ? "afternoon"
                        : "evening") +
                    ", " +
                    name.split(" ")[0] +
                    "."
                  : current[1]}
              </h1>
            </div>
            {view === "team" ? (
              !demo &&
              owner && (
                <Btn className="primary" onClick={() => launch("invite")}>
                  <UserPlus />
                  Invite member
                </Btn>
              )
            ) : view === "insights" ? (
              <Btn className="secondary" onClick={archive}>
                <Download />
                Export totals
              </Btn>
            ) : view === "reviews" ? (
              offer
            ) : (
              ask
            )}
          </div>
          {view === "overview" && (
            <>
              {!demo && !all.length && !windows.length && (
                <div className="welcome">
                  <div>
                    <h2>Start your first check-in</h2>
                    <p>
                      Ask for a short decision, then offer time or bring in a
                      teammate with the right skill.
                    </p>
                  </div>
                  <div className="flex">
                    {owner && (
                      <Btn
                        className="secondary"
                        onClick={() => launch("invite")}
                      >
                        <UserPlus /> Invite member
                      </Btn>
                    )}
                  </div>
                </div>
              )}
              {summary}
              <div className="columns">
                <div>
                  <Box className="block">
                    <div className="sectionHead">
                      <h2>Open decisions</h2>
                      <a href={base + "inbox"}>
                        All decisions <ArrowRight />
                      </a>
                    </div>
                    {rows(open, "Start by asking for one short decision.")}
                  </Box>
                  {availability}
                </div>
                <div>{timeline}</div>
              </div>
            </>
          )}
          {view === "inbox" && (
            <Box className="block">
              <div className="tools">
                <div className="filters">
                  {["Open", "Mine", "Unassigned", "Closed", "All"].map((x) => (
                    <Toggle
                      key={x}
                      pressed={filter === x}
                      onClick={() => choose(x)}
                    >
                      {x}
                    </Toggle>
                  ))}
                </div>
                <label className="search">
                  <Search />
                  <TextInput
                    aria-label="Search decisions"
                    variant="unstyled"
                    placeholder="Search decisions"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              </div>
              {rows(scoped, "No decisions match this view.")}
            </Box>
          )}
          {view === "schedule" && (
            <>
              {summary}
              <Box className="block">
                <div className="sectionHead">
                  <h2>Minute by minute</h2>
                  {strategy}
                </div>
                {!!windows.length ? (
                  <div className="chart">
                    {Array.from(new Set(windows.map((o) => o.start)))
                      .filter(
                        (n, i, arr) =>
                          i === 0 ||
                          Math.floor((n - windows[0].start) / 10) !==
                            Math.floor((arr[i - 1] - windows[0].start) / 10),
                      )
                      .map((n) => {
                        const left =
                          windows[0].start +
                          Math.floor((n - windows[0].start) / 10) * 10;
                        const span = Math.max(
                          10,
                          ...windows
                            .filter((w) => w.start < left + 10)
                            .map((w) => w.end - left),
                        );
                        return (
                          <div
                            key={n}
                            className="plot"
                            style={{ "--count": span } as React.CSSProperties}
                          >
                            <div className="ticks">
                              <b>{date(left)}</b>
                              {Array.from({ length: span }, (_, i) => (
                                <span key={i}>
                                  {fmt(left + i).split(" ")[0]}
                                </span>
                              ))}
                            </div>
                            {batches
                              .filter(
                                (b) =>
                                  b.slot.start >= left &&
                                  b.slot.start < left + 10,
                              )
                              .map(({ slot, items }) => (
                                <div className="track" key={slot.id}>
                                  <b>{title(slot.user)}</b>
                                  <div className="lane">
                                    {Array.from(
                                      { length: slot.end - slot.start },
                                      (_, i) => {
                                        const time = slot.start + i,
                                          question = items.find(
                                            (x) =>
                                              assignments.get(x.id)?.finish ===
                                              time + 1,
                                          );
                                        return (
                                          <Row
                                            style={{
                                              gridColumn: time - left + 1,
                                            }}
                                            className={question ? "taken" : ""}
                                            key={i}
                                            title={question?.ask || "Available"}
                                            disabled={
                                              !question &&
                                              !demo &&
                                              (slot.user !== uid ||
                                                !!slot.locked)
                                            }
                                            onClick={() =>
                                              question
                                                ? launch("review", question.id)
                                                : launch("offer", slot.id)
                                            }
                                          >
                                            {question?.skill ||
                                              (slot.locked ? "Held" : "Free")}
                                          </Row>
                                        );
                                      },
                                    )}
                                  </div>
                                </div>
                              ))}
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="empty">No time offered yet.</p>
                )}
                <p className="note">
                  Each block is one minute. Scroll across to see later times.
                  Select an assignment to review the question.
                </p>
              </Box>
              <div className="columns">
                <div>{availability}</div>
                <div>{timeline}</div>
              </div>
            </>
          )}
          {view === "reviews" && (
            <>
              <div className="tools">
                <p>
                  {demo
                    ? "Practice answering as any reviewer."
                    : "Review next reserves this batch until the window ends. You can answer early."}
                </p>
                {demo && (
                  <NativeSelect
                    aria-label="Reviewer"
                    value={agent}
                    onChange={(e) => selectAgent(e.target.value)}
                  >
                    <option value="">All reviewers</option>
                    {Object.keys(t.members).map((id) => (
                      <option key={id} value={id}>
                        {title(id)}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </div>
              {!reviews.length && (
                <div className="block empty">
                  No upcoming decisions for you. Offer time or check the team
                  schedule.
                </div>
              )}
              {reviews.map(({ slot, items }) => (
                <Box className="block" key={slot.id}>
                  <div className="sectionHead">
                    {member(slot.user)}
                    <strong>
                      {fmt(slot.start)} – {fmt(slot.end)}
                    </strong>
                    <Btn
                      className="secondary"
                      disabled={busy}
                      onClick={() => begin(slot, items)}
                    >
                      Review next <ArrowRight />
                    </Btn>
                  </div>
                  {rows(items)}
                </Box>
              ))}
              <Box className="block">
                <div className="sectionHead">
                  <h2>Review history</h2>
                </div>
                {rows(
                  resolved.filter(
                    (x) => x.outcome !== "cancel" && (demo || x.by === uid),
                  ),
                  "Completed reviews will appear here.",
                )}
              </Box>
            </>
          )}
          {view === "team" && (
            <>
              <Box className="block">
                <div className="sectionHead">
                  <h2>
                    {t.name} · {Object.keys(t.members).length}
                  </h2>
                  {demo && (
                    <a href="#/app/signup">
                      Create a real team <ArrowUpRight />
                    </a>
                  )}
                </div>
                {Object.keys(t.members).map((id) => (
                  <div className="person" key={id}>
                    {member(id)}
                    <span className="weak">
                      {id === t.owner ? "Owner" : "Member"}
                      {id === uid ? " · You" : ""}
                    </span>
                    <div className="tags">
                      {[
                        ...new Set(
                          windows
                            .filter((w) => w.user === id)
                            .flatMap((o) => o.skills),
                        ),
                      ].map((s) => (
                        <Chip key={s} name={s} />
                      ))}
                    </div>
                    {owner && id !== uid && !demo && (
                      <Btn
                        className="icon"
                        aria-label={"Remove " + title(id)}
                        onClick={() => launch("remove", id)}
                      >
                        <Trash2 />
                      </Btn>
                    )}
                  </div>
                ))}
              </Box>
              {availability}
            </>
          )}
          {view === "insights" && (
            <>
              <p className="note">
                {demo
                  ? "Illustrative results from your demo session."
                  : "Workspace history · every member · all time"}{" "}
                Scheduled answers are estimates. Only recorded responses count
                as answers.
              </p>
              {summary}
              <div className="columns">
                <Box className="block insight">
                  <h2>Answers by deadline</h2>
                  <ProgressCircle
                    aria-label="Answers by deadline"
                    className="dial"
                    radius={62}
                    strokeWidth={11}
                    value={ontime.length}
                    max={statsDue.length || 1}
                  >
                    <strong>
                      {statsDue.length
                        ? Math.round((100 * ontime.length) / statsDue.length) +
                          "%"
                        : "—"}
                    </strong>
                  </ProgressCircle>
                  <p>
                    {ontime.length} on time out of {statsDue.length} due.
                    Cancelled requests excluded.
                  </p>
                </Box>
                <Box className="block insight">
                  <h2>Decision outcomes</h2>
                  <BarList
                    sortOrder="none"
                    data={[
                      {
                        name: "Answered on time",
                        value: done.filter((q) => !late(q)).length,
                      },
                      {
                        name: "Answered late",
                        value: done.filter(late).length,
                      },
                      {
                        name: "Needs discussion",
                        value: all.filter((q) => q.outcome === "discuss")
                          .length,
                      },
                      {
                        name: "Overdue",
                        value: open.filter((q) => q.due <= now).length,
                      },
                      {
                        name: "Cancelled",
                        value: all.filter((q) => q.outcome === "cancel").length,
                      },
                    ]}
                  />
                </Box>
              </div>
              <Box className="block">
                <div className="sectionHead">
                  <h2>History</h2>
                </div>
                {resolved.length ? (
                  <Timeline
                    className="history"
                    items={[...resolved]
                      .sort((a, b) => (b.at || 0) - (a.at || 0))
                      .map((x) => ({
                        title: x.ask,
                        description: [
                          outcome(x) + " by " + title(x.by),
                          x.answer,
                        ]
                          .filter(Boolean)
                          .join(" · "),
                        time: x.at
                          ? date(x.at / 60) + ", " + fmt(x.at / 60)
                          : undefined,
                        variant:
                          x.outcome === "answer"
                            ? "success"
                            : x.outcome === "discuss"
                              ? "pending"
                              : "secondary",
                      }))}
                  />
                ) : (
                  rows([], "No decisions have closed yet.")
                )}
              </Box>
            </>
          )}
        </main>
      </div>
      {notice && (
        <Notification
          className="notice"
          role="status"
          icon={<Check />}
          color="cobalt"
          withCloseButton={false}
        >
          {notice}
        </Notification>
      )}
      <Sheet
        opened={!!panel}
        title={
          type === "ask"
            ? q
              ? "Edit question"
              : "Ask a question"
            : type === "offer"
              ? w
                ? "Edit availability"
                : "Offer time"
              : type === "snapshot"
                ? "Private saves"
                : type === "invite"
                  ? "Invite a member"
                  : type === "remove"
                    ? "Remove member?"
                    : "Decision details"
        }
        close={close}
      >
        {panel && (
          <>
            {type === "snapshot" && demo && (
              <Suspense fallback="Opening…">
                <Account
                  board={{
                    questions: all
                      .filter((x) => !x.outcome)
                      .map((x) => ({ ...x, due: x.due - now })),
                    windows: windows.map((o) => ({
                      ...o,
                      start: o.start - now,
                      end: o.end - now,
                      reviewer: title(o.user),
                    })),
                    done: resolved.map((q) => ({
                      ask: q.ask,
                      answer: q.answer || q.outcome || "",
                      by: title(q.by),
                    })),
                  }}
                  load={(b: Board) => {
                    const out = initial();
                    out.questions = {};
                    out.windows = {};
                    b.questions.forEach((x, i) => {
                      out.questions[x.id] = {
                        ...x,
                        due: start + x.due,
                        created: start * 60 + i,
                        author: "me",
                      };
                    });
                    b.windows.forEach((o, i) => {
                      const user =
                        Object.keys(out.members).find(
                          (id) => title(id) === o.reviewer,
                        ) || "guest" + i;
                      out.members[user] = o.reviewer;
                      out.windows["slot" + i] = {
                        ...o,
                        user,
                        id: "slot" + i,
                        start: start + o.start,
                        end: start + o.end,
                      };
                    });
                    b.done.forEach((x, i) => {
                      out.questions["closed" + i] = {
                        id: "closed" + i,
                        ask: x.ask,
                        skill: "Archive",
                        due: start + 1,
                        created: start * 60,
                        author: "me",
                        outcome: "answer",
                        answer: x.answer,
                        by:
                          Object.keys(out.members).find(
                            (id) => out.members[id] === x.by,
                          ) || "me",
                      };
                    });
                    demo.load(out);
                    close();
                  }}
                />
              </Suspense>
            )}
            {type === "remove" && (
              <>
                <p>
                  {title(selected)} will lose access and their windows will be
                  removed. Past decisions stay in the workspace.
                </p>
                <Btn
                  className="danger"
                  disabled={busy}
                  onClick={() =>
                    act("remove", { id: selected }, "Member removed")
                  }
                >
                  Remove member
                </Btn>
              </>
            )}
            {type === "invite" && (
              <>
                <p>
                  Anyone signed in with this link can join once within 24 hours.
                  Share it privately. Members can see every decision.
                </p>
                {link && new Date(t.expires!).getTime() > Date.now() ? (
                  <>
                    <TextInput
                      aria-label="Invitation link"
                      readOnly
                      value={link}
                      onFocus={(e) => e.target.select()}
                    />
                    <div className="flex">
                      <Btn
                        className="primary"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(link);
                            notify("Copied");
                            show(null);
                          } catch {
                            warn("Select the link and copy it manually.");
                          }
                        }}
                      >
                        <Copy />
                        Copy invitation
                      </Btn>
                      <Btn
                        className="text"
                        disabled={busy}
                        onClick={() => act("revoke", {}, "Revoked")}
                      >
                        Revoke
                      </Btn>
                    </div>
                  </>
                ) : (
                  <Btn
                    className="primary"
                    disabled={busy}
                    onClick={async () => {
                      lock(true);
                      try {
                        await change("invite", {});
                        show({ ...panel, expected: t.revision + 1 });
                      } catch (e) {
                        warn((e as Error).message);
                      } finally {
                        lock(false);
                      }
                    }}
                  >
                    Create invitation link
                  </Btn>
                )}
              </>
            )}
            {type === "review" && q && (
              <>
                <h3 className="prompt">{q.ask}</h3>
                <p>{q.context}</p>
                <div className="flex">
                  <Chip name={q.skill} />
                  <span>
                    {title(q.author)} · Due {date(q.due)}, {fmt(q.due)}
                  </span>
                </div>
                {q.outcome ? (
                  <div className="callout">
                    <b>
                      {outcome(q)} · {title(q.by)} · {fmt((q.at || 0) / 60)}
                    </b>
                    <p>{q.answer}</p>
                    {saved("review", q.id)?.answer && (
                      <p>Your unsent draft: {saved("review", q.id)!.answer}</p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="callout">
                      {match ? (
                        <>
                          <b>
                            {title(match.slot.user)} · expected by{" "}
                            {fmt(match.finish)}
                          </b>
                          {moved(q.id)}
                          <p>
                            Matches {q.skill.toLowerCase()} and fits the offered
                            window.
                          </p>
                        </>
                      ) : (
                        <>
                          <b>{model.why(q)}</b>
                          {moved(q.id)}
                          <p>
                            Offer another window or ask the requester to adjust
                            the deadline.
                          </p>
                          {!!q.declined?.length && (
                            <p>
                              Declined by {q.declined.map(title).join(", ")}.
                            </p>
                          )}
                        </>
                      )}
                    </div>
                    {(canReview(q) || saved("review", q.id)?.answer) && (
                      <form noValidate onSubmit={submit}>
                        {!canReview(q) && (
                          <Alert color="orange">
                            This question is no longer assigned to you. Your
                            unsent answer is kept here.
                          </Alert>
                        )}
                        <Textarea
                          label={
                            <>
                              Answer as{" "}
                              {title(canReview(q) ? match!.slot.user : uid)}
                            </>
                          }
                          withAsterisk={false}
                          data-autofocus
                          key={q.id}
                          defaultValue={saved("review", q.id)?.answer}
                          error={issues.answer}
                          onChange={(e) => {
                            clear("answer");
                            keep("review", q.id, { answer: e.target.value });
                          }}
                          required
                          name="answer"
                          maxLength={400}
                          placeholder="Share your decision…"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                              e.currentTarget.form?.requestSubmit();
                          }}
                        />

                        <div className="flex">
                          <Btn
                            disabled={busy || !canReview(q)}
                            className="primary"
                          >
                            <Send />
                            Answer
                          </Btn>
                          {["discuss", "decline"].map((c) => (
                            <Btn
                              type="button"
                              disabled={busy || !canReview(q)}
                              className="text"
                              key={c}
                              onClick={() =>
                                act(
                                  c,
                                  { id: q.id, window: match!.slot.id },
                                  c === "decline"
                                    ? "Declined and replanned"
                                    : "Sent to discussion",
                                )
                              }
                            >
                              {c === "discuss" ? "Discuss" : "Decline"}
                            </Btn>
                          ))}
                        </div>
                      </form>
                    )}
                    <div className="flex extra">
                      {!match?.slot.locked && (demo || q.author === uid) && (
                        <Btn
                          className="secondary"
                          onClick={() => launch("ask", q.id)}
                        >
                          Edit question
                        </Btn>
                      )}
                      {!match &&
                        !!q.declined?.length &&
                        (demo || q.author === uid) && (
                          <Btn
                            disabled={busy}
                            className="secondary"
                            onClick={() =>
                              act(
                                "retry",
                                { id: q.id },
                                "Asked again · replanned",
                              )
                            }
                          >
                            Ask declined reviewers again
                          </Btn>
                        )}
                      {!match && (
                        <Btn
                          className="secondary"
                          onClick={() => launch("offer")}
                        >
                          Offer time
                        </Btn>
                      )}
                      {!match?.slot.locked &&
                        (demo || owner || q.author === uid) && (
                          <Btn
                            disabled={busy}
                            className="text"
                            onClick={() =>
                              act("cancel", { id: q.id }, "Cancelled")
                            }
                          >
                            Cancel request
                          </Btn>
                        )}
                    </div>
                  </>
                )}
              </>
            )}
            {(type === "offer" || type === "ask") && (
              <form
                key={type}
                noValidate
                onSubmit={submit}
                onChange={(e) => {
                  if (type !== "ask") return;
                  const f = new FormData(e.currentTarget);
                  keep("ask", selected, {
                    ask: String(f.get("ask")),
                    context: String(f.get("context")),
                    skill: String(f.get("skill")),
                  });
                }}
              >
                {type === "ask" ? (
                  <>
                    <TextInput
                      label="Question"
                      withAsterisk={false}
                      data-autofocus
                      name="ask"
                      required
                      maxLength={140}
                      defaultValue={saved("ask", selected)?.ask ?? q?.ask}
                      placeholder="What needs a quick decision?"
                      error={issues.ask}
                      onChange={() => clear("ask")}
                    />

                    <Textarea
                      label="Context (optional)"
                      name="context"
                      maxLength={400}
                      defaultValue={
                        saved("ask", selected)?.context ?? q?.context
                      }
                      placeholder="Add what the reviewer needs to know"
                    />

                    <NativeSelect
                      label="Skill"
                      name="skill"
                      defaultValue={saved("ask", selected)?.skill ?? q?.skill}
                    >
                      {skills.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </NativeSelect>
                  </>
                ) : (
                  <>
                    {demo ? (
                      <NativeSelect
                        label="Reviewer"
                        name="who"
                        defaultValue={w?.user || "me"}
                      >
                        {Object.keys(t.members).map((id) => (
                          <option key={id} value={id}>
                            {title(id)}
                          </option>
                        ))}
                      </NativeSelect>
                    ) : (
                      <p>
                        Offer up to five minutes for quick answers as {name}.
                      </p>
                    )}
                    <fieldset
                      aria-describedby={
                        issues.skills ? "skills-error" : undefined
                      }
                    >
                      <legend>Skills</legend>
                      {skills.map((s) => (
                        <Checkbox
                          key={s}
                          name="skills"
                          value={s}
                          label={s}
                          defaultChecked={w?.skills.includes(s)}
                          onChange={() => clear("skills")}
                        />
                      ))}
                      {issues.skills && (
                        <p className="fieldError" id="skills-error">
                          {issues.skills}
                        </p>
                      )}
                    </fieldset>
                  </>
                )}
                <TextInput
                  label={
                    <span className="between when">
                      {type === "ask" ? "Due in minutes" : "Start in minutes"}
                      <b>
                        {Number.isNaN(when)
                          ? ""
                          : date(when) + " · " + fmt(when)}
                      </b>
                    </span>
                  }
                  withAsterisk={false}
                  type="number"
                  required
                  name="minutes"
                  min={type === "ask" ? 1 : 0}
                  max={type === "ask" ? 1440 : 1439}
                  value={Number.isNaN(mins) ? "" : mins}
                  error={issues.minutes}
                  onChange={(e) => pick(e.target.valueAsNumber)}
                />
                <div className="filters">
                  {[1, 3, 6, 15, 60].map((n) => (
                    <Toggle
                      key={n}
                      pressed={mins === n}
                      onClick={() => pick(n)}
                    >
                      +{n}m
                    </Toggle>
                  ))}
                </div>
                {type === "offer" && (
                  <TextInput
                    label="Minutes offered"
                    withAsterisk={false}
                    type="number"
                    min={1}
                    max={5}
                    name="length"
                    required
                    defaultValue={w ? w.end - w.start : 2}
                    error={issues.length}
                    onChange={() => clear("length")}
                  />
                )}
                <small>
                  {demo
                    ? "Changes stay in this demo."
                    : "Everyone in this workspace can see the details."}{" "}
                  One minute per decision.
                </small>
                <div className="between">
                  <Btn disabled={busy} className="primary">
                    {busy
                      ? "Saving…"
                      : selected
                        ? "Save changes"
                        : type === "ask"
                          ? "Submit question"
                          : "Add window"}
                    <ArrowRight />
                  </Btn>
                  {type === "offer" && selected && (
                    <Btn
                      className="text"
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        act("withdraw", { id: selected }, "Window removed")
                      }
                    >
                      Withdraw
                    </Btn>
                  )}
                </div>
              </form>
            )}
            {err && (
              <Alert color="red">
                {err}{" "}
                {panel.expected !== t.revision && (
                  <Btn
                    type="button"
                    className="text"
                    onClick={() => {
                      show({ ...panel, expected: t.revision });
                      warn("");
                    }}
                  >
                    Keep draft and use latest revision
                  </Btn>
                )}
              </Alert>
            )}
          </>
        )}
      </Sheet>
    </div>
  );
}
