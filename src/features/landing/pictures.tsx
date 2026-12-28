import type { Pictures } from './app-window';
import {
  gallery,
  galleryPhone,
  goals,
  goalsPhone,
  home,
  homePhone,
  month,
  monthPhone,
  stats,
  statsPhone,
} from './screens';
import { Shot } from './shot';

const sizes = '(max-width: 90rem) 94vw, 84rem';

/** The app's screens with sample data. Their docks are left out, because a working one goes there. */
export const pictures: Pictures = {
  home: (
    <Shot
      screen={home}
      phone={homePhone}
      sizes={sizes}
      alt="Home on a Wednesday: the next thing today, and three current goals with their progress."
    />
  ),
  calendar: (
    <Shot
      screen={month}
      phone={monthPhone}
      sizes={sizes}
      alt="December in the calendar, with each day’s blocks coloured by goal."
    />
  ),
  goals: (
    <Shot
      screen={goals}
      phone={goalsPhone}
      sizes={sizes}
      alt="Goals as a list of cards, each with a bar of milestones, their due dates and buttons to plan or start them."
    />
  ),
  gallery: (
    <Shot
      screen={gallery}
      phone={galleryPhone}
      sizes={sizes}
      alt="The gallery of finished sessions. Each has its name, date and focused time, and the recorded ones show a picture from their timelapse with its length."
    />
  ),
  stats: (
    <Shot
      screen={stats}
      phone={statsPhone}
      sizes={sizes}
      alt="Stats for December: a calendar shaded by how much focus each day had, the total beside it, and a graph of focus by day split by tag."
    />
  ),
};
