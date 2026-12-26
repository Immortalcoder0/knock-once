import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { skills } from "../../model";
import { Btn, Checkbox, NativeSelect, TextInput } from "../../ui";
import { useWorkspace } from "../context";
import { isWhole, useFieldErrors } from "../useFieldErrors";
import { FormNote } from "./FormNote";
import { MinuteField } from "./MinuteField";

export function AvailabilityPanel({ id }: { id: string }) {
  const { team, uid, demo, now, busy, nameOf, submitChange } = useWorkspace();
  const slot = team.windows[id];
  const [target, setTarget] = useState(slot?.start ?? now + 1);
  // A start that has passed slides forward to now.
  const begin = Math.max(target, now);
  const { errors, validate, clear } = useFieldErrors();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const length = Number(data.get("length"));
    const chosen = data.getAll("skills");
    const found: Record<string, string> = {};
    if (!chosen.length) found.skills = "Choose at least one skill.";
    if (!isWhole(begin - now, 0, 1439))
      found.minutes = "Enter a whole number from 0 to 1439.";
    if (!isWhole(length, 1, 5)) found.length = "Enter 1 to 5 minutes.";
    if (!validate(e.currentTarget, found)) return;
    void submitChange(
      "offer",
      {
        id: id || crypto.randomUUID(),
        user: demo ? String(data.get("who")) : uid,
        start: begin,
        end: begin + length,
        skills: chosen,
      },
      "Availability updated",
    );
  }
  return (
    <form noValidate onSubmit={submit}>
      {demo ? (
        <NativeSelect
          label="Reviewer"
          name="who"
          defaultValue={slot?.user || "me"}
        >
          {Object.keys(team.members).map((member) => (
            <option key={member} value={member}>
              {nameOf(member)}
            </option>
          ))}
        </NativeSelect>
      ) : (
        <p>Offer up to five minutes for quick answers as {nameOf(uid)}.</p>
      )}
      <fieldset aria-describedby={errors.skills ? "skills-error" : undefined}>
        <legend>Skills</legend>
        {skills.map((skill) => (
          <Checkbox
            key={skill}
            name="skills"
            value={skill}
            label={skill}
            defaultChecked={slot?.skills.includes(skill)}
            onChange={() => clear("skills")}
          />
        ))}
        {errors.skills && (
          <p className="fieldError" id="skills-error">
            {errors.skills}
          </p>
        )}
      </fieldset>
      <MinuteField
        label="Start in minutes"
        value={begin}
        now={now}
        min={0}
        max={1439}
        error={errors.minutes}
        onPick={(minute) => {
          clear("minutes");
          setTarget(minute);
        }}
      />
      <TextInput
        label="Minutes offered"
        withAsterisk={false}
        type="number"
        min={1}
        max={5}
        name="length"
        required
        defaultValue={slot ? slot.end - slot.start : 2}
        error={errors.length}
        onChange={() => clear("length")}
      />
      <FormNote />
      <div className="between">
        <Btn disabled={busy} className="primary">
          {busy ? "Saving…" : slot ? "Save changes" : "Add window"}
          <ArrowRight />
        </Btn>
        {slot && (
          <Btn
            className="text"
            type="button"
            disabled={busy}
            onClick={() => submitChange("withdraw", { id }, "Window removed")}
          >
            Withdraw
          </Btn>
        )}
      </div>
    </form>
  );
}
