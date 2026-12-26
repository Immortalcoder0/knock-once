import { createClient } from "@aws-amplifygen3/backend-client-js";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const origin = "http://localhost:3001";
const client = () => createClient(origin, "hpk_v1.local");
const [a, b, guest] = [client(), client(), client()];
for (const c of [a, b]) {
  const email = randomUUID() + "@example.test",
    password = "Kn1!" + randomUUID();
  const { data, error } = await c.auth.signUp.email({
    email,
    password,
    name: "Local tester",
  });
  if (error) throw Error(error.message);
  assert.ok(data.session, "Local signup requires email verification");
}
const inserted = await a
  .from("plans")
  .insert({ board: { questions: [], windows: [], done: [] } })
  .select()
  .single();
if (inserted.error) throw Error(inserted.error.message);
const id = inserted.data.owner_id;
for (const c of [guest, b]) {
  const r = await c.from("plans").select("*").eq("owner_id", id);
  assert.ok(
    c === guest ? r.error || !r.data.length : !r.error && r.data.length === 0,
  );
  const change = await c
    .from("plans")
    .update({ revision: 22 })
    .eq("owner_id", id)
    .select();
  assert.ok(change.error || !change.data.length);
}
const result = await a
  .from("plans")
  .update({ revision: 2 })
  .eq("revision", 1)
  .select()
  .single();
assert.equal(result.data?.revision, 2);
const conflict = await a
  .from("plans")
  .update({ revision: 3 })
  .eq("revision", 1)
  .select();
assert.equal(conflict.data.length, 0);
await a.from("plans").delete().eq("owner_id", id);
console.log(
  "PASS Local Amplify signup, owner write, anonymous and other-user isolation, stale update rejection",
);
