# Requirement status · December 26, 2026

Tested on the local Docker stack and on the hosted Amplify preview, with the changes that follow commit `43c41e2`. "Passed" means a listed check ran and passed. "Partial" names what has not been tested.

| ID | Status | Evidence and gaps |
| --- | --- | --- |
| R01 | Failed as written | `/` opens a landing page, kept by owner decision, with the demo as its main button. The working board is at `/#/demo/overview`, needs no account and passes `tests/preview.mjs`. |
| R02 | Partial | Creating and editing pass. Inline messages for each invalid input are untested. |
| R03 | Partial | Adding, editing and withdrawing pass in `tests/resilience.mjs`. Overlap rejection is unit tested in the planner but not against the database. |
| R04 | Passed | `tests/planner.test.ts`, including 500 random boards against brute force. |
| R05 | Passed | Every assigned item shows reviewer, time and reason. Changes are labeled in text, for example "Changed · was Sam at 9:05 AM". |
| R06 | Passed | Three scenarios, edits, undo and reset pass at 1380, 390 and 320 px. |
| R07 | Passed locally and on the hosted preview | `tests/collaboration.mjs`, `tests/teams.mjs`, `tests/private.mjs`. |
| R08 | Partial | Reviewing a whole batch in sequence passes. The single due prompt and Discuss are untested. |
| R09 | Passed | Decline excludes the reviewer, only the requester can retry, withdrawal replans, active reviews are protected. |
| R10 | Partial | Outcomes, history and export work. A late answer has not been tested end to end. |
| R11 | Passed with a simulated expiry | Offline retry, conflicting edits, replans while typing and sign-in after a forced 401 all keep the draft. A real token expiry has not been waited out. |

## Bugs reproduced and fixed

- Declined questions returned to the same reviewer in team workspaces, because account IDs were lowercased before comparison.
- There was no way to ask declined reviewers again. Added in migration `20261226142637_retry_declined_reviewers.sql`.
- A draft answer was lost when the plan changed during typing.
- A rejected session showed "Offline" and left team data on screen.
- An open question form moved its deadline later as time passed.

## Interface libraries

See [third-party notices](../THIRD_PARTY_NOTICES.md). Bundle size after compression rose from 85 to 176 kB of JavaScript and from 10 to 32 kB of CSS. The minute-by-minute schedule grid remains custom.

## Not verified

Production deployment, email delivery, screen readers, measured contrast, 200% zoom and phones. `npm audit` reports three high-severity advisories through `@aws-amplifygen3/backend-client-js`.
