# Architecture

Knock Once is a static React app that talks directly to an Amplify Gen 3 backend. There is no server code of its own: the database enforces every rule that matters for access and consistency.

## Code layout

| Path             | Responsibility                                                              |
| ---------------- | --------------------------------------------------------------------------- |
| `src/planner.ts` | The scheduling algorithm. Pure functions, no dates or accounts.             |
| `src/model.ts`   | Workspace types, planning on real minutes and the demo's simulated changes. |
| `src/pages/`     | Landing page, demo and privacy page.                                        |
| `src/team/`      | Backend client, session, refreshing and the sign-in screens.                |
| `src/workspace/` | The workspace screen, shared by the demo and real teams.                    |
| `src/ui.tsx`     | The only entry point to the interface libraries.                            |
| `migrations/`    | Tables, access rules and database functions.                                |

Inside `src/workspace/`, `useWorkspaceState.ts` holds the state and actions, `views/` has one file per page and `panels/` one per dialog. Components read the state through `useWorkspace()`.

## Decisions

**One row per workspace.** Members, questions and windows live in one row with a revision number. Each change locks the row, so two people can't produce a half-applied plan. This suits small teams and is the reason for the limits of eight open questions and six windows.

**Changes carry the revision the person saw.** The database refuses a change based on an older revision. The app keeps the draft and offers to apply it to the latest version. Each request also has an ID, so a repeated request is applied once.

**The plan is calculated in the browser.** Everyone sees the same inputs and the same algorithm, so nothing has to be stored or kept in sync. Starting a review reserves its questions in the database, which protects them from later replanning.

**Time comes from the database.** The app measures the difference between the device clock and `ko_time()`, so a wrong device clock doesn't move deadlines. The demo uses a fixed clock.

**Refreshing slows down and stops.** A workspace in use checks every 5 seconds, then every 30 seconds after 2 minutes without activity. It pauses when hidden or after 10 minutes, so an abandoned tab doesn't keep the backend awake. With reminders on it checks once a minute instead. See `src/team/refresh.ts`.

**A daily request prevents the free plan's pause.** Amplify pauses a free backend after 7 days without use. `.github/workflows/keep-awake.yml` sends one database request a day, using the `BACKEND_URL` and `PUBLISHABLE_KEY` repository variables. Both values are already public in the built site.

**Drafts stay in memory.** Unsent text is kept per account in the tab and never written to disk, so it survives an expired session without reaching the next person on a shared computer.

## Access rules

- Only members can read a workspace. An invitation admits one person and expires after 24 hours.
- Tables accept inserts and updates only through the database functions. An owner can delete a workspace directly.
- Only the owner can invite, remove, rename and delete. Any other member can leave.
- Functions run with the caller's permissions, so row-level security still applies inside them.
- The built page has a content security policy that limits connections to the site and its backend. It is a meta tag, so it can't stop other sites from framing the page.
