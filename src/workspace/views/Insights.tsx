import { fmt, date } from "../../model";
import { BarList, Box, ProgressCircle, Timeline } from "../../ui";
import { Summary, DecisionList } from "../blocks";
import { useWorkspace } from "../context";
import { deadlineStats } from "../exportTotals";

export function InsightsView() {
  const state = useWorkspace();
  const { demo, now, all, open, nameOf, late, outcome, answered, resolved } =
    state;
  const { due, onTime } = deadlineStats(state);
  return (
    <>
      <p className="note">
        {demo
          ? "Illustrative results from your demo session."
          : "Workspace history · every member · all time"}{" "}
        Scheduled answers are estimates. Only recorded responses count as
        answers.
      </p>
      <Summary />
      <div className="columns">
        <Box className="block insight">
          <h2>Answers by deadline</h2>
          <ProgressCircle
            aria-label="Answers by deadline"
            className="dial"
            radius={62}
            strokeWidth={11}
            value={onTime.length}
            max={due.length || 1}
          >
            <strong>
              {due.length
                ? Math.round((100 * onTime.length) / due.length) + "%"
                : "—"}
            </strong>
          </ProgressCircle>
          <p>
            {onTime.length} on time out of {due.length} due. Cancelled requests
            excluded.
          </p>
        </Box>
        <Box className="block insight">
          <h2>Decision outcomes</h2>
          <BarList
            sortOrder="none"
            data={[
              {
                name: "Answered on time",
                value: answered.filter((q) => !late(q)).length,
              },
              {
                name: "Answered late",
                value: answered.filter(late).length,
              },
              {
                name: "Needs discussion",
                value: all.filter((q) => q.outcome === "discuss").length,
              },
              {
                name: "Overdue",
                value: open.filter((q) => q.due <= now).length,
              },
              {
                name: "Cancelled",
                value: all.filter((q) => q.outcome === "cancel").length,
              },
            ]}
          />
        </Box>
      </div>
      <Box className="block">
        <div className="sectionHead">
          <h2>History</h2>
        </div>
        {resolved.length ? (
          <Timeline
            className="history"
            items={[...resolved]
              .sort((a, b) => (b.at || 0) - (a.at || 0))
              .map((x) => ({
                title: x.ask,
                description: [outcome(x) + " by " + nameOf(x.by), x.answer]
                  .filter(Boolean)
                  .join(" · "),
                time: x.at
                  ? date(x.at / 60) + ", " + fmt(x.at / 60)
                  : undefined,
                variant:
                  x.outcome === "answer"
                    ? "success"
                    : x.outcome === "discuss"
                      ? "pending"
                      : "secondary",
              }))}
          />
        ) : (
          <DecisionList items={[]} empty="No decisions have closed yet." />
        )}
      </Box>
    </>
  );
}
