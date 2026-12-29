const COMMON = new Set([
  'password1234', 'passw0rd1234', '123456789012', 'qwertyuiop12', 'letmein12345',
  'welcome12345', 'administrator', 'iloveyou1234', 'changeme1234', 'password12345',
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: unknown): string | null {
  if (typeof email !== 'string') return 'A valid email is required';
  const e = email.trim();
  if (e.length > 254 || !EMAIL_RE.test(e)) return 'A valid email is required';
  return null;
}

export function validateName(name: unknown): string | null {
  if (typeof name !== 'string') return 'Name is required';
  const n = name.trim();
  if (n.length < 2 || n.length > 80) return 'Name must be 2 to 80 characters';
  if (/[<>]/.test(n)) return 'Name contains invalid characters';
  return null;
}

/** Length-first policy (NIST 800-63B): 12+ chars, no composition rules, blocks trivially weak values. */
export function validatePassword(password: unknown, email: string, name: string): string | null {
  if (typeof password !== 'string') return 'Password is required';
  if (password.length < 12) return 'Password must be at least 12 characters';
  if (password.length > 128) return 'Password must be at most 128 characters';
  const lower = password.toLowerCase();
  if (COMMON.has(lower)) return 'That password is too common';
  if (/^(.)\1+$/.test(password)) return 'Password is too repetitive';
  if (lower === email.trim().toLowerCase() || lower === name.trim().toLowerCase()) {
    return 'Password must not match your email or name';
  }
  return null;
}
