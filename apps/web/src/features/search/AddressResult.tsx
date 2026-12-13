import { type AddressAnswer, placeState } from "@svitlomap/shared";
import type { AddressSearchProps } from "../../app/contracts.ts";
import { STATUS_COLORS, statusLabel } from "../../app/status-style.ts";
import { addressLabel, answerPoint, outagesText } from "./address-text.ts";

type Props = Pick<AddressSearchProps, "groups" | "now" | "onNearby" | "onSave"> & {
  answer: AddressAnswer;
};

/** Status comes from the schedule held by the app, not from the outages in the answer. */
export function AddressResult({ answer, groups, now, onNearby, onSave }: Props) {
  const subqueues = answer.subqueues.map((item) => item.subqueue);
  const label = addressLabel(answer.street, answer.house);
  const point = answerPoint(answer);
  const state = placeState(subqueues, false, groups, now);
  return (
    <div className="search-result">
      <h3>{label}</h3>
      <p className="search-status">
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        {statusLabel(state)}
      </p>
      {subqueues.map((subqueue) => (
        <p key={subqueue}>
          <strong>Підчерга {subqueue}</strong>: {outagesText(groups?.[subqueue] ?? null)}
        </p>
      ))}
      {subqueues.length > 1 && (
        <p>За цією адресою кілька підчерг, показано найгірший стан із них.</p>
      )}
      <div className="search-buttons">
        <button onClick={() => onSave({ subqueues, label })} disabled={!subqueues.length}>
          Зберегти
        </button>
        <button className="primary" onClick={() => onNearby(point, answer)}>
          Зарядитись поруч
        </button>
      </div>
      {!point && (
        <p>
          Цієї адреси немає на карті. Натисніть «Зарядитись поруч», торкніться свого місця на
          карті, а потім «Де зарядитись».
        </p>
      )}
    </div>
  );
}
