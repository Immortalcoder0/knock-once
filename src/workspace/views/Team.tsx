import { ArrowUpRight, Trash2 } from "lucide-react";
import { Box, Btn } from "../../ui";
import { SkillTag, Member, Availability } from "../blocks";
import { useWorkspace } from "../context";

export function TeamView() {
  const { team, uid, demo, windows, owner, nameOf, openPanel } = useWorkspace();
  return (
    <>
      <Box className="block">
        <div className="sectionHead">
          <h2>
            {team.name} · {Object.keys(team.members).length}
          </h2>
          {demo && (
            <a href="#/app/signup">
              Create a real team <ArrowUpRight />
            </a>
          )}
        </div>
        {Object.keys(team.members).map((id) => (
          <div className="person" key={id}>
            <Member id={id} />
            <span className="weak">
              {id === team.owner ? "Owner" : "Member"}
              {id === uid ? " · You" : ""}
            </span>
            <div className="tags">
              {[
                ...new Set(
                  windows.filter((w) => w.user === id).flatMap((o) => o.skills),
                ),
              ].map((s) => (
                <SkillTag key={s} name={s} />
              ))}
            </div>
            {owner && id !== uid && !demo && (
              <Btn
                className="icon"
                aria-label={"Remove " + nameOf(id)}
                onClick={() => openPanel("remove", id)}
              >
                <Trash2 />
              </Btn>
            )}
          </div>
        ))}
      </Box>
      <Availability />
    </>
  );
}
