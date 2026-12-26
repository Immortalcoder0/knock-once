import { RefreshCw, Undo2 } from "lucide-react";
import { Btn, Toggle } from "../ui";
import { useWorkspace } from "./context";

const steps = ["Original plan", "Earlier deadline", "Add Aya’s minute"];

export function DemoWalkthrough() {
  const { demo, base, setFirst, setReviewer } = useWorkspace();
  if (!demo) return null;
  function restart(step: number) {
    demo!.reset(step);
    setFirst(false);
    setReviewer("");
  }
  return (
    <div className="walk">
      <div>
        <b>Launch day</b>
        <small>Explore the example</small>
      </div>
      {steps.map((label, i) => (
        <Toggle
          key={label}
          pressed={demo.step === i}
          onClick={() => {
            restart(i);
            location.hash = base + "overview";
          }}
        >
          <span>{i + 1}</span>
          {label}
        </Toggle>
      ))}
      <Btn
        className="icon tool"
        aria-label="Undo"
        disabled={!demo.undo}
        onClick={demo.undo ?? (() => {})}
      >
        <Undo2 />
      </Btn>
      <Btn className="icon tool" aria-label="Reset" onClick={() => restart(0)}>
        <RefreshCw />
      </Btn>
    </div>
  );
}
