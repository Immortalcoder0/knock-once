import type { CSSProperties } from "react";
import { fmt, date } from "../../model";
import { Box, Row } from "../../ui";
import {
  Availability,
  Summary,
  ReviewSchedule,
  StrategyToggle,
} from "../blocks";
import { useWorkspace } from "../context";

export function ScheduleView() {
  const { uid, demo, windows, assignments, batches, nameOf, openPanel } =
    useWorkspace();
  return (
    <>
      <Summary />
      <Box className="block">
        <div className="sectionHead">
          <h2>Minute by minute</h2>
          <StrategyToggle />
        </div>
        {!!windows.length ? (
          <div className="chart">
            {Array.from(new Set(windows.map((o) => o.start)))
              .filter(
                (n, i, arr) =>
                  i === 0 ||
                  Math.floor((n - windows[0].start) / 10) !==
                    Math.floor((arr[i - 1] - windows[0].start) / 10),
              )
              .map((n) => {
                const left =
                  windows[0].start +
                  Math.floor((n - windows[0].start) / 10) * 10;
                const span = Math.max(
                  10,
                  ...windows
                    .filter((w) => w.start < left + 10)
                    .map((w) => w.end - left),
                );
                return (
                  <div
                    key={n}
                    className="plot"
                    style={{ "--count": span } as CSSProperties}
                  >
                    <div className="ticks">
                      <b>{date(left)}</b>
                      {Array.from({ length: span }, (_, i) => (
                        <span key={i}>{fmt(left + i).split(" ")[0]}</span>
                      ))}
                    </div>
                    {batches
                      .filter(
                        (b) => b.slot.start >= left && b.slot.start < left + 10,
                      )
                      .map(({ slot, items }) => (
                        <div className="track" key={slot.id}>
                          <b>{nameOf(slot.user)}</b>
                          <div className="lane">
                            {Array.from(
                              { length: slot.end - slot.start },
                              (_, i) => {
                                const time = slot.start + i,
                                  question = items.find(
                                    (x) =>
                                      assignments.get(x.id)?.finish ===
                                      time + 1,
                                  );
                                return (
                                  <Row
                                    style={{
                                      gridColumn: time - left + 1,
                                    }}
                                    className={question ? "taken" : ""}
                                    key={i}
                                    title={question?.ask || "Available"}
                                    disabled={
                                      !question &&
                                      !demo &&
                                      (slot.user !== uid || !!slot.locked)
                                    }
                                    onClick={() =>
                                      question
                                        ? openPanel("review", question.id)
                                        : openPanel("offer", slot.id)
                                    }
                                  >
                                    {question?.skill ||
                                      (slot.locked ? "Held" : "Free")}
                                  </Row>
                                );
                              },
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                );
              })}
          </div>
        ) : (
          <p className="empty">No time offered yet.</p>
        )}
        <p className="note">
          Each block is one minute. Scroll across to see later times. Select an
          assignment to review the question.
        </p>
      </Box>
      <div className="columns">
        <div>
          <Availability />
        </div>
        <div>
          <ReviewSchedule />
        </div>
      </div>
    </>
  );
}
