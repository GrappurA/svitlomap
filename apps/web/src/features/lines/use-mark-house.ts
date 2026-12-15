// The state of marking a house: which address it is for and the building tapped last.
import { useState } from "react";
import type { PickedBuilding } from "../../app/contracts.ts";
import { setPointWithAlert } from "./alerts/alert-controller.ts";
import type { SavedLine } from "./line-model.ts";
import { type Mark, markOf, NO_MARK } from "./mark-house.ts";

export interface HouseMarking {
  line: SavedLine | null;
  mark: Mark;
  start(line: SavedLine): void;
  pick(building: PickedBuilding): void;
  again(): void;
  save(): void;
}

export function useMarkHouse(): HouseMarking {
  const [line, setLine] = useState<SavedLine | null>(null);
  const [mark, setMark] = useState(NO_MARK);
  return {
    line, mark,
    start: (next) => { setLine(next); setMark(NO_MARK); },
    pick: (building) => { if (line) setMark(markOf(building, line.subqueues)); },
    again: () => setMark(NO_MARK),
    save: () => { if (line && mark.point) setPointWithAlert(line.id, mark.point); },
  };
}
