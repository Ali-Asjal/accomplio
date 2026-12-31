# 17. A landing page at the front, and sign-in beside it

Status: accepted, 27 December 2026, and refined on 28 December

## Context

The first page was a card for signing in, with one sentence about the app. Someone who had never
seen Accomplio had to make an account, or a guest's, to find out what it was.

## Decision

- **`/` introduces the app, and `/sign-in` is where to get into it.** The sign-in page moved as it
  was. Whatever used to end at the card now goes to `/sign-in`: opening the app while signed out,
  signing out, deleting an account, and a sign-in that Google or GitHub refused.
- **The page follows one goal through one day,** from writing it down to looking back on the work. A
  rail down the side is its clock. The parts of the day share one goal, its milestones and one morning,
  so a visitor who types a goal of their own finds it on the calendar, in the session and on the clip.
- **Recording has the largest part,** because it makes Accomplio more than a calendar with a timer. A
  clip stands beside the calendar at the top, the session is shown with its camera on, and the
  timelapse has a title as large as those of the page's sections. The page also says plainly that the
  camera is off until asked for, keeps still pictures and no sound, and uploads none of them.
- **What it shows is the app.** The goal's card, the session, the studio and the dock are the app's
  own components. What each looks like is kept apart from accounts and saving, in `goal-face.tsx`,
  `session-face.tsx`, `clip-face.tsx` and `dock-face.tsx`, so that both can use it. The recorder is the
  app's too, with no camera behind it.
- **Pictures work where the app does.** The rest is pictures of the running app, taken by
  `npm run screens` with sample data. Its buttons for changing place and view have working ones over
  them, at positions the script measures, and in the tour a working dock stands at the foot. So nothing has to be
  repeated beside a picture to make it answer.
- **Pictures exist for each theme.** All three are in the page and hidden ones are lazy, so a browser
  fetches only the one that shows, without waiting for a script.
- **The footage is drawn.** A scene in SVG stands in for a camera, on the page and in the pictures of
  the gallery, where the app really recorded it. No one's own recording is in the repository.
- **Motion follows the visitor's scrolling or plays once,** through CSS, apart from the drawn scene.
  Browsers without scroll-driven animations show the finished page, and so do browsers set to less
  motion.
- **The serif is for the large titles,** as in ADR 12. The parts of the day are in Satoshi.
- **It loads none of the app's account code,** and keeps the rule of asking no other site for
  anything.

## Consequences

- A guest is two presses away instead of one. The page before the second says that guest accounts are
  deleted after a day.
- Pictures go out of date when the app's look changes, until `npm run screens` is run again. It needs
  the local database and an installed Chrome.
- `sharp`, which Next.js already installs, is now named as a development dependency for that script.
- A change to the focus view, the wrap-up, the studio, the dock or a goal's card shows on the landing
  page too.
- What the page says has to stay true. A feature goes on it once it is released, not before.
