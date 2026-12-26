import { date, fmt } from "../../model";
import { TextInput, Toggle } from "../../ui";

/** Picks a time as minutes from now and shows the clock time it means. */
export function MinuteField({
  label,
  value,
  now,
  min,
  max,
  error,
  onPick,
}: {
  label: string;
  /** The chosen minute, or NaN while the field is empty. */
  value: number;
  now: number;
  min: number;
  max: number;
  error?: string;
  onPick: (minute: number) => void;
}) {
  const empty = Number.isNaN(value);
  const fromNow = value - now;
  return (
    <>
      <TextInput
        label={
          <span className="between when">
            {label}
            <b>{empty ? "" : date(value) + " · " + fmt(value)}</b>
          </span>
        }
        withAsterisk={false}
        type="number"
        required
        name="minutes"
        min={min}
        max={max}
        value={empty ? "" : fromNow}
        error={error}
        onChange={(e) => onPick(now + e.target.valueAsNumber)}
      />
      <div className="filters">
        {[1, 3, 6, 15, 60].map((minutes) => (
          <Toggle
            key={minutes}
            pressed={fromNow === minutes}
            onClick={() => onPick(now + minutes)}
          >
            +{minutes}m
          </Toggle>
        ))}
      </div>
    </>
  );
}
