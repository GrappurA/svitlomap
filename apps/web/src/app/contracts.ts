// Props each feature receives. App.tsx owns the state; features do not import each other.
import type { ReactNode } from "react";
import type {
  AddressAnswer, MapPlace, PlaceRequest, ReportError, ReportFeed, ReportTarget, ReportValue, ScheduleAnswer,
  Street, Subqueue,
} from "@svitlomap/shared";
import type { CitySchedules } from "../state/use-city-schedules.ts";

export type Groups = ScheduleAnswer["groups"];
export interface Point { lat: number; lon: number }

/** A building tapped on the map: its middle and what is known of its підчерга. */
export interface PickedBuilding extends Point { subqueues: Subqueue[] }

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

/** The street and house number someone looked up. */
export interface AskedAddress { street: Street; house: string }

/** An address or manual choice about to be saved as a line. */
export interface LineDraft {
  subqueues: Subqueue[];
  label: string;
  point: Point | null;             // the address's building; null when it is not on the map
  asked: AskedAddress | null;      // to start from when it is changed; null: no address given
}

export interface MapViewProps {
  places: MapPlace[];
  groups: Groups;
  hoursDate?: string | null;       // set when `groups` are the hours of an earlier day
  feed: ReportFeed;                // everyone's reports; the same object until it changes
  now: Date;
  onReport: SendReport;            // report buttons in the building and place popups
  origin: Point | null;            // where "nearest" is measured from, shown as a marker
  focus: Point | null;             // fly here when it changes
  highlight: Point | null;         // the place picked in the nearest list, shown with a ring
  onClearHighlight(): void;        // any tap on the map
  onPickPoint(point: Point): void; // press and hold, or «Шукати звідси» on a building
  /** While set, any tap only picks the point of a new place. */
  onPlacePoint: ((point: Point) => void) | null;
  /** While set, a tap only picks a building; empty ground does nothing. */
  onPickBuilding: ((building: PickedBuilding) => void) | null;
}

export interface NearestSheetProps {
  places: MapPlace[];
  groups: Groups;
  hoursDate?: string | null;
  now: Date;
  feed: ReportFeed;
  origin: Point | null;
  onOrigin(point: Point): void;    // the phone's location
  onFollow(point: Point): void;    // the phone moved while the list is open
  onShow(point: Point): void;      // show a place on the map
  onAddPlace(): void;
  onHelp(): void;                  // the guide that stops the phone asking every time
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
  hoursDate?: string | null;
  now: Date;
  feed: ReportFeed;
  onNearby(point: Point | null, answer: AddressAnswer): void;  // null: no coordinates
  onSave(draft: LineDraft): void;
  onClose(): void;
}

export interface SavedLinesProps {
  /** Each city's schedule (state/use-city-schedules.ts): a line reads its own city's. */
  schedules: CitySchedules;
  groups: Groups;
  hoursDate?: string | null;
  tomorrow: Groups;                // null until LOE has published tomorrow
  day: "today" | "tomorrow";
  onDay(day: "today" | "tomorrow"): void;
  now: Date;
  onReport: SendReport;            // «є світло» / «немає» on a line card
  draft: LineDraft | null;         // ask for a name and save it
  onDraft(draft: LineDraft | null): void;
  /** The address fields of the search feature, starting from `start`. */
  pickAddress(start: AskedAddress | null, onPick: (draft: LineDraft) => void): ReactNode;
  onClose(): void;
  /** A tap on the city of a line in another city: open that city. */
  onSwitchCity(city: string): void;
}
