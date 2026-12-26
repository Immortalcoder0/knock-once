import { createClient } from "@aws-amplifygen3/backend-client-js";
import assert from "node:assert/strict";
const client = () => createClient("http://localhost:3001", "hpk_v1.local");
const a = client(),
  b = client(),
  c = client();
const id = () => crypto.randomUUID();
for (const api of [a, b, c]) {
  const r = await api.auth.signUp.email({
    email: id() + "@example.test",
    password: "Ko1!" + id(),
    name: "Tester",
  });
  if (r.error) throw Error(r.error.message);
  api.uid = r.data.user.id;
}
let team = null,
  revision = 0;
async function act(api, cmd, payload, deny = false) {
  const r = await api.rpc("ko_change", {
    cmd,
    payload,
    workspace: team,
    expected: revision,
    request_id: id(),
  });
  if (deny) {
    assert.ok(r.error, cmd + " must fail");
    return;
  }
  if (r.error) throw Error(cmd + " " + r.error.message);
  revision++;
  return r.data;
}
const read = async (api) => {
  const r = await api.from("workspaces").select("*").eq("id", team);
  if (r.error) throw Error(r.error.message);
  return r.data[0];
};
team = await act(a, "create", { name: "Ann", team: "Launch" });
assert.equal(await read(b), undefined);
await act(a, "invite", {});
const code = (await read(a)).invite;
await act(b, "join", { name: "Bo", code });
await act(c, "join", { name: "Cy", code }, true);
const now = Math.floor(Date.now() / 60000),
  q = id(),
  w = id();
await act(a, "ask", { id: q, ask: "Ship?", due: now + 15, skill: "Design" });
await act(b, "offer", {
  id: w,
  skills: ["Design"],
  start: now + 1,
  end: now + 4,
});
const offer = (start, end, skills = ["Design"]) => ({
  id: id(),
  start: now + start,
  end: now + end,
  skills,
});
await act(b, "offer", offer(3, 6), true); // overlaps
await act(b, "offer", offer(8, 8), true); // no length
await act(b, "offer", offer(-2, 1), true); // starts in the past
await act(b, "offer", offer(8, 10, []), true); // no skill
const next = offer(4, 6);
await act(b, "offer", next); // adjacent windows are allowed
await act(b, "withdraw", { id: next.id });
await act(a, "retry", { id: q }, true);
await act(b, "decline", { id: q, window: w });
await act(b, "answer", { id: q, window: w, answer: "Yes" }, true);
await act(b, "retry", { id: q }, true);
await act(c, "retry", { id: q }, true);
await act(a, "retry", { id: q });
assert.deepEqual((await read(a)).questions[q].declined, []);
await act(b, "reserve", { id: w, items: [q] });
await act(a, "retry", { id: q }, true);
await act(a, "cancel", { id: q }, true);
await act(b, "withdraw", { id: w }, true);
await act(c, "answer", { id: q, window: w, answer: "Yes" }, true);
await act(a, "answer", { id: q, window: w, answer: "Yes" }, true);
await act(b, "answer", { id: q, window: w, answer: "Yes" });
assert.equal((await read(a)).questions[q].answer, "Yes");
await act(b, "remove", { id: a.uid }, true);
await act(a, "remove", { id: b.uid });
assert.equal(await read(b), undefined);
await a.from("workspaces").delete().eq("id", team);
console.log(
  "PASS team creation, invite, one-use, owner, overlap, adjacent time, decline, retry, answer, isolation, removal",
);
