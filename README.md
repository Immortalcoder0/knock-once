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
4. In the second profile open My reviews, start the batch and answer. Check the first profile for the answer in Decisions and the updated totals in Insights. A workspace in use refreshes every five seconds and pauses when the tab is hidden or unused.

Invitations expire after 24 hours. Localhost links work only on this machine. The demo uses sample data and a simulated clock. Live workspaces use server time. Sign-up and team handoffs also pass on the hosted Amplify preview. Recovery emails pass locally; delivery from the hosted site has not been checked.

## How it works

[Architecture](docs/architecture.md) explains the code layout, the database rules and the decisions behind them. In short:

- The browser plans up to eight open questions across six windows of one to five minutes. It covers as many deadlines as possible, then uses the fewest check-ins, then finishes earliest.
- Amplify Gen 3 provides accounts and PostgreSQL. Row-level security and database functions decide who can read or change a workspace.
- Coverage is a prediction. Only recorded responses count as answers.

## Tests

| Command             | What it needs                                      | What it covers                                                              |
| ------------------- | -------------------------------------------------- | --------------------------------------------------------------------------- |
| `npm test`          | Nothing                                            | Planner, compared with brute force on 500 random boards, and refresh pace   |
| `npm run test:demo` | `npm run build` and a Playwright browser           | The built demo at five widths, page errors and the content security policy  |
| `npm run test:full` | `aws amplifygen3 local run` on ports 3001 and 5173 | Database rules, two-person handoff, drafts, late answers and account emails |

`test:full` creates accounts, so run it only against the disposable local stack. Set `TEST_BROWSER` to a Chromium executable, or run `npx playwright install chromium`. GitHub Actions runs the first two on every push.

See [requirement status](docs/requirements.md) for evidence and known gaps, and [CONTRIBUTING.md](CONTRIBUTING.md) before changing code.

## Known limits

- Reminders work while Knock Once is open in a browser tab. There are no push, email or chat reminders.
- An account can't be deleted from the app. An owner can delete a workspace, and a member can leave one.
- Email confirmation is optional. Amplify's shared sender is limited to 100 emails a day.
- `npm audit` reports a high-severity advisory in `better-auth`, through the Amplify client. It concerns phone number sign-up, which this app doesn't use. No fixed version was available on December 26, 2026.

## Credits

Project code is available under the [MIT license](LICENSE). The UI uses original SVG artwork, Lucide icons and Manrope from Fontsource. Interface library licenses are listed in [third-party notices](THIRD_PARTY_NOTICES.md). Preserve third-party licenses when distributing dependencies.
