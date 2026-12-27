import type { AddressAnswer } from "@svitlomap/shared";
import { OldHoursTag } from "../../app/OldHoursTag.tsx";
import { atPoint } from "../../app/outage-text.ts";
import { OutageNotes } from "../../app/OutageNotes.tsx";
import type { AddressSearchProps } from "../../app/contracts.ts";
import { placeReason, placeStatusLabel } from "../../app/report-text.ts";
import { STATUS_COLORS } from "../../app/status-style.ts";
import { queueWords } from "../../city-data/queue-words.ts";
import { addressState } from "./address-status.ts";
import { addressLabel, answerDraft, answerPoint, outagesText } from "./address-text.ts";

type Props = Pick<AddressSearchProps, "groups" | "hoursDate" | "feed" | "now" | "onNearby" | "onSave"> & {
  answer: AddressAnswer;
};

/** Status comes from the schedule and reports held by the app, not the answer's outages. */
export function AddressResult({ answer, groups, hoursDate, feed, now, onNearby, onSave }: Props) {
  const subqueues = answer.subqueues.map((item) => item.subqueue);
  const label = addressLabel(answer.street, answer.house);
  const point = answerPoint(answer);
  const state = addressState(point, subqueues, groups, feed, now);
  const draft = answerDraft(answer);
  const words = queueWords();
  const reason = placeReason(state, now);
  return (
    <div className="search-result">
      <h3>{label}</h3>
      <p className="search-status">
        <span className="dot" style={{ background: STATUS_COLORS[state.status] }} />
        {placeStatusLabel(state)}
      </p>
      {point && <OutageNotes isHere={atPoint(point)} now={now} />}
      <OldHoursTag date={hoursDate} />
      {reason && <p className="search-reason">{reason}</p>}
      {subqueues.map((subqueue) => (
        <p key={subqueue}>
          <strong>{words.title} {words.label(subqueue)}</strong>: {outagesText(groups?.[subqueue] ?? null)}
        </p>
      ))}
      {subqueues.length > 1 && (
        <p>За цією адресою кілька {words.many2}, показано найгірший стан із них.</p>
      )}
      <div className="search-buttons">
        <button onClick={() => draft && onSave(draft)} disabled={!draft}>
          Зберегти
        </button>
        <button className="primary" onClick={() => onNearby(point, answer)}>
          Зарядитись поруч
        </button>
      </div>
      {!point && (
        <p>
          Цієї адреси немає на карті. Натисніть «Зарядитись поруч», потім натисніть і утримуйте
          своє місце на карті, а далі — «Де зарядитись».
        </p>
      )}
    </div>
  );
}
