import { lazy, Suspense } from "react";
import { Alert, Btn, Sheet } from "../ui";
import { useWorkspace } from "./context";
import { AvailabilityPanel } from "./panels/Availability";
import { InvitePanel } from "./panels/Invite";
import { QuestionPanel } from "./panels/Question";
import { RemovePanel } from "./panels/Remove";
import { ReviewPanel } from "./panels/Review";
import { WorkspaceSettingsPanel } from "./panels/WorkspaceSettings";
import type { PanelType } from "./useWorkspaceState";

// These two talk to the backend directly, so the demo loads them on demand.
const AccountPanel = lazy(() => import("./panels/Account"));
const SnapshotPanel = lazy(() => import("./panels/Snapshot"));

const titles: Record<PanelType, string> = {
  ask: "Ask a question",
  offer: "Offer time",
  review: "Decision details",
  invite: "Invite a member",
  remove: "Remove member?",
  snapshot: "Private saves",
  account: "Your account",
  settings: "Workspace settings",
};

export function Dialog() {
  const { panel, team, owner, closePanel } = useWorkspace();
  const type = panel?.type;
  const id = panel?.id ?? "";
  let title = type ? titles[type] : "";
  if (type === "ask" && team.questions[id]) title = "Edit question";
  if (type === "offer" && team.windows[id]) title = "Edit availability";
  if (type === "settings" && !owner) title = "Leave workspace?";
  return (
    <Sheet opened={!!panel} title={title} close={closePanel}>
      {type && (
        <>
          <Suspense fallback="Opening…">
            <Content key={type + id} type={type} id={id} />
          </Suspense>
          <ChangeError />
        </>
      )}
    </Sheet>
  );
}

function Content({ type, id }: { type: PanelType; id: string }) {
  const { team } = useWorkspace();
  switch (type) {
    case "ask":
      return <QuestionPanel id={id} />;
    case "offer":
      return <AvailabilityPanel id={id} />;
    case "review":
      return team.questions[id] ? (
        <ReviewPanel question={team.questions[id]} />
      ) : null;
    case "invite":
      return <InvitePanel />;
    case "remove":
      return <RemovePanel id={id} />;
    case "snapshot":
      return <SnapshotPanel />;
    case "account":
      return <AccountPanel />;
    case "settings":
      return <WorkspaceSettingsPanel />;
  }
}

/** A refused change, with a way to retry it on top of the latest version. */
function ChangeError() {
  const { error, panel, team, adoptLatestRevision } = useWorkspace();
  if (!error || !panel) return null;
  return (
    <Alert color="red">
      {error}{" "}
      {panel.expected !== team.revision && (
        <Btn className="text" onClick={adoptLatestRevision}>
          Keep draft and use latest revision
        </Btn>
      )}
    </Alert>
  );
}
