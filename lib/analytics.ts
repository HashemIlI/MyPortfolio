// Google tag IDs look like "G-ABC123XYZ9" (GA4), "GT-…" or "AW-…". Only letters, digits and
// hyphens are allowed because the ID is written into an inline <script> in app/layout.tsx.
const ANALYTICS_ID_PATTERN = /^[A-Z]{1,3}-[A-Z0-9-]{4,24}$/i;

export function isValidAnalyticsId(value: unknown): value is string {
  return typeof value === 'string' && ANALYTICS_ID_PATTERN.test(value);
}
