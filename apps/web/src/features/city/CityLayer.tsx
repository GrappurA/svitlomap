import { useCityPickerOpen } from "../../state/city-picker.ts";
import { CityAsk } from "./CityAsk.tsx";
import { CityPicker } from "./CityPicker.tsx";
import { CityToast } from "./CityToast.tsx";
import { useCityStart } from "./use-city-start.ts";
import "./city.css";

/** Everything the city start flow can show over the map: the ask, the picker, the toast. */
export function CityLayer() {
  const start = useCityStart();
  const picking = useCityPickerOpen();
  return (
    <>
      {start.asking && !picking && (
        <CityAsk busy={start.busy} onYes={() => void start.yes()} onManual={start.manual} />
      )}
      {picking && <CityPicker />}
      {start.toast && <CityToast toast={start.toast} onUndo={start.undo} onClose={start.closeToast} />}
    </>
  );
}
