import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { skills } from "../../model";
import { Btn, NativeSelect, Textarea, TextInput } from "../../ui";
import { useWorkspace } from "../context";
import { isWhole, useFieldErrors } from "../useFieldErrors";
import { MinuteField } from "./MinuteField";
import { FormNote } from "./FormNote";

export function QuestionPanel({ id }: { id: string }) {
  const { team, now, busy, draftFor, saveDraft, submitChange } = useWorkspace();
  const question = team.questions[id];
  const draft = draftFor("ask", id);
  // Hold the absolute minute a person picked, so an open form never drifts.
  const [due, setDue] = useState(() =>
    Math.max(now + 1, draft?.due ?? question?.due ?? now + 10),
  );
  const { errors, validate, clear } = useFieldErrors();

  function pickDue(minute: number) {
    clear("minutes");
    setDue(minute);
    saveDraft("ask", id, { due: minute });
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (name: string) => String(data.get(name) || "").trim();
    const found: Record<string, string> = {};
    if (!get("ask")) found.ask = "Write a question.";
    if (!isWhole(due - now, 1, 1440))
      found.minutes = "Enter a whole number from 1 to 1440.";
    if (!validate(e.currentTarget, found)) return;
    void submitChange(
      "ask",
      {
        id: id || crypto.randomUUID(),
        ask: get("ask"),
        context: get("context"),
        skill: get("skill"),
        due,
      },
      "Question saved · plan updated",
    );
  }
  return (
    <form
      noValidate
      onSubmit={submit}
      onChange={(e) => {
        const data = new FormData(e.currentTarget);
        saveDraft("ask", id, {
          ask: String(data.get("ask")),
          context: String(data.get("context")),
          skill: String(data.get("skill")),
        });
      }}
    >
      <TextInput
        label="Question"
        withAsterisk={false}
        data-autofocus
        name="ask"
        required
        maxLength={140}
        defaultValue={draft?.ask ?? question?.ask}
        placeholder="What needs a quick decision?"
        error={errors.ask}
        onChange={() => clear("ask")}
      />
      <Textarea
        label="Context (optional)"
        name="context"
        maxLength={400}
        defaultValue={draft?.context ?? question?.context}
        placeholder="Add what the reviewer needs to know"
      />
      <NativeSelect
        label="Skill"
        name="skill"
        defaultValue={draft?.skill ?? question?.skill}
      >
        {skills.map((skill) => (
          <option key={skill}>{skill}</option>
        ))}
      </NativeSelect>
      <MinuteField
        label="Due in minutes"
        value={due}
        now={now}
        min={1}
        max={1440}
        error={errors.minutes}
        onPick={pickDue}
      />
      <FormNote />
      <Btn disabled={busy} className="primary">
        {busy ? "Saving…" : question ? "Save changes" : "Submit question"}
        <ArrowRight />
      </Btn>
    </form>
  );
}
