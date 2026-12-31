# 19. Name and address

Status: accepted, 31 December 2026

## Context

The app was called Intent and lived at `intent-eta-steel.vercel.app`. Mail can't be sent from a
`vercel.app` address, so signing in with an email address and password was built but hidden there
(see [ADR 14](0014-email-confirmation-and-reset.md)).

## Decision

- **The app is called Accomplio, at `https://accomplio.co`.** That is the only address that serves
  it. `www.accomplio.co` and the `vercel.app` address redirect there, because a sign-in, and Google
  and GitHub, work at one address only.
- **Pages give their full address** to search engines and shared links, from `BETTER_AUTH_URL`.
- **Resend sends mail from `accomplio.co`,** which turns email sign-in on with no change to the code.
- **Names kept in the browser changed too:** the recordings' database, the display choices and the
  theme's cookie. A browser keeps these for one address, so none of them could have moved to the new
  one anyway.

## Consequences

- Accounts, goals and sessions are the same at the new address. Everyone signs in again.
- Recordings stay behind in the browser, under the old address, where the app can no longer show or
  delete them. Clips have to be downloaded before the move.
- Display choices start afresh.
