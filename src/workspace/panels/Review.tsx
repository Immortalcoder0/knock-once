import type { FormEvent } from "react";
import { Send } from "lucide-react";
import { date, fmt, type Decision } from "../../model";
import { Alert, Btn, Textarea } from "../../ui";
import { Moved, SkillTag } from "../blocks";
import { useWorkspace } from "../context";
import { useFieldErrors } from "../useFieldErrors";

export function ReviewPanel({ question }: { question: Decision }) {
  const { nameOf, canReview, draftFor } = useWorkspace();
  const draft = draftFor("review", question.id)?.answer;
  return (
    <>
      <h3 className="prompt">{question.ask}</h3>
      <p>{question.context}</p>
      <div className="flex">
        <SkillTag name={question.skill} />
        <span>
          {nameOf(question.author)} · Due {date(question.due)},{" "}
          {fmt(question.due)}
        </span>
      </div>
      {question.outcome ? (
        <Closed question={question} draft={draft} />
      ) : (
        <>
          <Assignment question={question} />
          {(canReview(question) || draft) && (
            <AnswerForm key={question.id} question={question} draft={draft} />
          )}
          <Actions question={question} />
        </>
      )}
    </>
  );
}

function Closed({ question, draft }: { question: Decision; draft?: string }) {
  const { nameOf, outcome } = useWorkspace();
  return (
    <div className="callout">
      <b>
        {outcome(question)} · {nameOf(question.by)} ·{" "}
        {fmt((question.at || 0) / 60)}
      </b>
      <p>{question.answer}</p>
      {draft && <p>Your unsent draft: {draft}</p>}
    </div>
  );
}

function Assignment({ question }: { question: Decision }) {
  const { assignments, nameOf, plan } = useWorkspace();
  const match = assignments.get(question.id);
  if (match)
    return (
      <div className="callout">
        <b>
          {nameOf(match.slot.user)} · expected by {fmt(match.finish)}
        </b>
        <Moved id={question.id} />
        <p>
          Matches {question.skill.toLowerCase()} and fits the offered window.
        </p>
      </div>
    );
  return (
    <div className="callout">
      <b>{plan.why(question)}</b>
      <Moved id={question.id} />
      <p>Offer another window or ask the requester to adjust the deadline.</p>
      {!!question.declined?.length && (
        <p>Declined by {question.declined.map(nameOf).join(", ")}.</p>
      )}
    </div>
  );
}

function AnswerForm({
  question,
  draft,
}: {
  question: Decision;
  draft?: string;
}) {
  const { assignments, uid, busy, nameOf, canReview, saveDraft, submitChange } =
    useWorkspace();
  const { errors, validate, clear } = useFieldErrors();
  const slot = canReview(question)
    ? assignments.get(question.id)?.slot
    : undefined;
  const target = { id: question.id, window: slot?.id };

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot) return;
    const answer = String(
      new FormData(e.currentTarget).get("answer") || "",
    ).trim();
    if (
      !validate(e.currentTarget, answer ? {} : { answer: "Write an answer." })
    )
      return;
    void submitChange("answer", { ...target, answer }, "Answer recorded");
  }
  return (
    <form noValidate onSubmit={submit}>
      {!slot && (
        <Alert color="orange">
          This question is no longer assigned to you. Your unsent answer is kept
          here.
        </Alert>
      )}
      <Textarea
        label={"Answer as " + nameOf(slot?.user ?? uid)}
        withAsterisk={false}
        data-autofocus
        defaultValue={draft}
        error={errors.answer}
        onChange={(e) => {
          clear("answer");
          saveDraft("review", question.id, { answer: e.target.value });
        }}
        required
        name="answer"
        maxLength={400}
        placeholder="Share your decision…"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
            e.currentTarget.form?.requestSubmit();
        }}
      />
      <div className="flex">
        <Btn disabled={busy || !slot} className="primary">
          <Send />
          Answer
        </Btn>
        <Btn
          disabled={busy || !slot}
          className="text"
          onClick={() => submitChange("discuss", target, "Sent to discussion")}
        >
          Discuss
        </Btn>
        <Btn
          disabled={busy || !slot}
          className="text"
          onClick={() =>
            submitChange("decline", target, "Declined and replanned")
          }
        >
          Decline
        </Btn>
      </div>
    </form>
  );
}

function Actions({ question }: { question: Decision }) {
  const { assignments, demo, uid, owner, busy, openPanel, submitChange } =
    useWorkspace();
  const match = assignments.get(question.id);
  const author = !!demo || question.author === uid;
  const inReview = !!match?.slot.locked;
  return (
    <div className="flex extra">
      {author && !inReview && (
        <Btn
          className="secondary"
          onClick={() => openPanel("ask", question.id)}
        >
          Edit question
        </Btn>
      )}
      {author && !match && !!question.declined?.length && (
        <Btn
          disabled={busy}
          className="secondary"
          onClick={() =>
            submitChange(
              "retry",
              { id: question.id },
              "Asked again · replanned",
            )
          }
        >
          Ask declined reviewers again
        </Btn>
      )}
      {!match && (
        <Btn className="secondary" onClick={() => openPanel("offer")}>
          Offer time
        </Btn>
      )}
      {(author || owner) && !inReview && (
        <Btn
          disabled={busy}
          className="text"
          onClick={() =>
            submitChange("cancel", { id: question.id }, "Cancelled")
          }
        >
          Cancel request
        </Btn>
      )}
    </div>
  );
}
