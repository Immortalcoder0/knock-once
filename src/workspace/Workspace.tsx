import { useEffect, type ComponentType } from "react";
import { ArrowRight, Check, ChevronRight, Menu } from "lucide-react";
import { fmt } from "../model";
import { Alert, Btn, Notification, Row } from "../ui";
import { WorkspaceContext } from "./context";
import { DemoWalkthrough } from "./DemoWalkthrough";
import { Dialog } from "./Dialog";
import { PageHead } from "./PageHead";
import { Sidebar } from "./Sidebar";
import { useWorkspaceState, type WorkspaceProps } from "./useWorkspaceState";
import { DecisionsView } from "./views/Decisions";
import { InsightsView } from "./views/Insights";
import { OverviewView } from "./views/Overview";
import { ReviewsView } from "./views/Reviews";
import { ScheduleView } from "./views/Schedule";
import { TeamView } from "./views/Team";

const views: Record<string, ComponentType> = {
  overview: OverviewView,
  inbox: DecisionsView,
  schedule: ScheduleView,
  reviews: ReviewsView,
  team: TeamView,
  insights: InsightsView,
};

/** One team's workspace. The demo and signed-in teams share this screen. */
export function Workspace(props: WorkspaceProps) {
  const state = useWorkspaceState(props);
  const { team, demo, view, current, base, now, connection, dueNow, notice } =
    state;
  const { menuOpen, setMenuOpen } = state;
  const View = views[view];
  const syncLabel = demo
    ? "Simulation"
    : connection
      ? "Offline"
      : state.paused
        ? "Paused"
        : "Live";

  useEffect(() => {
    document.title = `${current[1]} · ${team.name} · Knock Once`;
  }, [current, team.name]);

  return (
    <WorkspaceContext.Provider value={state}>
      <div className={"shell " + (menuOpen ? "expanded" : "")}>
        {menuOpen && (
          <Row
            className="scrim"
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation"
          />
        )}
        <Sidebar />
        <div className="desk">
          <header>
            <Btn
              className="icon hamburger"
              aria-label="Navigation"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </Btn>
            <span className="crumb">
              {team.name}
              <ChevronRight />
            </span>
            {current[1]}
            <div className="spacer" />
            <span className="live">
              <i />
              {syncLabel}
            </span>
            <time>{fmt(now)}</time>
          </header>
          <main>
            {connection && (
              <Alert color="red">{connection} · Reconnecting…</Alert>
            )}
            <DemoWalkthrough />
            {dueNow && !demo && view !== "reviews" && (
              <a className="due" href={base + "reviews"}>
                Your check-in is open · {dueNow.items.length} waiting{" "}
                <ArrowRight />
              </a>
            )}
            <PageHead />
            <View />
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
        <Dialog />
      </div>
    </WorkspaceContext.Provider>
  );
}
