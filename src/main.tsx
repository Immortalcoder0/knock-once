import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  lazy,
  Suspense,
} from "react";
import { createRoot } from "react-dom/client";
import {
  BellRing,
  Check,
  ChevronRight,
  Clock3,
  History,
  Plus,
  RotateCcw,
  Undo2,
  X,
  Pencil,
  Sun,
  Layers,
  Tag,
  Image,
  Truck,
  Type,
  Code,
  Settings,
  Cloud,
  Lightbulb,
  ArrowRight,
  TriangleAlert,
} from "lucide-react";
import { Board, seed, skills, time, plan, validate, reason } from "./planner";
import "@fontsource-variable/manrope";
import "./style.css";
import "./refinements.css";
const Account = lazy(() => import("./Account"));
const icons = [Type, Image, Tag, Truck, Code, Settings];
function Badge({ skill }: { skill: string }) {
  const i = skills.indexOf(skill),
    Icon = icons[i] || Tag;
  return (
    <span className={"badge c" + i}>
      <Icon size={19} />
    </span>
  );
}
import { Dawn } from "./Dawn";
function MinuteField({
  name,
  initial,
}: {
  name: "start" | "due";
  initial: number;
}) {
  const [minute, setMinute] = useState(String(initial));
  const min = name === "due" ? 1 : 0,
    max = min + 1439;
  return (
    <div className="timer">
      <label>
        <span>
          {name === "due" ? "Answer needed by" : "Available from"}{" "}
          <strong>
            {minute && +minute >= min && +minute <= max ? time(+minute) : "—"}
          </strong>
        </span>
        <input
          required
          type="number"
          name={name}
          min={min}
          max={max}
          value={minute}
          onChange={(e) => setMinute(e.target.value)}
        />
      </label>
      <div className="quick">
        {[3, 6, 9, 15].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={+minute === n}
            onClick={() => setMinute(String(n))}
          >
            +{n} min
          </button>
        ))}
      </div>
      <p>Minutes from the 9:00 AM start.</p>
    </div>
  );
}
type Modal = {
  kind: "question" | "window" | "review" | "account" | "history";
  index: number;
};
function App() {
  const [b, set] = useState(seed()),
    [history, remember] = useState<Board[]>([]),
    [first, mode] = useState(false),
    [modal, open] = useState<Modal | null>(null),
    [error, warn] = useState(""),
    [step, stage] = useState(0);
  const [active, highlight] = useState(-1);
  const track = (i: number) => ({
    onMouseEnter: () => highlight(i),
    onMouseLeave: () => highlight(-1),
    onFocus: () => highlight(i),
    onBlur: () => highlight(-1),
  });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    warn("");
  }, [modal]);
  function close() {
    dialog.current?.close();
    open(null);
  }
  function show(kind: Modal["kind"], index = -1) {
    open({ kind, index });
  }
  function update(next: Board, s = -1) {
    try {
      validate(next);
    } catch (e) {
      warn((e as Error).message);
      return;
    }
    remember((h) => [...h.slice(-19), b]);
    highlight(-1);
    set(next);
    stage(s);
    close();
  }
  const { questions: q, windows: w } = b;
  const p = useMemo(() => plan(b, first), [b, first]);
  const other = useMemo(() => plan(b, !first), [b, first]);
  const idx = modal?.index ?? -1,
    t = q[idx],
    v = w[idx];
  const slots = w
    .map((o, j) => ({ o, j, batch: p.groups[j] }))
    .sort((a, b) => a.o.start - b.o.start);
  const missed = q.filter((_, i) => !p.groups.flat().includes(i));
  const reviewer = t && slots.find((a) => a.batch.includes(idx))?.o;
  function review(answer: string) {
    if (!reviewer) return;
    update({
      ...b,
      questions: q.filter((x) => x !== t),
      done: [{ ask: t.ask, answer, by: reviewer.reviewer }, ...b.done],
    });
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget),
      get = (k: string) => String(data.get(k) || "").trim();
    if (modal?.kind === "review") {
      if (!get("answer")) return warn("Write an answer first.");
      return review(get("answer"));
    }
    if (modal?.kind === "question") {
      const item = {
        id: t?.id || crypto.randomUUID(),
        ask: get("ask"),
        context: get("context"),
        skill: get("skill"),
        due: +get("due"),
      };
      if (t?.skill === item.skill)
        Object.assign(item, { declined: t.declined });
      const questions = q.slice();
      questions[idx < 0 ? q.length : idx] = item;
      update({ ...b, questions });
    } else {
      const windows = w.slice();
      windows[idx < 0 ? w.length : idx] = {
        reviewer: get("name"),
        start: +get("start"),
        end: +get("start") + Number(get("length")),
        skills: data.getAll("skills").map(String),
      };
      update({ ...b, windows });
    }
  }
  return (
    <>
      <header>
        <nav>
          <strong className="logo">
            <span>
              <BellRing size={21} />
            </span>
            Knock Once
          </strong>
          <div className="actions">
            <button className="link" onClick={() => show("history")}>
              <History />
              Answers {b.done.length || ""}
            </button>
            <button onClick={() => show("account")}>
              <Cloud />
              My plans
            </button>
          </div>
        </nav>
      </header>
      <main>
        <section className="hero">
          <Dawn />
          <div className="intro">
            <small>
              <Sun />
              Launch day &nbsp; / &nbsp; 9:00 AM · Simulation
            </small>
            <h1>Launch morning</h1>
            <p>
              {step === 0
                ? "Four quick decisions. Two busy reviewers. Can every deadline fit?"
                : step === 1
                  ? "Pricing is due at 9:03. Who can take it before Sam starts?"
                  : step === 2
                    ? "One minute from Aya puts the launch back on track."
                    : "Match each decision to a teammate before its deadline."}
            </p>
          </div>
        </section>
        <section className="bar">
          <div className="steps">
            {["Original plan", "Earlier deadline", "Add Aya’s minute"].map(
              (s, i) => (
                <button
                  key={s}
                  aria-pressed={step === i}
                  onClick={() => {
                    update(seed(i), i);
                    mode(false);
                  }}
                >
                  <b>{i + 1}</b>
                  {s}
                </button>
              ),
            )}
          </div>
          <div className="actions">
            <button
              className="link"
              disabled={!history.length}
              onClick={() => {
                set(history.at(-1)!);
                remember(history.slice(0, -1));
                stage(-1);
              }}
            >
              <Undo2 />
              Undo
            </button>
            <button
              className="link"
              onClick={() => {
                update(seed(), 0);
                mode(false);
              }}
            >
              <RotateCcw />
              Reset
            </button>
          </div>
        </section>
        <a className="jump" href="#result" aria-live="polite">
          {p.covered} of {q.length} covered · {p.bundles} check-ins ·{" "}
          {missed.length} unassigned <ArrowRight />
        </a>
        <div className="grid" id="questions">
          <section className="panel">
            <div className="row head">
              <h2>
                Questions <i>{q.length}</i>
              </h2>
              <button
                title={
                  q.length >= 8 ? "Limit of eight questions" : "Ask a question"
                }
                disabled={q.length >= 8}
                onClick={() => show("question")}
              >
                <Plus />
                Ask
              </button>
            </div>
            {q.map((item, i) => (
              <button
                key={item.id}
                className={
                  "question" +
                  (active === i ? " paired" : "") +
                  (missed.includes(item) ? " missing" : "")
                }
                {...track(i)}
                onClick={() => show("question", i)}
              >
                <Badge skill={item.skill} />
                <span className="grow">
                  {item.ask}
                  <span className="meta">
                    {item.skill} <span>·</span> <Clock3 /> Due {time(item.due)}
                  </span>
                </span>
                <ChevronRight />
              </button>
            ))}
            {!q.length && (
              <p className="blank">
                All clear. Ask a quick question to start a plan.
              </p>
            )}
            <div className="row head bottom">
              <h2>Availability</h2>
              <button onClick={() => show("window")} disabled={w.length >= 6}>
                <Plus />
                Offer time
              </button>
            </div>
            {slots.map(({ o, j }) => (
              <button
                key={j}
                className="person"
                onClick={() => show("window", j)}
              >
                <span className={"avatar a" + j}>{o.reviewer[0]}</span>
                <span className="grow">
                  {o.reviewer}
                  <span className="meta">{o.skills.join(" · ")}</span>
                </span>
                <span className="hours">
                  {time(o.start).replace(/ (AM|PM)$/, (a) =>
                    time(o.end).endsWith(a) ? "" : a,
                  )}
                  –{time(o.end)}
                </span>
                <Pencil />
              </button>
            ))}
            {!w.length && (
              <p className="blank">Offer time to cover a question.</p>
            )}
          </section>
          <section className="panel right" id="result">
            <div className="row head">
              <h2>Review plan</h2>
              <div className="switch">
                {["Optimized", "First available"].map((label, i) => (
                  <button
                    aria-pressed={first === !!i}
                    key={label}
                    onClick={() => mode(!!i)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="metrics" aria-live="polite">
              {[
                [p.covered + " / " + q.length, "Covered"],
                [p.bundles, "Check-ins"],
                [missed.length, "Unassigned"],
              ].map(([n, l], i) => (
                <div key={l} className={i === 2 && missed.length ? "bad" : ""}>
                  <strong>{n}</strong>
                  {l}
                </div>
              ))}
            </div>
            {missed.map((item) => (
              <button
                key={item.id}
                className="alert"
                onClick={() => show("question", q.indexOf(item))}
              >
                <TriangleAlert />
                <span>
                  {item.ask}
                  <br />
                  {reason(item, w)} Edit question →
                </span>
              </button>
            ))}
            <div className="timeline" key={JSON.stringify(p.groups)}>
              {slots
                .filter((x) => x.batch.length)
                .map(({ o, j, batch }) => (
                  <div key={j} className="bundle">
                    <div className="row">
                      <span className={"avatar a" + j}>{o.reviewer[0]}</span>
                      <strong className="grow">{o.reviewer}</strong>
                      <span className="hours">
                        {time(o.start)} – {time(o.start + batch.length)}
                      </span>
                    </div>
                    <div className="tasks">
                      {batch.map((i, k) => (
                        <button
                          key={q[i].id}
                          className={active === i ? "paired" : ""}
                          {...track(i)}
                          onClick={() => show("review", i)}
                        >
                          <span
                            className={"dot c" + skills.indexOf(q[i].skill)}
                          />
                          <span className="grow">{q[i].ask}</span>
                          <span className="hours">{time(o.start + k + 1)}</span>
                          <ChevronRight />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
            <a className="jump back" href="#questions">
              Edit questions and availability ↑
            </a>
            <aside>
              <Lightbulb />
              <div>
                <strong>
                  {first ? "First available" : "Why this plan works"}
                </strong>
                <p>
                  {step === 0
                    ? first
                      ? "Sam takes copy first, leaving no room for pickup. Switch to Optimized to move a flexible question."
                      : "Jo takes copy so Sam has time for both pricing and pickup. That covers one more question than first available."
                    : missed.length
                      ? "Try offering earlier time or changing a deadline."
                      : step === 2
                        ? "Aya covers pricing by 9:03. A third check-in keeps every deadline intact."
                        : first
                          ? "Each question takes the earliest free slot in arrival order."
                          : "The planner prioritizes deadlines, then fewer check-ins, then earlier answers."}{" "}
                  {step !== 0 &&
                    "The other strategy covers " +
                      other.covered +
                      " of " +
                      q.length +
                      "."}
                </p>
              </div>
            </aside>
          </section>
        </div>
        <footer>
          <Layers />
          One minute per decision. Select a scheduled question to rehearse an
          answer.
        </footer>
      </main>
      <dialog ref={dialog} onCancel={close} aria-labelledby="title">
        {modal && (
          <>
            <div className="row">
              <h2 id="title">
                {
                  {
                    question: t ? "Edit question" : "Ask a question",
                    window: v ? "Edit availability" : "Offer time",
                    review: "Review decision",
                    history: "Practice answers",
                    account: "My plans",
                  }[modal.kind]
                }
              </h2>
              <button aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {modal.kind === "history" ? (
              <>
                {!b.done.length && (
                  <p>
                    Choose a question in the review plan to practice answering.
                  </p>
                )}
                {b.done.map((d, i) => (
                  <article key={i}>
                    <b>{d.ask}</b>
                    <p>
                      {d.by} · {d.answer}
                    </p>
                  </article>
                ))}
              </>
            ) : modal.kind === "account" ? (
              <Suspense fallback="Opening…">
                <Account board={b} load={update} />
              </Suspense>
            ) : (
              <form onSubmit={save}>
                {modal.kind === "question" ? (
                  <>
                    <label>
                      Question
                      <input
                        name="ask"
                        required
                        maxLength={140}
                        defaultValue={t?.ask}
                      />
                    </label>
                    <label>
                      Context (optional)
                      <textarea
                        maxLength={400}
                        name="context"
                        defaultValue={t?.context}
                      />
                    </label>
                    <label>
                      Skill
                      <select name="skill" defaultValue={t?.skill}>
                        {skills.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <MinuteField name="due" initial={t?.due ?? 10} />
                  </>
                ) : modal.kind === "window" ? (
                  <>
                    <label>
                      Reviewer
                      <input
                        required
                        name="name"
                        maxLength={24}
                        defaultValue={v?.reviewer}
                      />
                    </label>
                    <MinuteField name="start" initial={v?.start ?? 1} />
                    <label>
                      Minutes offered
                      <input
                        required
                        type="number"
                        name="length"
                        min="1"
                        max="5"
                        defaultValue={v ? v.end - v.start : 2}
                      />
                    </label>
                    <fieldset>
                      <legend>Skills</legend>
                      {skills.map((s) => (
                        <label key={s}>
                          <input
                            type="checkbox"
                            name="skills"
                            value={s}
                            defaultChecked={v?.skills.includes(s)}
                          />
                          {s}
                        </label>
                      ))}
                    </fieldset>
                  </>
                ) : (
                  <>
                    <h3>{t.ask}</h3>
                    <span className="reviewerInfo">
                      <Clock3 /> Due {time(t.due)} · {t.skill}
                    </span>
                    <p>{t.context}</p>
                    <p>
                      {reviewer?.reviewer} offers {t.skill.toLowerCase()} before{" "}
                      {time(t.due)}. Practice answers remove the question and
                      replan the remaining simulation.
                    </p>
                    <label>
                      Answer
                      <textarea required name="answer" maxLength={400} />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          ...b,
                          questions: q.map((x) =>
                            x !== t
                              ? x
                              : {
                                  ...x,
                                  declined: [
                                    ...(x.declined || []),
                                    reviewer!.reviewer.toLowerCase(),
                                  ],
                                },
                          ),
                        })
                      }
                    >
                      Decline and replan
                    </button>{" "}
                    <button
                      type="button"
                      onClick={() => review("Needs discussion")}
                    >
                      Needs discussion
                    </button>
                  </>
                )}
                {error && <p role="alert">{error}</p>}
                <div className="row controls">
                  {idx >= 0 && modal.kind !== "review" && (
                    <button
                      type="button"
                      onClick={() =>
                        update(
                          modal.kind === "question"
                            ? { ...b, questions: q.filter((x) => x !== t) }
                            : { ...b, windows: w.filter((o) => o !== v) },
                        )
                      }
                    >
                      Remove
                    </button>
                  )}
                  <button className="primary">
                    {modal.kind === "review" ? "Save answer" : "Save changes"}
                    <Check />
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
