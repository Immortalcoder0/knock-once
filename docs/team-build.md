# Amplify team workspace · December 26, 2026

[Installation record](skill-install.txt) · [Skill usage from project creation](skill-use.md) · [First milestone checks](verification.txt)

The team build continued with the AWS Amplify skill's Gen 3 workflow. The app uses the generated amplify.jsonc settings and Amplify backend client for email accounts, sessions and authenticated database calls. The local CLI supplies the backend URL and publishable key. No privileged database key is needed in the client.

## Migration record

Used `aws amplifygen3 local migration create --description "<description>" --no-cli-pager` for each new migration, wrote the SQL in the generated file and applied it with `aws amplifygen3 local migration apply`.

- [Team workspace](../migrations/20261226132229_team_workspace.sql) adds membership, invitations, revisions, server time and team operations with explicit grants and row-level policies.
- [Function hardening](../migrations/20261226132408_harden_workspace_functions.sql) sets function search paths.
- [Review reservation](../migrations/20261226133346_reserve_review_batches.sql) protects active batches against competing changes.

Final local apply result

```json
{
  "ok": true,
  "data": { "applied": 1, "skipped": 3, "total": 4, "not_in_folder": [] },
  "next_steps": ["aws amplifygen3 local status   # verify the local stack"]
}
```

## Local verification

- TypeScript and Vite production build passed. Four unit tests passed, including comparison with brute-force scheduling on 500 random boards.
- [Private data checks](../tests/private.mjs) passed for owner access, anonymous and other-account isolation and stale writes.
- [Team checks](../tests/teams.mjs) passed for membership, single-use invites, permissions, reserved reviews, answers and removal.
- [Browser handoff](../tests/collaboration.mjs) passed with two independent browser contexts. Both users registered, one created a workspace and invited the other, the reviewer offered time, the requester submitted a question, the reviewer answered and the requester saw the answer, exported totals and removed the reviewer. The reviewer lost access.
- [Demo interactions](../tests/preview.mjs) passed at 1380, 390 and 320 pixels. [Layout checks](../tests/views.mjs) reported no page errors or horizontal overflow at 1380, 1024, 820, 390 and 320 pixels.

These checks ran on the local Docker stack. The AWS CLI could not find cloud credentials. No hosted deployment, email delivery, public submission, billing or production load test is represented by these results.
