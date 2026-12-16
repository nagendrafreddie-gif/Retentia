// Password policy shared by client inputs and server actions (no server-only imports).

export const PASSWORD_POLICY_MESSAGE =
  "Password must be at least 8 characters long and include at least one uppercase letter, one number, and one special character.";

export const PASSWORD_RULES: { id: string; label: string; test: (pw: string) => boolean }[] = [
  { id: "length", label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { id: "upper", label: "At least 1 uppercase letter (A-Z)", test: (pw) => /[A-Z]/.test(pw) },
  { id: "number", label: "At least 1 number (0-9)", test: (pw) => /[0-9]/.test(pw) },
  { id: "special", label: "At least 1 special character (e.g. !@#$%^&*)", test: (pw) => /[^A-Za-z0-9\s]/.test(pw) },
];

export function isStrongPassword(pw: string): boolean {
  return PASSWORD_RULES.every((r) => r.test(pw));
}

/** Returns the policy error message, or null when the password is acceptable. */
export function passwordPolicyError(pw: string): string | null {
  return isStrongPassword(pw) ? null : PASSWORD_POLICY_MESSAGE;
}
