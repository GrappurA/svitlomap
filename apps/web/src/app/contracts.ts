// Props each feature receives. App.tsx owns the state; features do not import each other.
import type {
  AddressAnswer, MapPlace, PlaceRequest, ReportError, ReportFeed, ReportTarget, ReportValue, ScheduleAnswer,
  Subqueue,
} from "@svitlomap/shared";

export type Groups = ScheduleAnswer["groups"];
export interface Point { lat: number; lon: number }

/** Why a report was not sent; each has a message in report-text.ts. */
export type SendProblem =
  | ReportError | "offline" | "failed"
  | "location_insecure" | "location_unsupported" | "location_denied" | "location_failed";

export type SendOutcome = { ok: true } | { ok: false; problem: SendProblem };

/**
 * Sends a report from this phone (asks for its position) and, when accepted, refreshes the
 * feed so the report shows at once. Never rejects. Owned by App; any feature may get it.
 */
export type SendReport = (value: ReportValue, target: ReportTarget) => Promise<SendOutcome>;

/** What the form knows about a new place; the device ID is added when it is sent. */
export type NewPlace = Omit<PlaceRequest, "device">;

export type AddPlaceProblem = ReportError | "offline" | "failed";

export type AddPlaceOutcome =
  | { ok: true; place: MapPlace }
  | { ok: false; problem: AddPlaceProblem };

/** Stores a new place and refreshes the feed so it shows at once. Never rejects. */
export type AddPlace = (place: NewPlace) => Promise<AddPlaceOutcome>;

/** An address or manual choice about to be saved as a line. */
export interface LineDraft {
  subqueues: Subqueue[];
  label: string;
  point: Point | null;             // the address's building; null when it is not on the map
}

export interface MapViewProps {
  places: MapPlace[];
  groups: Groups;
  feed: ReportFeed;                // everyone's reports; the same object until it changes
  now: Date;
  onReport: SendReport;            // report buttons in the building and place popups
  origin: Point | null;            // where "nearest" is measured from, shown as a marker
  focus: Point | null;             // fly here when it changes
  highlight: Point | null;         // the place picked in the nearest list, shown with a ring
  onClearHighlight(): void;        // any tap on the map
  onPickPoint(point: Point): void; // tap on empty map, or «Шукати звідси» on a building
  /** While set, any tap only picks the point of a new place. */
  onPlacePoint: ((point: Point) => void) | null;
}

export interface NearestSheetProps {
  places: MapPlace[];
  groups: Groups;
  now: Date;
  feed: ReportFeed;
  origin: Point | null;
  onOrigin(point: Point): void;    // the phone's location
  onShow(point: Point): void;      // show a place on the map
  onAddPlace(): void;
  onClose(): void;
}

export interface AddPlaceSheetProps {
  point: Point | null;             // tapped on the map; null until then
  done: boolean;                   // the place was added
  add: AddPlace;
  onAdded(place: MapPlace): void;
  onClose(): void;
}

export interface AddressSearchProps {
  groups: Groups;
  now: Date;
  feed: ReportFeed;
  onNearby(point: Point | null, answer: AddressAnswer): void;  // null: no coordinates
  onSave(draft: LineDraft): void;
  onClose(): void;
}

export interface SavedLinesProps {
  groups: Groups;
  tomorrow: Groups;                // null until LOE has published tomorrow
  day: "today" | "tomorrow";
  onDay(day: "today" | "tomorrow"): void;
  now: Date;
  onReport: SendReport;            // «є світло» / «немає» on a line card
  draft: LineDraft | null;         // ask for a name and save it
  onDraftDone(): void;
  onClose(): void;
}
