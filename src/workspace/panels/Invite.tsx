import { Copy } from "lucide-react";
import { Btn, TextInput } from "../../ui";
import { useWorkspace } from "../context";

export function InvitePanel() {
  const {
    team,
    closePanel,
    submitChange,
    createInvite,
    setError,
    busy,
    setNotice,
  } = useWorkspace();
  const link = team.invite
    ? location.origin + location.pathname + "#/app/join/" + team.invite
    : "";
  return (
    <>
      <p>
        Anyone signed in with this link can join once within 24 hours. Share it
        privately. Members can see every decision.
      </p>
      {link && new Date(team.expires!).getTime() > Date.now() ? (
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
                  setNotice("Copied");
                  closePanel();
                } catch {
                  setError("Select the link and copy it manually.");
                }
              }}
            >
              <Copy />
              Copy invitation
            </Btn>
            <Btn
              className="text"
              disabled={busy}
              onClick={() => submitChange("revoke", {}, "Revoked")}
            >
              Revoke
            </Btn>
          </div>
        </>
      ) : (
        <Btn className="primary" disabled={busy} onClick={createInvite}>
          Create invitation link
        </Btn>
      )}
    </>
  );
}
