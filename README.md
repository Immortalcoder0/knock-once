# Knock Once

Knock Once helps product teams get small decisions from busy reviewers. A requester asks a one-minute question, picks a skill and sets a deadline. The planner groups compatible questions into review sessions. Team leads can see which questions still need time and which decisions were answered on time.

Built for Amplify Your Ideas · Commercial Potential · #commercial-potential

[Amplify installation and first build](docs/skill-use.md) · [Team build and verification](docs/team-build.md)

## Try the demo

Open [the hosted demo](https://knock-once.amplify.app/#/demo/overview); no account is needed. With the local server running, use [the local demo](http://localhost:5173/#/demo/overview). Compare First available with Optimized. Giving Jo the copy review frees Sam to handle another decision. Move a deadline earlier and look for the question that loses coverage. Add time, inspect Schedule and try answering a question. Undo and reset are available in the demo. A signed-in user can save a private snapshot.

## Run the full app

Install Node.js 22.12+ with npm, Docker Desktop and an AWS CLI version with the amplifygen3 command. Start Docker and run these commands in the repository root.

```sh
npm ci
npm test
npm run build
aws amplifygen3 local run
```

The last command starts the local database and auth service, applies migrations and supplies the backend environment to Vite. Follow the printed URL. Stop the stack with `aws amplifygen3 local stop`. For an offline simulation without team or account features use `npm run dev` by itself.

The Vite build reads AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY. For a connected build these must come from the target Amplify environment. Keep privileged keys, local state and account data out of source control.

## Try a team handoff

1. [Create an account](http://localhost:5173/#/app/signup), name a workspace and open Team.
2. Copy a single-use invitation. Open it in a separate browser profile on the same machine. Create a second account, join and offer a review window with a skill.
3. In the first profile ask a question requiring that skill. Choose a deadline after the window. Inspect the assignment in Schedule.
4. In the second profile open My reviews, start the batch and answer. Check the first profile for the answer in Decisions and the updated totals in Insights. Visible workspaces refresh every five seconds.

Invitations expire after 24 hours. Localhost links work only on this machine. The demo uses sample data and a simulated clock. Live workspaces use server time. Sign-up and team handoffs also pass on the hosted Amplify preview. Recovery email delivery and hosting costs remain unverified.

## Design and limits

React, TypeScript and Vite provide the UI, with HeroUI actions, Mantine dialogs and forms, Midone cards and Tremor charts wired together in `src/ui.tsx`. The browser planner considers up to eight pending questions and six windows of up to five minutes each over 24 hours. It maximizes timely answers, minimizes sessions and breaks ties in favor of earlier completion. Coverage is a prediction. Actual answers are recorded separately.

Amplify Gen 3 provides authentication and PostgreSQL. Row-level security protects private plans and team data. Database functions check membership, roles and revisions and reserve active review batches. A conflicting edit leaves the user's draft available for retry.

## Verification

Run these scripts against the disposable local stack only. They create test accounts and expect local email confirmation disabled, backend port 3001 and frontend port 5173. Use TEST_BROWSER to specify a Chromium executable or install Chromium with Playwright.

```sh
node tests/private.mjs
node tests/teams.mjs
npx playwright install chromium
node tests/preview.mjs
node tests/collaboration.mjs
node tests/views.mjs
node tests/resilience.mjs
node tests/requirements.mjs
```

Inspect test-results for screenshots and the views log for overflow or page errors. See [requirement status](docs/requirements.md) and [verification notes](docs/team-build.md) for the scope of the tests.

## Credits

Project code is available under the [MIT license](LICENSE). The UI uses original SVG artwork, Lucide icons and Manrope from Fontsource. Interface library licenses are listed in [third-party notices](THIRD_PARTY_NOTICES.md). Preserve third-party licenses when distributing dependencies.
