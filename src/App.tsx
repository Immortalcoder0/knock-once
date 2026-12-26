import { lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Play,
  CornerDownRight,
  ArrowLeft,
  Clock3,
  Sun,
  X,
} from "lucide-react";
import { Logo, Workspace } from "./Workspace";
import { initial, simulate, type Team, schedule, start } from "./model";
import "@fontsource-variable/manrope";
import { Btn, Interface } from "./ui";
import "./product.css";
const Cloud = lazy(() => import("./Cloud"));
function Home() {
  const [smart, select] = useState(true);
  const sample = initial(),
    p = schedule(sample, start, !smart);
  return (
    <div className="home">
      <nav>
        <Logo />
        <a className="demoLink" href="#/demo/overview">
          Interactive demo
        </a>
        <a href="#/app/login">Sign in</a>
        <a className="button button--primary primary" href="#/app/signup">
          Get started <ArrowUpRight />
        </a>
      </nav>
      <main>
        <div className="pitch">
          <div className="over">
            <span className="pulse" />
            Team decision planner
          </div>
          <h1>
            Fewer pings.
            <br />
            <em>More flow.</em>
          </h1>
          <p>
            Ask once. Knock Once groups quick questions into the time your
            teammates offer, so you get answers without breaking their focus.
          </p>
          <div className="flex">
            <a
              className="button button--primary primary"
              href="#/demo/overview"
            >
              <Play />
              Try the demo
            </a>
            <a className="button button--outline secondary" href="#/app/signup">
              Create workspace <ArrowRight />
            </a>
          </div>
        </div>
        <section
          className="poster"
          aria-label="Interactive scheduling comparison"
        >
          <div className="posterHead">
            <span>LAUNCH DAY &nbsp; / &nbsp; 09:00</span>
            <Sun />
          </div>
          <div className="posterBody">
            <div className="paper">
              <div className="stamp">
                <Logo /> <span>01 / 04</span>
              </div>
              <h2>Morning check-in</h2>
              {sample &&
                p.all.map((q) => {
                  const a = p.assignments.get(q.id);
                  return (
                    <div
                      key={q.id}
                      className={"paperline " + (!a ? "late" : "")}
                    >
                      <span>{a ? <Check /> : <X />}</span>
                      {q.skill}
                      <b>
                        {a
                          ? sample.members[a.slot.user].split(" ")[0]
                          : "Unassigned"}
                      </b>
                      <small>{a ? fmtSmall(a.finish) : "—"}</small>
                    </div>
                  );
                })}
            </div>
            <div className="seal" aria-live="polite">
              <b>{p.covered}/4</b>covered
            </div>
          </div>
          <Btn className="togglePlan" onClick={() => select(!smart)}>
            <span className={smart ? "on" : ""}>Optimized</span>
            <span className={!smart ? "on" : ""}>First available</span>
          </Btn>
        </section>
      </main>
      <div className="process">
        {[
          ["Ask once", "Name the skill and when you need an answer."],
          ["Find a window", "Match questions to available reviewers."],
          ["Decide together", "Answer a batch in one focused check-in."],
        ].map(([h, copy], i) => (
          <section key={h}>
            <span>0{i + 1}</span>
            <div>
              <h3>{h}</h3>
              <p>{copy}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
const fmtSmall = (f: number) => "09:" + String(f - start).padStart(2, "0");
function Demo({ page }: { page: string }) {
  const [past, setPast] = useState<Team[]>([]),
    [team, set] = useState(initial()),
    [step, stage] = useState(0);
  function replace(t: Team, i = -1) {
    setPast([...past.slice(-19), team]);
    set(t);
    stage(i);
  }
  return (
    <Workspace
      page={page}
      team={team}
      uid="me"
      change={async (c, p) => replace(simulate(team, c, p))}
      demo={{
        step,
        reset: (i) => replace(initial(i), i),
        undo: past.length
          ? () => {
              set(past.at(-1)!);
              stage(-1);
              setPast(past.slice(0, -1));
            }
          : undefined,
        load: (t) => replace(t),
      }}
    />
  );
}
function App() {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    function move() {
      set(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", move);
    return () => window.removeEventListener("hashchange", move);
  }, []);
  const route = hash.replace(/^#\/?/, "").split("/");
  if (route[0] === "demo") return <Demo page={route[1]} />;
  if (route[0] === "app" || new URLSearchParams(location.search).has("token"))
    return (
      <Suspense
        fallback={
          <div className="center">
            <Logo />
            Opening workspace…
          </div>
        }
      >
        <Cloud route={route} />
      </Suspense>
    );
  return <Home />;
}
createRoot(document.getElementById("root")!).render(
  <Interface>
    <App />
  </Interface>,
);
