// Usage: node scripts/hash-password.cjs   (prompts without echo is not available in plain node; pass via stdin)
//   echo MyPassword | node scripts/hash-password.cjs
// Prints a scrypt hash to put in AUTH_USERS as "passwordHash". The password itself is never stored.
const crypto = require('crypto');

const N = 32768, r = 8, p = 1, keylen = 64;
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const password = input.replace(/\r?\n$/, '');
  if (password.length < 12) {
    console.error('Password must be at least 12 characters.');
    process.exit(1);
  }
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, keylen, { N, r, p, maxmem: 128 * 1024 * 1024 });
  console.log(`scrypt$${N}$${r}$${p}$${salt.toString('hex')}$${hash.toString('hex')}`);
});
