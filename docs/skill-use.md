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
- 13:05 UTC — ran `aws amplifygen3 local migration create --description "private team board"`. CLI returned filename `20261226130500_private_team_board.sql`. Implement the schema through migrations with explicit authenticated grants and auth.uid() policies.

Keep local secrets and AWS account information out of evidence. Verify later release and deployment evidence separately.
