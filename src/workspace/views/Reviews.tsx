import { ArrowRight } from "lucide-react";
import { fmt } from "../../model";
import { Box, Btn, NativeSelect } from "../../ui";
import { Member, DecisionList } from "../blocks";
import { useWorkspace } from "../context";

export function ReviewsView() {
  const {
    team,
    uid,
    demo,
    nameOf,
    reviews,
    resolved,
    startReview,
    busy,
    reviewer,
    setReviewer,
  } = useWorkspace();
  const history = resolved.filter(
    (x) => x.outcome !== "cancel" && (demo || x.by === uid),
  );
  return (
    <>
      <div className="tools">
        <p>
          {demo
            ? "Practice answering as any reviewer."
            : "Review next reserves this batch until the window ends. You can answer early."}
        </p>
        {demo && (
          <NativeSelect
            aria-label="Reviewer"
            value={reviewer}
            onChange={(e) => setReviewer(e.target.value)}
          >
            <option value="">All reviewers</option>
            {Object.keys(team.members).map((id) => (
              <option key={id} value={id}>
                {nameOf(id)}
              </option>
            ))}
          </NativeSelect>
        )}
      </div>
      {!reviews.length && (
        <div className="block empty">
          No upcoming decisions for you. Offer time or check the team schedule.
        </div>
      )}
      {reviews.map(({ slot, items }) => (
        <Box className="block" key={slot.id}>
          <div className="sectionHead">
            <Member id={slot.user} />
            <strong>
              {fmt(slot.start)} – {fmt(slot.end)}
            </strong>
            <Btn
              className="secondary"
              disabled={busy}
              onClick={() => startReview(slot, items)}
            >
              Review next <ArrowRight />
            </Btn>
          </div>
          <DecisionList items={items} />
        </Box>
      ))}
      <Box className="block">
        <div className="sectionHead">
          <h2>Review history</h2>
        </div>
        <DecisionList
          items={history}
          empty="Completed reviews will appear here."
        />
      </Box>
    </>
  );
}
