export const POLICY_VERSION = '2026-12-03';
export const PRO_PLAN = { productId: 'networkiq_pro', priceId: 'networkiq_pro_monthly', monthlyCents: 900, currency: 'USD', trialDays: 7 } as const;
export const prohibitedRequests = [
  /\b(scrape|scraping|crawl)\b/i,
  /\b(bulk|mass|automated)\s+(messages?|outreach|emails?|invites?)\b/i,
  /\b(spam|doxx?ing|harass(?:ment)?|stalk(?:ing)?|phishing|malware|deepfakes?)\b/i,
  /\b(bypass|circumvent)\b.{0,40}\b(consent|security|limits?|rules?|access)\b/i,
  /\b(infer|rank|filter|exclude|target)\b.{0,60}\b(race|religion|ethnicity|sexuality|disability|pregnancy|political beliefs)\b/i,
];
export function requireSafeRequest(question: string) {
  if (prohibitedRequests.some(rule => rule.test(question))) throw new Error('This request is blocked by our responsible-use rules. No records were sent.');
}
export function subscriptionActive(status: string, endsAt: string | null, now: number) {
  const future = endsAt !== null && Date.parse(endsAt) > now;
  return (['active', 'trialing', 'past_due'].includes(status) && (endsAt === null || future)) || (status === 'canceled' && future);
}
export function trialActive(endsAt: string | null, now: number) { return endsAt !== null && Date.parse(endsAt) > now; }
export function safeScreenshotText() {
  return ['NetworkIQ', 'Private professional archive', 'Saved content encrypted on device', 'No archive data in this image', 'No automated outreach'];
}