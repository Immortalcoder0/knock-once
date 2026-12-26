// Database rules for leaving, renaming and deleting a workspace.
import { createClient } from "@aws-amplifygen3/backend-client-js";
import assert from "node:assert/strict";
const client = () => createClient("http://localhost:3001", "hpk_v1.local");
const people = [client(), client(), client(), client()];
const [owner, member, outsider, guest] = people;
await Promise.all(
  [owner, member, outsider].map(async (api) => {
    const r = await api.auth.signUp.email({
      email: crypto.randomUUID() + "@example.test",
      password: "K1!" + crypto.randomUUID(),
      name: "Tester",
    });
    if (r.error) throw Error(r.error.message);
    api.uid = r.data.user.id;
  }),
);
let team = null;
const read = async (api) =>
  (await api.from("workspaces").select("*").eq("id", team)).data?.[0];
const act = async (api, cmd, payload) => {
  const r = await api.rpc("ko_change", {
    cmd,
    payload,
    workspace: team,
    expected: team ? ((await read(owner))?.revision ?? 0) : 0,
    request_id: crypto.randomUUID(),
  });
  if (r.error) throw Error(cmd + " " + r.error.message);
  return r.data;
};
const leave = (api) => api.rpc("ko_leave", { workspace: team });
const rename = (api, title) => api.rpc("ko_rename", { workspace: team, title });

team = await act(owner, "create", { name: "Ann", team: "Launch" });
await act(owner, "invite", {});
await act(member, "join", { name: "Bo", code: (await read(owner)).invite });
const now = Math.floor(Date.now() / 60000);
const offer = (api) =>
  act(api, "offer", {
    id: crypto.randomUUID(),
    skills: ["Design"],
    start: now + 5,
    end: now + 7,
  });
await offer(owner);
await offer(member);
const question = crypto.randomUUID();
await act(member, "ask", {
  id: question,
  ask: "Ship?",
  due: now + 20,
  skill: "Design",
});

for (const api of [member, outsider, guest])
  assert.ok((await rename(api, "Taken")).error, "only the owner can rename");
assert.ok((await rename(owner, "   ")).error);
assert.ok((await rename(owner, "x".repeat(49))).error);
assert.ifError((await rename(owner, "  Launch week  ")).error);
assert.equal((await read(member)).name, "Launch week");

for (const api of [owner, outsider, guest])
  assert.ok((await leave(api)).error, "only a member can leave");
assert.ifError((await leave(member)).error);
assert.equal(await read(member), undefined);
const after = await read(owner);
assert.deepEqual(Object.keys(after.members), [owner.uid]);
assert.deepEqual(
  Object.values(after.windows).map((w) => w.user),
  [owner.uid],
);
assert.ok(after.questions[question], "past questions stay with the team");
assert.ok((await leave(member)).error);

await member.from("workspaces").delete().eq("id", team);
assert.ok(await read(owner), "a former member cannot delete");
await owner.from("workspaces").delete().eq("id", team);
assert.equal(await read(owner), undefined);
console.log("PASS rename, leave and delete follow owner and member rules");
