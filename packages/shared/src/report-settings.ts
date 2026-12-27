// Every distance, time and count of the report rules (docs/phase-3-plan.md).
const MINUTE = 60 * 1000;

export const REPORT_RULES = {
  radiusM: 300,               // reach of a report, and how near the phone must be
  maxAgeMs: 60 * MINUTE,      // a power report counts this long
  pairWindowMs: 30 * MINUTE,  // the quorum must report within this span
  quorum: 2,
  unknownQuorum: 5,           // for a building with no subqueue
  socketMaxAgeMs: 180 * MINUTE,
  crowdMaxAgeMs: 45 * MINUTE,  // seats change faster than sockets
  houseMatchM: 100,           // a tapped building's subqueue needs a listed house this near
  placeSubqueueM: 30,         // an added place takes subqueues of houses this near
  placeNameMax: 60,
} as const;

export const REPORT_LIMITS = {
  spotCooldownMs: 5 * MINUTE, // one power report per spot per device
  deviceReportsPerHour: 10,
  ipReportsPerHour: 30,
  deviceTriesPerHour: 30,     // every try counts, refused ones too (db/rate-tries.ts)
  ipTriesPerHour: 90,         // many phones may share one mobile network
  devicePlacesPerDay: 5,
  ipPlacesPerDay: 15,         // fresh device IDs cannot flood; several people may share an IP
  placeWindowMs: 24 * 60 * MINUTE,  // the span of both place caps; rate rows live this long
  maxBodyBytes: 2048,
  cleanupAfterMs: 24 * 60 * MINUTE,
} as const;

/** How long GET /api/reports may be cached. */
export const REPORTS_MAX_AGE_S = 30;
