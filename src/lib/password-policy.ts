export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 12;

export const PASSWORD_REQUIREMENT_HINT =
  "8\u201312 characters with uppercase, lowercase, and a number";

export function validateStrongPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return "Password must be 8\u201312 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter (A\u2013Z).";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter (a\u2013z).";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number (0\u20139).";
  }
  return null;
}

export function isStrongPassword(password: string): boolean {
  return validateStrongPassword(password) === null;
}
