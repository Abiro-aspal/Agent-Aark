import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  isAdmin: boolean;
  createdAt: string;
}

// Interim file-backed store (gitignored .data/). Replace with a database before running multiple replicas.
function storePath(): string {
  return process.env.USER_STORE_PATH || path.join(process.cwd(), '.data', 'users.json');
}

function assertFileStoreWritable(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('File-backed user registration is disabled in production; configure a shared user database.');
  }
}

export function listStoredUsers(): StoredUser[] {
  try {
    const parsed = JSON.parse(fs.readFileSync(storePath(), 'utf-8'));
    if (!Array.isArray(parsed) || parsed.some((user) =>
      !user ||
      typeof user.id !== 'string' ||
      typeof user.email !== 'string' ||
      typeof user.name !== 'string' ||
      typeof user.passwordHash !== 'string' ||
      typeof user.isAdmin !== 'boolean' ||
      typeof user.createdAt !== 'string'
    )) {
      throw new Error('User store has an invalid data structure.');
    }
    return parsed as StoredUser[];
  } catch (err: any) {
    if (err?.code === 'ENOENT') return [];
    console.error('[userStore] Failed to read user store; refusing authentication or writes.', err);
    throw new Error('User store is unavailable or invalid.', { cause: err });
  }
}

export function findStoredUser(email: string): StoredUser | undefined {
  if (process.env.NODE_ENV === 'production') return undefined;
  const e = email.trim().toLowerCase();
  return listStoredUsers().find((u) => u.email === e);
}

/** Returns null when the email is already registered. Self-signup never grants admin. */
export function createStoredUser(input: { email: string; name: string; passwordHash: string }): StoredUser | null {
  assertFileStoreWritable();
  const users = listStoredUsers();
  const email = input.email.trim().toLowerCase();
  if (users.some((u) => u.email === email)) return null;

  const user: StoredUser = {
    id: `user-${crypto.randomUUID()}`,
    email,
    name: input.name.trim(),
    passwordHash: input.passwordHash,
    isAdmin: false,
    createdAt: new Date().toISOString(),
  };
  users.push(user);

  const file = storePath();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
  return user;
}
