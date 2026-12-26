// Converts between the demo workspace and the plan format saved per account.
import { initial, start, type Team } from "../model";
import type { Board } from "../planner";
import type { WorkspaceState } from "./useWorkspaceState";

export function toBoard({
  open,
  windows,
  resolved,
  now,
  nameOf,
}: WorkspaceState): Board {
  return {
    questions: open.map((question) => ({
      ...question,
      due: question.due - now,
    })),
    windows: windows.map((slot) => ({
      ...slot,
      start: slot.start - now,
      end: slot.end - now,
      reviewer: nameOf(slot.user),
    })),
    done: resolved.map((question) => ({
      ask: question.ask,
      answer: question.answer || question.outcome || "",
      by: nameOf(question.by),
    })),
  };
}

export function fromBoard(board: Board): Team {
  const team: Team = { ...initial(), questions: {}, windows: {} };
  const findMember = (name: string) =>
    Object.keys(team.members).find((id) => team.members[id] === name);

  board.questions.forEach((question, i) => {
    team.questions[question.id] = {
      ...question,
      due: start + question.due,
      created: start * 60 + i,
      author: "me",
    };
  });
  board.windows.forEach((slot, i) => {
    const user = findMember(slot.reviewer) || "guest" + i;
    const id = "slot" + i;
    team.members[user] = slot.reviewer;
    team.windows[id] = {
      ...slot,
      id,
      user,
      start: start + slot.start,
      end: start + slot.end,
    };
  });
  board.done.forEach((closed, i) => {
    const id = "closed" + i;
    team.questions[id] = {
      id,
      ask: closed.ask,
      skill: "Archive",
      due: start + 1,
      created: start * 60,
      author: "me",
      outcome: "answer",
      answer: closed.answer,
      by: findMember(closed.by) || "me",
    };
  });
  return team;
}
