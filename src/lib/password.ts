export const MIN_PASSWORD_LENGTH = 8;

/** The password rules shown on sign-up and reset. Supabase must be set to the same rules to enforce them. */
export function passwordError(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return "Include at least one letter and one number.";
  return null;
}
