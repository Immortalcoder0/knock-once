# Requirement status · December 26, 2026

Tested on the local Docker stack and on the hosted Amplify preview, with the changes that follow commit `43c41e2`. "Passed" means a listed check ran and passed. "Partial" names what has not been tested.

| ID  | Status                                   | Evidence and gaps                                                                                                                                                                                                                                                       |
| --- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R01 | Failed as written                        | `/` opens a landing page, kept by owner decision, with the demo as its main button. The working board is at `/#/demo/overview`, needs no account and passes `tests/preview.mjs`.                                                                                        |
| R02 | Passed locally                           | `tests/requirements.mjs`: blank questions and invalid minutes are explained beside the field, focus moves to the first one and valid input is kept.                                                                                                                     |
| R03 | Passed locally                           | Adding, editing and withdrawing pass in `tests/resilience.mjs`. The database refuses overlaps, zero length, past starts and missing skills and allows adjacent windows in `tests/teams.mjs`. The form is checked in `tests/requirements.mjs`.                           |
| R04 | Passed                                   | `tests/planner.test.ts`, including 500 random boards against brute force.                                                                                                                                                                                               |
| R05 | Passed                                   | Every assigned item shows reviewer, time and reason. Changes are labeled in text, for example "Changed · was Sam at 9:05 AM".                                                                                                                                           |
| R06 | Passed                                   | Three scenarios, edits, undo and reset pass at 1380, 390 and 320 px.                                                                                                                                                                                                    |
| R07 | Passed locally and on the hosted preview | `tests/collaboration.mjs`, `tests/teams.mjs`, `tests/private.mjs`.                                                                                                                                                                                                      |
| R08 | Passed locally                           | One prompt covers the whole batch, and Discuss closes a question, in `tests/requirements.mjs`. Working through a batch passes in `tests/resilience.mjs`.                                                                                                                |
| R09 | Passed                                   | Decline excludes the reviewer, only the requester can retry, withdrawal replans, active reviews are protected.                                                                                                                                                          |
| R10 | Passed locally                           | Late answers are labeled in history and counted separately. `tests/requirements.mjs` waits for a real deadline to pass. The app stops accepting an answer once it notices the deadline has passed, so the test sends the late answer directly to the database function. |
| R11 | Passed with a simulated expiry           | Offline retry, conflicting edits, replans while typing and sign-in after a forced 401 all keep the draft. A real token expiry has not been waited out.                                                                                                                  |

## Bugs reproduced and fixed

- Declined questions returned to the same reviewer in team workspaces, because account IDs were lowercased before comparison.
- There was no way to ask declined reviewers again. Added in migration `20261226142637_retry_declined_reviewers.sql`.
- A draft answer was lost when the plan changed during typing.
- A rejected session showed "Offline" and left team data on screen.
- An open question form moved its deadline later as time passed.
- Submitting a blank answer did nothing and gave no message.
- Late answers were not labeled as late.

## Interface libraries

See [third-party notices](../THIRD_PARTY_NOTICES.md). Bundle size after compression rose from 85 to 176 kB of JavaScript and from 10 to 32 kB of CSS. The minute-by-minute schedule grid remains custom.

## Added after the requirements

`tests/account.mjs` passes locally: email confirmation, password change and reset, one reminder without question text, renaming, leaving, confirmed deletion and saved demo plans. `tests/membership.mjs` checks who the database lets rename, leave and delete.

## Not verified

Signed-in features in production, email delivery from the hosted site, real browser notifications (the test uses a stand-in), screen readers, measured contrast, 200% zoom and phones. `npm audit` reports three high-severity advisories through `@aws-amplifygen3/backend-client-js`.
