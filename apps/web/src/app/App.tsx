import type { MapPlace } from "@svitlomap/shared";
import { useState } from "react";
import { SavedLines } from "../features/lines/SavedLines.tsx";
import { MapView } from "../features/map/MapView.tsx";
import { NearestSheet } from "../features/places/NearestSheet.tsx";
import { AddressSearch } from "../features/search/AddressSearch.tsx";
import { useNow } from "../state/use-now.ts";
import { useSchedule } from "../state/use-schedule.ts";
import { useStaticJson } from "../state/use-static-json.ts";
import type { LineDraft, Point } from "./contracts.ts";
import { HomeTop } from "./HomeTop.tsx";
import { ScheduleBar } from "./ScheduleBar.tsx";

type Panel = "none" | "nearby" | "search" | "lines";

export function App() {
  const now = useNow();
  const { answer, groups, offline } = useSchedule(now);
  const places = useStaticJson<MapPlace[]>("/data/places.json").data ?? [];
  const [panel, setPanel] = useState<Panel>("none");
  const [origin, setOrigin] = useState<Point | null>(null);
  const [focus, setFocus] = useState<Point | null>(null);
  const [highlight, setHighlight] = useState<Point | null>(null);
  const [draft, setDraft] = useState<LineDraft | null>(null);
  const close = () => setPanel("none");
  // The top buttons also work while a panel is open, so a half-saved line is dropped.
  const open = (next: Panel) => { setDraft(null); setPanel(next); };

  const moveOrigin = (point: Point) => {
    setOrigin(point);
    setFocus(point);
    setHighlight(null);
  };

  const showPlace = (point: Point) => {
    setFocus(point);
    setHighlight(point);
    close();
  };

  return (
    <main className="app">
      <HomeTop onSearch={() => open("search")} onSaved={() => open("lines")}>
        <ScheduleBar answer={answer} groups={groups} offline={offline} now={now} />
      </HomeTop>
      <MapView
        places={places} groups={groups} now={now} origin={origin} focus={focus}
        highlight={highlight} onClearHighlight={() => setHighlight(null)} onPickPoint={setOrigin}
      />
      {panel === "nearby" && (
        <NearestSheet
          places={places} groups={groups} now={now} origin={origin}
          onOrigin={moveOrigin} onShow={showPlace} onClose={close}
        />
      )}
      {panel === "search" && (
        <AddressSearch
          groups={groups} now={now} onClose={close}
          onNearby={(point) => {
            if (point) moveOrigin(point);
            setPanel(point ? "nearby" : "none");
          }}
          onSave={(next) => { setDraft(next); setPanel("lines"); }}
        />
      )}
      {panel === "lines" && (
        <SavedLines
          groups={groups} now={now} draft={draft} onDraftDone={() => setDraft(null)}
          onClose={() => { setDraft(null); close(); }}
        />
      )}
      {panel === "none" && (
        <div className="cta">
          <button className="primary" onClick={() => setPanel("nearby")}>Де зарядитись</button>
        </div>
      )}
    </main>
  );
}
