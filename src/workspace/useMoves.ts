import { useMemo, useRef } from "react";
import type { Schedule, Team } from "../model";

export type Move = { slot?: string; user?: string; finish?: number };

/** The previous assignment of every question that the latest edit moved. */
export function useMoves(team: Team, plan: Schedule, first: boolean) {
  const last = useRef<
    { team: Team; first: boolean; moves: Map<string, Move> } | undefined
  >(undefined);
  const changed = useRef(new Map<string, Move>());
  // Compare plans only when the inputs change, so passing time is not a change.
  useMemo(() => {
    const next = new Map<string, Move>(
      plan.open.map((question) => {
        const match = plan.assignments.get(question.id);
        return [
          question.id,
          match
            ? {
                slot: match.slot.id,
                user: match.slot.user,
                finish: match.finish,
              }
            : {},
        ];
      }),
    );
    const before = last.current;
    if (before && (before.team !== team || before.first !== first))
      changed.current = new Map(
        [...next].flatMap(([id, move]) => {
          const old = before.moves.get(id);
          return old && (old.slot !== move.slot || old.finish !== move.finish)
            ? [[id, old] as const]
            : [];
        }),
      );
    last.current = { team, first, moves: next };
  }, [plan]);
  return changed.current;
}
