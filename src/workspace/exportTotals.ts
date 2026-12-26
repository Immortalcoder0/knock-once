import type { WorkspaceState } from "./useWorkspaceState";

/** Questions whose deadline has passed, and how many were answered in time. */
export function deadlineStats({ all, now, late }: WorkspaceState) {
  const due = all.filter(
    (item) => item.due <= now && item.outcome !== "cancel",
  );
  const onTime = due.filter((item) => item.outcome === "answer" && !late(item));
  return { due, onTime };
}

/** Downloads the numbers on the Insights page, without any question text. */
export function exportTotals(state: WorkspaceState) {
  const { all, answered, demo, late, missed, now, plan } = state;
  const { due, onTime } = deadlineStats(state);
  const totals = {
    simulation: !!demo,
    asOf: now,
    covered: plan.covered,
    checkins: plan.bundles,
    unassigned: missed.length,
    answered: answered.length,
    due: due.length,
    ontime: onTime.length,
    late: answered.filter(late).length,
    discussion: all.filter((item) => item.outcome === "discuss").length,
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(totals, null, 2)], { type: "application/json" }),
  );
  link.download = "knock-once-insights.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
}
