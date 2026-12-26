import { createClient } from "@aws-amplifygen3/backend-client-js";

const url = import.meta.env.BACKEND;
const key = import.meta.env.PUBLISHABLE;

/** Null when the site is built without a backend; the demo still works. */
export const api = url && key ? createClient(url, key) : null;

/** Turns a client error into a sentence a person can act on. */
export function explain(error: { message?: string; status?: number }) {
  if (
    error.status === 0 ||
    /failed to fetch|networkerror/i.test(error.message || "")
  )
    return "Can’t reach Knock Once. Check your connection and try again.";
  return error.message || "Something went wrong. Please try again.";
}
