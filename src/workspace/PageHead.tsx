import { Download, Settings, UserPlus } from "lucide-react";
import { date } from "../model";
import { Btn } from "../ui";
import { AskButton, OfferButton } from "./blocks";
import { useWorkspace } from "./context";
import { exportTotals } from "./exportTotals";

function greeting(minute: number) {
  const hour = new Date(minute * 60000).getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}

export function PageHead() {
  const { view, current, demo, now, uid, nameOf } = useWorkspace();
  const place = demo
    ? "Example team"
    : Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="pagehead">
      <div>
        <div className="over">
          {date(now)} · {place}
        </div>
        <h1>
          {view === "overview"
            ? `Good ${greeting(now)}, ${nameOf(uid).split(" ")[0]}.`
            : current[1]}
        </h1>
      </div>
      <PageAction />
    </div>
  );
}

function PageAction() {
  const state = useWorkspace();
  const { view, demo, owner, openPanel } = state;
  if (view === "insights")
    return (
      <Btn className="secondary" onClick={() => exportTotals(state)}>
        <Download />
        Export totals
      </Btn>
    );
  if (view === "reviews") return <OfferButton />;
  if (view !== "team") return <AskButton />;
  if (demo) return null;
  return (
    <div className="flex">
      <Btn className="secondary" onClick={() => openPanel("settings")}>
        <Settings />
        {owner ? "Workspace settings" : "Leave workspace"}
      </Btn>
      {owner && (
        <Btn className="primary" onClick={() => openPanel("invite")}>
          <UserPlus />
          Invite member
        </Btn>
      )}
    </div>
  );
}
