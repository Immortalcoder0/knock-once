import {
  AlarmClock,
  CalendarPlus,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Inbox,
  Info,
  Plus,
} from "lucide-react";
import { fmt, date, skills, type Decision } from "../model";
import { Avatar, Badge, Box, Btn, Row, Tag, Toggle } from "../ui";
import { useWorkspace } from "./context";

export function Face({ name }: { name: string }) {
  return (
    <Avatar
      aria-hidden
      size="sm"
      bordered={false}
      className={"face f" + (name.charCodeAt(0) % 5)}
      fallback={name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")}
    />
  );
}

export function SkillTag({ name }: { name: string }) {
  return <Tag className={"skill f" + skills.indexOf(name)}>{name}</Tag>;
}

export function Member({ id }: { id: string }) {
  const { nameOf } = useWorkspace();
  return (
    <span className="user">
      <Face name={nameOf(id)} />
      {nameOf(id)}
    </span>
  );
}

/** Marks a question that the latest replan moved, with where it was before. */
export function Moved({ id }: { id: string }) {
  const { moves, nameOf } = useWorkspace();
  const old = moves.get(id);
  if (!old) return null;
  return (
    <Badge variant="pending" look="outline" className="moved">
      Changed · was{" "}
      {old.user
        ? nameOf(old.user).split(" ")[0] + " at " + fmt(old.finish!)
        : "unassigned"}
    </Badge>
  );
}

export function AskButton() {
  const { openPanel } = useWorkspace();
  return (
    <Btn className="primary" onClick={() => openPanel("ask")}>
      <Plus />
      Ask a question
    </Btn>
  );
}

export function OfferButton() {
  const { openPanel } = useWorkspace();
  return (
    <Btn className="secondary" onClick={() => openPanel("offer")}>
      <CalendarPlus />
      Offer time
    </Btn>
  );
}

export function Availability() {
  const { uid, demo, windows, openPanel } = useWorkspace();
  return (
    <Box className="block">
      <div className="sectionHead">
        <h2>Availability</h2>
        <OfferButton />
      </div>
      {windows.map((o) => (
        <Row
          className="avail"
          key={o.id}
          disabled={!demo && (o.user !== uid || !!o.locked)}
          onClick={() => openPanel("offer", o.id)}
        >
          <Member id={o.user} />
          <span className="weak">{o.skills.join(" · ")}</span>
          <strong>
            {fmt(o.start)} – {fmt(o.end)}
          </strong>
          {o.locked ? (
            <b>In review</b>
          ) : (
            (demo || o.user === uid) && <ChevronRight />
          )}
        </Row>
      ))}
      {!windows.length && (
        <div className="empty">
          Offer a few minutes and choose the skills you can review.
        </div>
      )}
    </Box>
  );
}

export function Summary() {
  const { plan, open, missed } = useWorkspace();
  return (
    <section className="summary" aria-live="polite">
      <div>
        <CheckCircle2 />
        <span>Covered</span>
        <strong>{plan.covered + " / " + open.length}</strong>
      </div>
      <div>
        <CalendarRange />
        <span>Check-ins</span>
        <strong>{plan.bundles}</strong>
      </div>
      <div>
        <AlarmClock />
        <span>Unassigned</span>
        <strong className={missed.length ? "warn" : ""}>{missed.length}</strong>
      </div>
    </section>
  );
}

export function ReviewSchedule() {
  const { plan, assignments, batches, missed, openPanel } = useWorkspace();
  return (
    <Box className="block">
      <div className="sectionHead">
        <h2>Review schedule</h2>
        <StrategyToggle />
      </div>
      {missed.map((item) => (
        <Row
          className="problem"
          key={item.id}
          onClick={() => openPanel("review", item.id)}
        >
          <AlarmClock />
          <span>
            {item.ask}
            <small>{plan.why(item)}</small>
            <Moved id={item.id} />
          </span>
          <ChevronRight />
        </Row>
      ))}
      {batches.map(({ slot, items }) => (
        <div className="batch" key={slot.id}>
          <div className="between">
            <Member id={slot.user} />
            <span>
              {fmt(slot.start)} – {fmt(slot.end)}
            </span>
          </div>
          {items.map((item) => (
            <Row
              className="appointment"
              key={item.id}
              onClick={() => openPanel("review", item.id)}
            >
              <span>{fmt(assignments.get(item.id)!.finish)}</span>
              <strong>
                {item.ask}
                <small>
                  Matches {item.skill.toLowerCase()} · due {fmt(item.due)}
                </small>
                <Moved id={item.id} />
              </strong>
              <ChevronRight />
            </Row>
          ))}
          {!items.length && <small>Available · no questions assigned</small>}
        </div>
      ))}
      {!batches.length && !missed.length && (
        <div className="empty">
          Add a question and offer time to build a schedule.
        </div>
      )}
      <Explanation />
    </Box>
  );
}

export function StrategyToggle() {
  const { demo, first, setFirst } = useWorkspace();
  if (!demo) return null;
  return (
    <div className="segment">
      {["Optimized", "First available"].map((label, i) => (
        <Toggle
          key={label}
          pressed={first === !!i}
          onClick={() => setFirst(!!i)}
        >
          {label}
        </Toggle>
      ))}
    </div>
  );
}

export function Explanation() {
  const { demo, first } = useWorkspace();
  if (!demo) return null;
  return (
    <div className="explain">
      <Info />
      <span>
        {demo.step === 0
          ? first
            ? "Sam takes the headline first. That leaves no room for pickup."
            : "Jo takes the headline so Sam can cover pricing and pickup. All four questions fit."
          : demo.step === 1
            ? "Pricing is due at 9:03, a minute before Sam starts. Give Aya a minute to help."
            : demo.step === 2
              ? "Aya handles pricing before Sam starts. All four answers fit in three check-ins."
              : "One minute per question. Switch strategies to compare coverage."}
      </span>
    </div>
  );
}

export function DecisionList({
  items,
  empty = "No decisions here yet.",
}: {
  items: Decision[];
  empty?: string;
}) {
  const { now, assignments, nameOf, status, openPanel } = useWorkspace();
  if (!items.length)
    return (
      <div className="empty">
        <Inbox />
        {empty}
      </div>
    );
  return (
    <div className="list">
      {items.map((item) => {
        const a = assignments.get(item.id),
          state = status(item);
        return (
          <Row
            key={item.id}
            className="line"
            onClick={() => openPanel("review", item.id)}
          >
            <span className={"statusMark " + state} />
            <span className="subject">
              {item.ask}
              <span>
                {item.skill} <i /> {nameOf(item.author)} <i /> Due{" "}
                {fmt(item.due)}
                {date(item.due) !== date(now) ? " · " + date(item.due) : ""}
              </span>
              {!item.outcome && <Moved id={item.id} />}
            </span>
            {a && (
              <span className="assigned">
                <Face name={nameOf(a.slot.user)} />
                {nameOf(a.slot.user).split(" ")[0]}
              </span>
            )}
            <Tag className={"status " + state}>{state}</Tag>
            <ChevronRight />
          </Row>
        );
      })}
    </div>
  );
}
