# Contributing

1. Follow [Run the full app](README.md#run-the-full-app).
2. Make the change with a test that fails without it.
3. Run `npm run format`, `npm test`, `npm run build` and `npm run test:demo`. If you touched accounts, workspaces or the database, also run `npm run test:full`.

## Database changes

- Never edit an applied migration. Create a new one with `aws amplifygen3 local migration create --description "..."`.
- Keep row-level security on, grant only what a role needs and add a test for who is refused.
- Deploy to preview and check it before production. Rolling back the site doesn't roll back the database.

## Conventions

- Import interface components from `src/ui.tsx`, not from the libraries.
- Never count planned coverage as an answer.
- Keep `.secrets/`, `.env` files and local state out of commits.

Report a security problem through [GitHub's private reporting](https://github.com/Immortalcoder0/knock-once/security/advisories/new) if it is available, and never include account data in a public issue.
