import { Btn } from "../../ui";
import { useWorkspace } from "../context";

export function RemovePanel({ id }: { id: string }) {
  const { nameOf, submitChange, busy } = useWorkspace();
  return (
    <>
      <p>
        {nameOf(id)} will lose access and their windows will be removed. Past
        decisions stay in the workspace.
      </p>
      <Btn
        className="danger"
        disabled={busy}
        onClick={() => submitChange("remove", { id }, "Member removed")}
      >
        Remove member
      </Btn>
    </>
  );
}
