/**
 * SSRF guard for the SNS SubscriptionConfirmation handshake: only https URLs on genuine
 * AWS SNS hosts (sns.<region>.amazonaws.com[.cn]) may be fetched.
 */
export function isTrustedSnsSubscribeUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 2048) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.port !== '' || url.username || url.password) return false;
  return /^sns\.[a-z0-9-]+\.amazonaws\.com(\.cn)?$/.test(url.hostname);
}
