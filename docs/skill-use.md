# AWS Amplify skill use · Knock Once

The first project files were created after Codex loaded the official aws-amplify v3 skill from the AWS Agent Toolkit. See [timestamped installation output and skill hash](skill-install.txt). This is a contemporaneous build log, with CLI excerpts, not an AWS certification.

## First session · December 26, 2026

- 18:33:42 +05:30 — installed via AWS CLI 2.44.8 after verifying Amazon's installer signature.
- 18:33:53 +05:30 — read the Codex copy of SKILL.md before scaffolding. Chose Gen 3 for the empty project using the generation decision rules. Read getting-started.md, backend-local-setup.md and backend-start.md under references.
- 18:34:26 +05:30 — ran `aws amplifygen3 local init --type fullstack --no-cli-pager` in knock-once. CLI output excerpt follows.

```
Installing @aws-amplifygen3/backend-client-js, @aws-amplifygen3/auth-js, @aws-amplifygen3/postgrest-js, @aws-amplifygen3/db-js...
```

The CLI detected Vite, generated [amplify.jsonc](../amplify.jsonc) with dist output and email sign-in, and created the ignored local state. Read backend-sdk-client.md, backend-sdk-auth.md and backend-auth-policies.md for SDK use and private row access.

- 13:05 UTC — ran `aws amplifygen3 local migration create --description "private team board"`. CLI returned filename `20261226130500_private_team_board.sql`. Implemented the schema through migrations with explicit authenticated grants and auth.uid() policies.

Keep local secrets and AWS account information out of evidence. Verify later release and deployment evidence separately.

## Implementation evidence

The initial CLI attempt created the configuration but its dependency installer failed. Installed the browser SDK separately and committed the package lock. The [redacted command output](verification.txt) includes the original warning and subsequent test results. The skill's backend-local-run and backend-local-dev-server references guided the local stack startup.

| Applied guidance                                              | Result                                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Only supply the browser with the endpoint and publishable key | [Vite configuration](../vite.config.ts)                                      |
| Use the SDK for email authentication, queries and writes      | [Private snapshots](../src/Account.tsx)                                      |
| Enable row-level security with explicit authenticated grants  | [CLI-created migration](../migrations/20261226130500_private_team_board.sql) |
| Verify isolation with independent sessions                    | [SDK test](../tests/private.mjs)                                             |

The root commit contains the CLI-generated configuration and initial evidence. The next commit adds the working application and tests. Use `git log --reverse --format="%h %aI %s"` to inspect the local chain. These are local records of skill use. Keep the original Codex conversation as additional evidence. There is no cloud deployment or free-plan receipt yet.
