const CERT_DISPLAY_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2024-03" → "Mar 2024"; any other non-empty value is returned unchanged. */
export function formatCertDate(dateStr: string): string {
  if (!dateStr) return '';
  const m = dateStr.match(/^(\d{4})-(\d{2})$/);
  if (!m) return dateStr;
  const month = CERT_DISPLAY_MONTHS[parseInt(m[2], 10) - 1];
  return month ? `${month} ${m[1]}` : dateStr;
}
