// Every distance, time and count of the report rules (docs/phase-3-plan.md).
const MINUTE = 60 * 1000;

export const REPORT_RULES = {
  radiusM: 300,               // reach of a report, and how near the phone must be
  maxAgeMs: 60 * MINUTE,      // a power report counts this long
  pairWindowMs: 30 * MINUTE,  // the quorum must report within this span
  quorum: 2,
  unknownQuorum: 5,           // for a building with no subqueue
  socketMaxAgeMs: 180 * MINUTE,
  houseMatchM: 100,           // a tapped building's subqueue needs a listed house this near
  placeSubqueueM: 30,         // an added place takes subqueues of houses this near
  placeNameMax: 60,
} as const;

/** Where a place may be added: the boxes the imports and zones cover. */
export const SERVICE_AREAS = [
  { minLat: 49.765, maxLat: 49.905, minLon: 23.89, maxLon: 24.13 },   // Lviv
  { minLat: 49.771, maxLat: 49.798, minLon: 23.836, maxLon: 23.888 }, // Оброшине
] as const;

export const REPORT_LIMITS = {
  spotCooldownMs: 5 * MINUTE, // one power report per spot per device
  deviceReportsPerHour: 10,
  ipReportsPerHour: 30,
  devicePlacesPerDay: 5,
  ipPlacesPerDay: 15,         // fresh device IDs cannot flood; several people may share an IP
  placeWindowMs: 24 * 60 * MINUTE,  // the span of both place caps; rate rows live this long
  maxBodyBytes: 2048,
  cleanupAfterMs: 24 * 60 * MINUTE,
} as const;

/** How long GET /api/reports may be cached. */
export const REPORTS_MAX_AGE_S = 30;
