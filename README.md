# Knock Once

**Four quick decisions. Two busy reviewers. Can every deadline fit?**

An interactive planner for teams that share a handful of reviewers. Built for the Amplify Your Ideas competition, Commercial Potential. This milestone is a simulator with a real private save feature. Shared live reviews, invitations, payment and public deployment are still pending.

[Amplify skill evidence](docs/skill-use.md) · [Local test record](docs/verification.txt)

## Try it

1. Switch from Optimized to First available. Sam picks up copy first. One of four questions can no longer fit.
2. Switch back. Moving copy to Jo makes room for both pricing and pickup.
3. Move the pricing deadline earlier. The planner shows the request it cannot cover. Add Aya’s minute to recover it.
4. Edit a question or offer time. Select a scheduled question to practice answering, declining or sending it to discussion. Answers update the simulation. Undo restores the preceding board.
5. My plans lets a signed-in account save one private simulation. Load an existing snapshot before replacing it. Reset changes the screen only. Sign out to clear the screen.

## Run locally

Use Node 22.12+ with npm. From this repository run `npm ci`, `npm test` and `npm run build`. For the standalone planner run `npm run dev`. Without the backend environment values, the private snapshot feature is disabled.

For the full local app, start Docker Desktop, use the AWS CLI with Amplify Gen 3 and run `aws amplifygen3 local run` instead of starting Vite separately. The command starts the database, applies migrations and supplies the SDK environment to Vite. Open the printed localhost URL. Run `aws amplifygen3 local stop` when finished. The CLI extracted for this workspace is also available from PowerShell as `..\work\cli\Amazon\AWSCLIV2\aws.exe`.

The Vite config makes only AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY available to client code. Never include privileged credentials or local state in source control.

## Verification

The local integration scripts expect the default local Amplify ports 3001 and 5173 and local email verification disabled. They create disposable local accounts. Never point them at production.

- `node tests/private.mjs` exercises the actual Amplify SDK with two accounts and an anonymous visitor.
- `npx playwright install chromium` then `node tests/preview.mjs` checks the responsive example and a private round trip. A local Chromium executable can be provided with TEST_BROWSER. Screenshots go to test-results.
- The TypeScript scheduler uses disjoint subsets of up to eight one-minute questions across up to six windows. It maximizes answers within deadlines, minimizes sessions and then prefers earlier completion. Tests use independent brute-force placement. Check-ins are planned bundles, not observed interruptions.

## Architecture

React and TypeScript render an editable in-memory board. A deterministic local solver keeps the public experience independent of the network. The account dialog loads the Amplify browser client on demand. PostgreSQL row-level security restricts each snapshot to its owner, with revision-based update checks. No hosted usage or user impact has been measured yet.

Artwork is project-specific SVG. The interface uses Lucide icons and Manrope from Fontsource. Retain the relevant licenses when distributing the project.
