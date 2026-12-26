import { useWorkspace } from "../context";

export function FormNote() {
  const { demo } = useWorkspace();
  return (
    <small>
      {demo
        ? "Changes stay in this demo."
        : "Everyone in this workspace can see the details."}{" "}
      One minute per decision.
    </small>
  );
}
