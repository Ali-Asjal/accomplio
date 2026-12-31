/** Where the page's main button leads. */
export type Entry = { href: '/home' | '/sign-in'; label: string };

export const entryFor = (signedIn: boolean): Entry =>
  signedIn
    ? { href: '/home', label: 'Open Accomplio' }
    : { href: '/sign-in', label: 'Try Accomplio' };
