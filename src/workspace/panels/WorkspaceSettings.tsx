import { useState, type FormEvent } from "react";
import { Btn, TextInput } from "../../ui";
import { useWorkspace } from "../context";
import { useFieldErrors } from "../useFieldErrors";

export function WorkspaceSettingsPanel() {
  const { team, owner } = useWorkspace();
  return owner ? (
    <>
      <RenameForm />
      <DeleteWorkspace key={team.id} />
    </>
  ) : (
    <LeaveWorkspace />
  );
}

function RenameForm() {
  const { team, busy, submitChange } = useWorkspace();
  const { errors, validate, clear } = useFieldErrors();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = String(
      new FormData(e.currentTarget).get("title") || "",
    ).trim();
    if (
      validate(
        e.currentTarget,
        title ? {} : { title: "Enter a workspace name." },
      )
    )
      void submitChange("rename", { title }, "Workspace renamed");
  }
  return (
    <form noValidate onSubmit={submit}>
      <TextInput
        label="Workspace name"
        withAsterisk={false}
        name="title"
        maxLength={48}
        defaultValue={team.name}
        error={errors.title}
        onChange={() => clear("title")}
      />
      <Btn className="primary" disabled={busy}>
        Save name
      </Btn>
    </form>
  );
}

function DeleteWorkspace() {
  const { team, busy, submitChange } = useWorkspace();
  const [typed, setTyped] = useState("");
  return (
    <section className="dangerZone">
      <h3>Delete workspace</h3>
      <p>
        This permanently removes every question, answer and time window for all
        members. It can’t be undone.
      </p>
      <TextInput
        label={`Type ${team.name} to confirm`}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
      />
      <Btn
        className="danger"
        disabled={busy || typed.trim() !== team.name}
        onClick={() => submitChange("delete", {}, "Workspace deleted")}
      >
        Delete workspace
      </Btn>
    </section>
  );
}

function LeaveWorkspace() {
  const { team, busy, submitChange } = useWorkspace();
  return (
    <>
      <p>
        You’ll lose access to {team.name} and your time windows will be removed.
        Questions and answers you wrote stay with the team. You’ll need a new
        invitation to come back.
      </p>
      <Btn
        className="danger"
        disabled={busy}
        onClick={() => submitChange("leave", {}, "You left the workspace")}
      >
        Leave workspace
      </Btn>
    </>
  );
}
