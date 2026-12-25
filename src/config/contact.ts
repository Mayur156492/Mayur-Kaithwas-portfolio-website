/**
 * Single source of truth for public contact channels.
 * Public email is supplied via VITE_CONTACT_EMAIL (e.g. in .env.local or deployment env).
 */
const DEFAULT_PUBLIC_EMAIL = 'kaithwasmayur141@gmail.com';

export const CONTACT_EMAIL: string =
  (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim() || DEFAULT_PUBLIC_EMAIL;

export const CONTACT_LINKS = {
  github: {
    url: 'https://github.com/Mayur156492',
    handle: '@Mayur156492',
  },
  linkedin: {
    url: 'https://www.linkedin.com/in/mayur-kaithwas-69241b385',
    label: 'Mayur Kaithwas',
  },
} as const;
