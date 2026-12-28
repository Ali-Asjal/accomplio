import { useId } from 'react';
import { logoGlyph } from '@/domain/brand';

/** How many pictures the clip has. The scene is drawn anew for each, as a timelapse is. */
export const sceneFrames = 240;

/** A number from -1 to 1 that is the same every time for the same frame. */
function wobble(frame: number, seed: number) {
  const value = Math.sin(frame * 12.9898 + seed * 78.233) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

/** The same, but drifting: a person settles into a place for a while before moving on. */
function drift(frame: number, seed: number, every: number) {
  const step = Math.floor(frame / every);
  const part = Math.min(1, ((frame % every) / every) * 4);
  const from = wobble(step, seed);
  const to = wobble(step + 1, seed);
  return from + (to - from) * part * part * (3 - 2 * part);
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const px = (value: number) => value.toFixed(1);

/** The panes of sunlight on the wall, leaning further over as the sun climbs. */
function sunlight(progress: number) {
  const left = mix(700, 1010, progress);
  const lean = mix(250, 110, progress);
  const top = mix(120, 210, progress);
  const [wide, tall, gap] = [150, 190, 16];
  return [0, 1].flatMap((row) =>
    [0, 1].map((column) => {
      const x = left + column * (wide + gap) - row * (lean / 2);
      const y = top + row * (tall + gap) + column * 18;
      return [
        [x, y],
        [x + wide, y + 18],
        [x + wide - lean / 2, y + 18 + tall],
        [x - lean / 2, y + tall],
      ]
        .map(([across = 0, down = 0]) => `${px(across)},${px(down)}`)
        .join(' ');
    }),
  );
}

const shelves = [
  { y: 236, books: ['#5d6aa8', '#a8694a', '#d8c9a4', '#3f7d6d', '#8a4a44', '#c9973a'] },
  { y: 404, books: ['#c9b78c', '#40566f', '#3f7d6d', '#a8694a'] },
];

type DeskSceneProps = {
  /** How far through the morning it is, up to `sceneFrames`. */
  frame: number;
  /** For the scene as a camera sees it live: a clock for the small movements, in seconds or so. */
  moment?: number;
};

/**
 * A morning at a desk, standing in for footage. It is drawn so that nobody's own recording has to
 * be shown, and none is kept in the repository.
 */
export function DeskScene({ frame, moment }: Readonly<DeskSceneProps>) {
  const id = useId();
  const progress = frame / (sceneFrames - 1);
  const at = moment ?? frame;
  /** The jumps between one still and the next, which nothing seen live has. */
  const jump = (seed: number) => (moment === undefined ? wobble(frame, seed) : 0);
  // Up for a coffee two thirds of the way through.
  const away = progress > 0.62 && progress < 0.68;
  const lean = drift(at, 1, 26) * 16 + jump(2) * 2.5;
  const nod = drift(at, 3, 14) * 7 + jump(4) * 1.6;
  const sink = drift(at, 5, 34) * 8;
  const reach = moment === undefined && wobble(Math.floor(frame / 5), 6) > 0.72;
  const mug = progress < 0.3 ? 1128 : progress < 0.62 ? 1104 : 1150;
  const pages = 2 + Math.floor(progress * 7);
  const sun = { x: mix(210, 470, progress), y: mix(430, 150, progress) };

  return (
    <svg
      aria-hidden
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
    >
      <defs>
        <linearGradient id={`${id}-dawn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b4868" />
          <stop offset="0.6" stopColor="#c07f63" />
          <stop offset="1" stopColor="#f0b56a" />
        </linearGradient>
        <linearGradient id={`${id}-day`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8db4c8" />
          <stop offset="1" stopColor="#f3e2b6" />
        </linearGradient>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a06f3c" />
          <stop offset="1" stopColor="#6d4823" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-window`}>
          <rect x="150" y="96" width="420" height="470" />
        </clipPath>
      </defs>

      <rect width="1600" height="900" fill="#4a3d2c" />

      <g clipPath={`url(#${id}-window)`}>
        <rect x="150" y="96" width="420" height="470" fill={`url(#${id}-dawn)`} />
        <rect
          x="150"
          y="96"
          width="420"
          height="470"
          fill={`url(#${id}-day)`}
          opacity={px(Math.min(1, progress * 1.5))}
        />
        <circle cx={px(sun.x)} cy={px(sun.y)} r="34" fill="#ffe9ad" />
        <g fill="#fff6df" opacity="0.55">
          <ellipse cx={px(260 + progress * 150)} cy="190" rx="74" ry="13" />
          <ellipse cx={px(470 - progress * 60)} cy="262" rx="58" ry="10" />
        </g>
        <path
          d="M150 566V470h46v-34h40v52h34v-86h52v70h38v-40h58v62h40v-98h44v74h68v96Z"
          fill="#3a3f52"
          opacity="0.9"
        />
        <path d="M150 566v-52c70-24 130 6 206-10s150-18 214 6v56Z" fill="#26301f" />
      </g>
      <g fill="none" stroke="#2c2318" strokeWidth="16">
        <rect x="150" y="96" width="420" height="470" />
        <path d="M360 96v470M150 322h420" strokeWidth="10" />
      </g>
      <rect x="128" y="566" width="464" height="20" rx="4" fill="#2c2318" />

      <g fill="#ffd98a" opacity={px(mix(0.12, 0.3, progress))}>
        {sunlight(progress).map((points) => (
          <polygon key={points} points={points} />
        ))}
      </g>

      <g>
        {shelves.map(({ y, books }) => (
          <g key={y}>
            {books.map((color, index) => (
              <rect
                key={color}
                x={1212 + index * 34}
                y={y - 96 - ((index * 23) % 31)}
                width="28"
                height={96 + ((index * 23) % 31)}
                rx="3"
                fill={color}
              />
            ))}
            <rect x="1180" y={y} width="340" height="14" rx="3" fill="#2c2318" />
          </g>
        ))}
        {/* A plant, turning a little towards the light. */}
        <g transform={`rotate(${px(-3 * progress + jump(9) * 0.5)} 1448 404)`}>
          <path
            d="M1448 360c-8-46-44-62-62-58 4 34 30 58 62 58ZM1448 360c0-54 26-84 52-86 6 40-18 78-52 86ZM1448 360c-14-40-10-86 6-106 18 26 14 74-6 106Z"
            fill="#4f7f55"
          />
          <path d="M1418 356h60l-9 48h-42Z" fill="#b0603f" />
        </g>
      </g>

      <circle
        cx="664"
        cy="640"
        r="230"
        fill={`url(#${id}-lamp)`}
        opacity={px(mix(0.95, 0, Math.min(1, progress * 1.4)))}
      />

      {/* The chair, and whoever is in it. */}
      <path d="M716 900V704c0-52 34-84 84-84h120c50 0 84 32 84 84v196Z" fill="#221b13" />
      {!away && (
        <g transform={`translate(${px(lean)} ${px(sink)})`}>
          <path
            d="M668 900c0-132 44-208 128-226l64-14 64 14c84 18 128 94 128 226Z"
            fill="#5f6db3"
          />
          <path d="M796 674c22 30 106 30 128 0l-26-18h-76Z" fill="#4d5a99" />
          <path d="M828 590h64v66c0 34-64 34-64 0Z" fill="#a8714c" />
          <g transform={`rotate(${px(nod)} 860 610)`}>
            <path
              d="M770 500c-6-84 38-128 92-128s98 46 90 130c-4 38-14 60-26 74H796c-14-16-24-40-26-76Z"
              fill="#241812"
            />
            <circle cx="872" cy="362" r="40" fill="#241812" />
            <path
              d="M796 500c0-44 24-66 64-66s64 22 64 66c0 66-26 118-64 118s-64-52-64-118Z"
              fill="#c68b62"
            />
            <path
              d="M792 506c4-58 40-60 74-86 14 30 46 34 62 86 10-70-14-108-66-108s-80 36-70 108Z"
              fill="#241812"
            />
            <g fill="none" stroke="#1a120c" strokeWidth="6" strokeLinecap="round">
              <path d="M822 532c8 6 18 6 26 0M874 532c8 6 18 6 26 0" />
              <path d="M850 584c6 4 14 4 20 0" strokeWidth="5" />
            </g>
            <g fill="none" stroke="#ffc709">
              <path d="M784 520c-10-104 28-152 78-152s86 48 76 152" strokeWidth="11" />
            </g>
            <rect x="768" y="500" width="30" height="62" rx="14" fill="#ffc709" />
            <rect x="922" y="500" width="30" height="62" rx="14" fill="#ffc709" />
          </g>
          <path
            d={
              reach
                ? 'M1000 742c64 34 92 58 108 108l-54 22c-30-40-66-62-104-76Z'
                : 'M1002 742c42 52 40 96 4 134l-84-10 10-44c26-6 36-22 30-46Z'
            }
            fill="#5563a6"
          />
          <path d="M718 742c-42 52-40 96-4 134l84-10-10-44c-26-6-36-22-30-46Z" fill="#5563a6" />
        </g>
      )}

      <rect y="838" width="1600" height="62" fill={`url(#${id}-wood)`} />
      <rect y="838" width="1600" height="6" fill="#c69352" opacity={px(mix(0.35, 0.9, progress))} />

      {/* On the desk: a lamp, a laptop, a mug that moves and a pile that grows. */}
      <g>
        <path
          d="M540 838h96M588 834 566 700l84-104"
          fill="none"
          stroke="#17120c"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path d="m628 566 66 52-58 44c-22-22-30-62-8-96Z" fill="#17120c" />
      </g>
      <g>
        <path d="M724 836 742 700c2-12 8-18 20-18h196c12 0 18 6 20 18l18 136Z" fill="#cfc7b6" />
        <path d="M712 830h296l8 14H704Z" fill="#8f8877" />
        <path transform="translate(787.6 675.6) scale(0.114)" d={logoGlyph} fill="#d49a00" />
      </g>
      <g transform={`translate(${String(mug)} 0)`}>
        <path d="M0 776h58v46c0 10-8 16-18 16H18c-10 0-18-6-18-16Z" fill="#f0e6d0" />
        <path d="M58 788c26-4 26 34 0 32" fill="none" stroke="#f0e6d0" strokeWidth="8" />
      </g>
      <g>
        {Array.from({ length: pages }, (_, index) => (
          <rect
            key={index}
            x={px(1268 + wobble(index, 12) * 8)}
            y={826 - index * 11}
            width="172"
            height="11"
            rx="2"
            fill={index % 3 === 1 ? '#c9973a' : index % 3 === 2 ? '#d8d0bf' : '#ece4d2'}
          />
        ))}
      </g>

      {/* The room gets lighter through the morning. */}
      <rect width="1600" height="900" fill="#120d06" opacity={px(mix(0.42, 0.04, progress))} />
    </svg>
  );
}
