// Props each feature receives. App.tsx owns the state; features do not import each other.
import type { AddressAnswer, MapPlace, ScheduleAnswer, Subqueue } from "@svitlomap/shared";

export type Groups = ScheduleAnswer["groups"];
export interface Point { lat: number; lon: number }

/** An address or manual choice about to be saved as a line. */
export interface LineDraft { subqueues: Subqueue[]; label: string }

export interface MapViewProps {
  places: MapPlace[];
  groups: Groups;
  now: Date;
  origin: Point | null;            // where "nearest" is measured from, shown as a marker
  focus: Point | null;             // fly here when it changes
  highlight: Point | null;         // the place picked in the nearest list, shown with a ring
  onClearHighlight(): void;        // any tap on the map
  onPickPoint(point: Point): void; // tap on the map away from a place
}

export interface NearestSheetProps {
  places: MapPlace[];
  groups: Groups;
  now: Date;
  origin: Point | null;
  onOrigin(point: Point): void;    // the phone's location
  onShow(point: Point): void;      // show a place on the map
  onClose(): void;
}

export interface AddressSearchProps {
  groups: Groups;
  now: Date;
  onNearby(point: Point | null, answer: AddressAnswer): void;  // null: no coordinates
  onSave(draft: LineDraft): void;
  onClose(): void;
}

export interface SavedLinesProps {
  groups: Groups;
  now: Date;
  draft: LineDraft | null;         // ask for a name and save it
  onDraftDone(): void;
  onClose(): void;
}
