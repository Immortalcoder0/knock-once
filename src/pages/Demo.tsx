import { useState } from "react";
import { initial, simulate, type Team } from "../model";
import { Workspace } from "../workspace/Workspace";

export default function Demo({ page }: { page: string }) {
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
