// People sign in with a username; Supabase Auth needs an email, so each username maps to a hidden address on
// the app's own site. Nothing is ever sent there (emails are off, see supabase/README.md).

export const USER_DOMAIN = 'diegosanchez17.github.io';
const USERNAME = /^[a-z0-9][a-z0-9_-]{2,19}$/;

export const normalizeUsername = (raw: string): string => raw.trim().toLowerCase();
export const isValidUsername = (name: string): boolean => USERNAME.test(name);
export const usernameToEmail = (name: string): string => `${name}@${USER_DOMAIN}`;

// Accounts made by hand in Supabase with a real email keep showing that email.
export function displayName(email: string): string {
  const suffix = `@${USER_DOMAIN}`;
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}
