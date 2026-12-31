# Accomplio

[![CI](https://github.com/Ali-Asjal/accomplio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Ali-Asjal/accomplio/actions/workflows/ci.yml)

A web-first focus hub: time blocking, goals with milestones, and private webcam timelapses.

**[See what it does](https://accomplio.co)**, then choose **Try Accomplio** and
**Continue as guest**. It needs no account, and starts with sample goals and a planned week.

![A block is moved to another day in the calendar, a milestone is ticked off, the month’s focus shows in the stats, and a session starts with its timer running](docs/images/demo.gif)

## What it does

![A week in the calendar, with planned blocks and the time worked on each](docs/images/calendar.png)

- **Plan:** drag blocks around a day, week or month, by pointer, touch or keyboard. Repeats can be
  changed for one day, the days that follow or all of them.
- **Move goals forward:** progress is the milestones completed. A milestone can go on the calendar as
  a task, and ticking it there completes it.
- **Focus:** time a session with a stopwatch, a countdown or a pomodoro, and see the time worked
  against the plan.
- **Record, if you want to:** turn a session into a timelapse, then trim, crop and label it in the
  studio. Recording needs a current Chrome or Edge on a computer. Everything else works in other
  browsers.
- **Look back:** stats by day, tag and goal, and a history to filter and export.
- **Change your mind:** a deleted goal or milestone can be restored for 30 days, with what was planned
  for it.

![Goals with their milestones, due dates and focused time](docs/images/goals.png)

## Privacy

Footage never leaves the browser. Frames are captured, stored, rendered and edited there, and the
server only learns a clip's length, size and shape. The microphone is never used, there are no
analytics, and the content security policy lets pages contact only this site. See the
[privacy page](https://accomplio.co/privacy).

## How it is built

Next.js, React and strict TypeScript, with PostgreSQL through Prisma, Better Auth, TanStack Query,
Tailwind CSS, WebCodecs and IndexedDB.

```mermaid
flowchart LR
  subgraph Browser
    UI[React UI<br/>src/features] --> Media[Capture, storage, render<br/>src/media, in workers]
    Media --> IDB[(IndexedDB<br/>footage)]
  end
  UI -- "/api/v1, checked with Zod" --> Services[Services<br/>src/server]
  Services --> DB[(PostgreSQL<br/>plans, goals, session times)]
  Domain[Pure rules<br/>src/domain] -.-> UI
  Domain -.-> Media
  Domain -.-> Services
```

Lint rules enforce the boundaries: `src/domain` has no framework or browser code, `src/media` knows
nothing of React or the server, and only `src/server` can reach the database.

Some decisions worth reading, out of [all of them](docs/adr):

- [Sampling still frames](docs/adr/0007-capture.md) in a worker instead of recording video, so that a
  crash loses next to nothing and storage has a fixed limit.
- [WebCodecs over FFmpeg.wasm](docs/adr/0008-renderer.md), after
  [a benchmark](docs/benchmarks/render.md): 14 seconds against 86 for a 60-second 1080p video.
- [Calendar changes that show at once](docs/adr/0005-instant-calendar-changes.md), with undo, and are
  sent again after a reload.
- [Keeping a guest's work](docs/adr/0015-connected-accounts-and-guest-upgrade.md) by upgrading the
  account in place.

## Status

Planning, goals, sessions, recording and the studio work. Still to come are a fallback for browsers
that can't sample frames, a storage manager, and focus detection that runs in the browser. Recording
has been [measured for 30 minutes](docs/benchmarks/capture.md) in a hidden tab with a simulated
camera, but not yet for hours with a real one.

## Local setup

Needs Node.js 26 (24 or newer works) and npm. Docker isn't needed: the local database is
[`prisma dev`](https://www.prisma.io/docs/postgres/database/local-development).

```sh
npm ci
npm run db:start   # prints the database URL
```

Copy `.env.example` to `.env` and fill it in, then:

```sh
npm run db:deploy
npm run dev
```

Keep `DATABASE_POOL_MAX=1` with `prisma dev`. It returns the wrong rows to parallel connections.

To create a migration (`npm run db:migrate`), also set `SHADOW_DATABASE_URL` as `.env.example`
describes.

`npm ci` also downloads the Satoshi typeface, which its licence keeps out of the repository. If that
fails, the app uses the system's font, and `npm run fonts` tries again.

Guest and email sign-in work with no further setup. Mail is written to the `.mail` folder instead of
being sent, so that is where to find the links for confirming an address or choosing a new password.
Email sign-in is hidden if `MAIL_OUTBOX` is empty. The Google and GitHub buttons show once their ID
and secret are in `.env`:

- **Google:** create an OAuth client for a web application with the redirect URI
  `http://localhost:3000/api/auth/callback/google`.
- **GitHub:** create an OAuth app with the callback URL
  `http://localhost:3000/api/auth/callback/github`.

## Deployment and privacy

See [`docs/deployment.md`](docs/deployment.md) and [`docs/privacy.md`](docs/privacy.md).

## Checks

| Command                    | What it does                                      |
| -------------------------- | ------------------------------------------------- |
| `npm run format:check`     | Formatting                                        |
| `npm run lint`             | Lint rules, including the architecture boundaries |
| `npm run typecheck`        | Strict TypeScript                                 |
| `npm test`                 | Unit tests                                        |
| `npm run test:integration` | API and user isolation tests, against Postgres    |
| `npm run test:e2e`         | Browser tests, using an installed Google Chrome   |

The last two need a running, migrated database.

`npm run screens` retakes the pictures on the landing page, the one for shared links and the moving one
above from the running app, with sample data.
Run it, beside `npm run dev`, after a change to how those pages look.

## Credits

Camera-based timelapse recording and aspects of its UI presentation were inspired by
[Latent](https://trylatent.co/), an iOS focus-timelapse app. Accomplio is independently developed and is
not affiliated with or endorsed by Latent.

## Licence

[MIT](LICENSE). Two typefaces have their own: Instrument Serif is under the
[SIL Open Font License](public/fonts/instrument-serif-OFL.txt), and Satoshi isn't in the repository.
Report security problems [privately](SECURITY.md).
