import { ArrowRight, UserPlus } from "lucide-react";
import { Box, Btn } from "../../ui";
import { Availability, Summary, ReviewSchedule, DecisionList } from "../blocks";
import { useWorkspace } from "../context";

export function OverviewView() {
  const { demo, base, all, open, windows, owner, openPanel } = useWorkspace();
  return (
    <>
      {!demo && !all.length && !windows.length && (
        <div className="welcome">
          <div>
            <h2>Start your first check-in</h2>
            <p>
              Ask for a short decision, then offer time or bring in a teammate
              with the right skill.
            </p>
          </div>
          <div className="flex">
            {owner && (
              <Btn className="secondary" onClick={() => openPanel("invite")}>
                <UserPlus /> Invite member
              </Btn>
            )}
          </div>
        </div>
      )}
      <Summary />
      <div className="columns">
        <div>
          <Box className="block">
            <div className="sectionHead">
              <h2>Open decisions</h2>
              <a href={base + "inbox"}>
                All decisions <ArrowRight />
              </a>
            </div>
            <DecisionList
              items={open}
              empty="Start by asking for one short decision."
            />
          </Box>
          <Availability />
        </div>
        <div>
          <ReviewSchedule />
        </div>
      </div>
    </>
  );
}
