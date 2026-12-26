import { useState } from "react";

/** Error messages shown beside form fields, keyed by field name. */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Shows the messages and focuses the first field. Returns true when valid. */
  function validate(form: HTMLFormElement, found: Record<string, string>) {
    setErrors(found);
    const first = Object.keys(found)[0];
    if (!first) return true;
    form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return false;
  }
  const clear = (name: string) => setErrors(({ [name]: _, ...rest }) => rest);
  return { errors, validate, clear };
}

export const isWhole = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;
