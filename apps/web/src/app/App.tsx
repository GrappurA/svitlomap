import type { MapPlace } from "@svitlomap/shared";
import { useCallback, useEffect, useState } from "react";
import { AboutSheet } from "../features/about/AboutSheet.tsx";
import { chooseCity } from "../features/city/city-actions.ts";
import { CityLayer } from "../features/city/CityLayer.tsx";
import { inOpenCity, inOtherCity, openCityAt } from "../features/city/follow-point.ts";
import { AddPlaceSheet } from "../features/add-place/AddPlaceSheet.tsx";
import { lineCity } from "../features/lines/line-city.ts";
import { homePoint } from "../features/lines/line-model.ts";
import { getLines } from "../features/lines/line-store.ts";
import { InstallSheet } from "../features/install/InstallSheet.tsx";
import { LocationHelpSheet } from "../features/location-help/LocationHelpSheet.tsx";
import { MarkHouse } from "../features/lines/MarkHouse.tsx";
import { useMarkHouse } from "../features/lines/use-mark-house.ts";
import { SavedLines } from "../features/lines/SavedLines.tsx";
import { MapView } from "../features/map/MapView.tsx";
import { NearestSheet } from "../features/places/NearestSheet.tsx";
import { AddressSearch } from "../features/search/AddressSearch.tsx";
import { DraftPicker } from "../features/search/DraftPicker.tsx";
import { getCity } from "../city-data/current-city.ts";
import { useCurrentCity } from "../city-data/use-current-city.ts";
import { severalCities } from "../city-data/test-city.ts";
import { useAddPlace } from "../state/use-add-place.ts";
import { OutagesContext, useOutages } from "../state/outages.ts";
import { useNow } from "../state/use-now.ts";
import { useReportFeed } from "../state/use-report-feed.ts";
import { scheduleOf, useCitySchedules } from "../state/use-city-schedules.ts";
import { useNeededCities } from "./use-needed-cities.ts";
import { usePlaces } from "../state/use-places.ts";
import { useSendReport } from "../state/use-send-report.ts";
import type { LineDraft, Point } from "./contracts.ts";
import { GavBanner } from "./GavBanner.tsx";
import { HomeTop } from "./HomeTop.tsx";
import { type LinesDay } from "./open-link.ts";
import { InstallButton } from "./InstallButton.tsx";
import { startWithInstall, useInstallLink } from "./use-install-link.ts";
import { startWithLocationHelp, useLocationLink } from "./use-location-link.ts";
import { LocationHint } from "./LocationHint.tsx";
import { useCityLink } from "./use-city-link.ts";
import { useKeyboard } from "./use-keyboard.ts";
import { startLinesDay, useOpenLinesMessage } from "./use-open-lines.ts";
import { LocateButton } from "./LocateButton.tsx";
import { MapButtons } from "./MapButtons.tsx";
import { ScheduleBar } from "./ScheduleBar.tsx";
import { UpdateButton } from "./UpdateButton.tsx";
import { LoadingBadge } from "./LoadingBadge.tsx";

type Panel = "none" | "nearby" | "search" | "lines" | "add" | "about" | "mark" | "install" | "location";

const NEW_PLACE = { point: null as Point | null, done: false };

export function App() {
  useKeyboard();
  useCityLink();
  const now = useNow();
  const city = useCurrentCity();
  const { open: openCity, needed } = useNeededCities();
  const schedules = useCitySchedules(now, needed);
  const { answer, groups, hoursDate, updatedAt, tomorrow, offline, today } = scheduleOf(schedules, openCity);
  const outages = useOutages(now, needed);
  const reports = useReportFeed();
  const places = usePlaces(reports.feed.places);
  const sendReport = useSendReport(reports.refresh);
  const addPlace = useAddPlace(reports.refresh);
  // A tapped notification opens the app on «Мої місця» with the day it is about.
  const [start] = useState(startLinesDay);
  const [panel, setPanel] = useState<Panel>(() =>
    start ? "lines" : startWithInstall() ? "install" : startWithLocationHelp() ? "location" : "none");
  const [linesDay, setLinesDay] = useState<LinesDay>(start ?? "today");
  const [origin, setOrigin] = useState<Point | null>(null);
  const [focus, setFocus] = useState<Point | null>(null);
  const [highlight, setHighlight] = useState<Point | null>(null);
  const [draft, setDraft] = useState<LineDraft | null>(null);
  const [linesRun, setLinesRun] = useState(0); // a new number starts the panel afresh
  const [newPlace, setNewPlace] = useState(NEW_PLACE);
  const marking = useMarkHouse();
  const adding = panel === "add";
  const markingNow = panel === "mark";
  // The ring of the new place stays after the form closes, until the next tap on the map.
  const close = () => {
    if (adding) setHighlight(newPlace.done ? newPlace.point : null);
    setPanel("none");
  };
  // The top buttons also work while a panel is open, so a half-saved address is dropped.
  const open = (next: Panel) => {
    setDraft(null);
    setLinesRun((run) => run + 1);
    setPanel(next);
  };

  const moveOrigin = (point: Point) => {
    setOrigin(point);
    setFocus(point);
    setHighlight(null);
  };

  // The phone's own location: in another city that city opens, so the places around are shown.
  const located = (point: Point) => {
    if (inOtherCity(point)) openCityAt(point, true);
    moveOrigin(point);
  };

  // A point left from the city before would measure distances from there.
  useEffect(() => {
    const keep = (point: Point | null) => (point && inOpenCity(point) ? point : null);
    setOrigin(keep);
    setHighlight(keep);
  }, [city]);

  // «Мої місця» also takes the map home, with a ring that stays after the panel closes.
  const openLines = () => {
    open("lines");
    setLinesDay("today");
    const home = homePoint(getLines().filter((line) => lineCity(line) === getCity()));
    if (!home) return;
    setFocus({ ...home }); // a new object, so it flies there again
    setHighlight(home);
  };

  // Asked by the service worker when a notification is tapped while the app is open.
  const showLines = useCallback((day: LinesDay) => {
    setDraft(null);
    setLinesRun((run) => run + 1);
    setLinesDay(day);
    setPanel("lines");
  }, []);
  useOpenLinesMessage(showLines);
  useInstallLink(panel === "install");
  useLocationLink(panel === "location");

  const pickNewPlace = (point: Point) => {
    setNewPlace({ point, done: false });
    setFocus(point);
  };

  const added = ({ lat, lon }: MapPlace) => {
    setNewPlace({ point: { lat, lon }, done: true });
    setFocus({ lat, lon });
  };

  const showPlace = (point: Point) => {
    setFocus(point);
    setHighlight(point);
    close();
  };

  return (
    <OutagesContext value={outages}>
    <main className="app">
      <HomeTop onSearch={() => open("search")} onSaved={openLines}>
        <GavBanner city={openCity} now={now} />
        <ScheduleBar
          answer={answer} groups={groups} hoursDate={hoursDate} updatedAt={updatedAt}
          offline={offline} today={today} now={now}
        />
        {panel === "none" && <UpdateButton />}
        {panel === "none" && <LoadingBadge />}
        {panel === "none" && <InstallButton onOpen={() => open("install")} />}
      </HomeTop>
      <MapView
        places={places} groups={groups} hoursDate={hoursDate} feed={reports.feed} now={now}
        onReport={sendReport}
        origin={origin} focus={focus}
        highlight={adding ? newPlace.point : markingNow ? marking.mark.point : highlight}
        onClearHighlight={() => setHighlight(null)} onPickPoint={setOrigin}
        onPlacePoint={adding && !newPlace.done ? pickNewPlace : null}
        onPickBuilding={markingNow ? marking.pick : null}
      />
      {panel === "nearby" && (
        <NearestSheet
          places={places} groups={groups} hoursDate={hoursDate} now={now} feed={reports.feed}
          origin={origin}
          onOrigin={located} onShow={showPlace} onClose={close}
          onFollow={(point) => { if (!inOtherCity(point)) moveOrigin(point); }}
          onAddPlace={() => { setNewPlace(NEW_PLACE); open("add"); }}
          onHelp={() => open("location")}
        />
      )}
      {adding && (
        <AddPlaceSheet
          point={newPlace.point} done={newPlace.done} add={addPlace} onAdded={added}
          onClose={close}
        />
      )}
      {panel === "search" && (
        <AddressSearch
          key={city} // a street chosen in one city is not in the other
          groups={groups} hoursDate={hoursDate} now={now} feed={reports.feed} onClose={close}
          onNearby={(point) => {
            if (point) moveOrigin(point);
            setPanel(point ? "nearby" : "none");
          }}
          onSave={(next) => { setDraft(next); setPanel("lines"); }}
        />
      )}
      {panel === "lines" && (
        <SavedLines
          key={linesRun} groups={groups} hoursDate={hoursDate} tomorrow={tomorrow} day={linesDay} onDay={setLinesDay}
          now={now} onReport={sendReport} draft={draft} onDraft={setDraft} schedules={schedules}
          pickAddress={(start, onPick) => <DraftPicker key={city} start={start} onPick={onPick} />}
          onMark={(line) => {
            if (lineCity(line) !== getCity()) chooseCity(lineCity(line)); // its houses must be on the map
            marking.start(line); open("mark");
          }}
          onClose={() => { setDraft(null); close(); }}
          onSwitchCity={(city) => { chooseCity(city); setDraft(null); close(); }}
        />
      )}
      {markingNow && (
        <MarkHouse
          marking={marking}
          onClose={(saved) => { if (saved) setHighlight(saved); open("lines"); }}
          locate={<LocateButton origin={origin} onLocated={located} />}
        />
      )}
      {panel === "about" && (
        <AboutSheet
          onInstall={() => open("install")} onLocationHelp={() => open("location")} onClose={close}
        />
      )}
      {panel === "install" && <InstallSheet onClose={close} />}
      {panel === "location" && <LocationHelpSheet onClose={close} />}
      {panel === "none" && (
        <MapButtons
          origin={origin} onAbout={() => open("about")} onLocated={located}
          onHelp={() => open("location")}
        />
      )}
      {panel === "none" && (
        <div className="cta">
          <button className="primary" onClick={() => setPanel("nearby")}>Де зарядитись</button>
        </div>
      )}
      <LocationHint onOpen={() => open("location")} />
      {severalCities() && <CityLayer />}
    </main>
    </OutagesContext>
  );
}
