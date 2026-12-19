// The comparison period: COMPARE_UNTIL is the last Kyiv day (YYYY-MM-DD) that is still compared.
const kyivDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit",
});

/** True when `until` is set and today in Kyiv is later than it. */
export function comparisonOver(until: string | undefined, now: Date): boolean {
  if (!until) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until)) throw new Error(`COMPARE_UNTIL must be YYYY-MM-DD, got "${until}"`);
  return kyivDay.format(now) > until;
}
