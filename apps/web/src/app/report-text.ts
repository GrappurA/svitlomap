// Pure Ukrainian texts about reports, shared by every screen that shows or sends them.
import type { PowerState, ReportedPlace, ReportValue, Verdict } from "@svitlomap/shared";
import type { SendOutcome, SendProblem } from "./contracts.ts";
import { areaNames } from "../city-data/city-texts.ts";
import { duration } from "./return-countdown.ts";
import { statusLabel } from "./status-style.ts";

export const SEND_MESSAGES: Record<SendProblem, string> = {
  offline: "Немає з’єднання з інтернетом. Надіслати можна, коли воно повернеться.",
  failed: "Не вдалося надіслати. Спробуйте ще раз.",
  bad_request: "Сервер не прийняв повідомлення. Оновіть застосунок і спробуйте ще раз.",
  too_large: "Сервер не прийняв повідомлення. Оновіть застосунок і спробуйте ще раз.",
  too_far: "Ви надто далеко. Повідомити можна, лише коли ви ближче ніж за 300 м.",
  not_found: "Цієї адреси чи місця немає в наших списках, тож повідомлення не прийнято.",
  get outside_area() { return `Ця точка за межами ${areaNames()}.`; },
  rate_limited: "Забагато повідомлень: про це місце ви вже повідомляли нещодавно " +
    "або надіслали багато за годину. Спробуйте пізніше.",
  location_insecure: "Місцезнаходження доступне лише через захищене з’єднання (HTTPS).",
  location_unsupported: "Цей браузер не вміє визначати місцезнаходження, а без нього " +
    "повідомити не можна.",
  location_denied: "Щоб повідомити, дозвольте визначити місцезнаходження: ним перевіряємо, " +
    "що ви поруч, і не зберігаємо. Дозволити можна в налаштуваннях браузера.",
  location_failed: "Не вдалося визначити місцезнаходження. Спробуйте ще раз.",
};

export const SENT_MESSAGE = "Дякуємо! Повідомлення надіслано.";

/** «not_found» from a saved line: no house of its subqueue is near the phone. */
export const LINE_NOT_FOUND =
  "Поруч із вами (до 300 м) немає будинків із чергою цієї адреси, тож повідомлення не прийнято.";

/** What to say once a report was sent or refused. */
export function outcomeMessage(outcome: SendOutcome, notFound?: string): string {
  if (outcome.ok) return SENT_MESSAGE;
  return outcome.problem === "not_found" && notFound ? notFound : SEND_MESSAGES[outcome.problem];
}

/** How long ago, short: «щойно», «5 хв тому», «1 год 5 хв тому». */
export function ago(at: number, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - at) / 60_000));
  if (minutes < 1) return "щойно";
  return `${duration(minutes)} тому`;
}

export const valueWords = (value: ReportValue) => (value === "on" ? "є світло" : "немає світла");

/** Status of one subqueue, or of a building with none, once reports are laid over it. */
export function reportedLabel(state: PowerState, verdict: Verdict): string {
  if (verdict.kind === "confirmed") return verdict.value === "on" ? "світло є" : "світла немає";
  return statusLabel(state);
}

/** Where the status comes from, when reports play a part; null when they do not. */
export function verdictNote(verdict: Verdict, now: Date): string | null {
  switch (verdict.kind) {
    case "none":
      return null;
    case "confirmed":
      return `За повідомленнями людей, останнє ${ago(verdict.newestAt, now)}`;
    case "unconfirmed":
      return `Непідтверджено: «${valueWords(verdict.value)}», ${ago(verdict.newestAt, now)}`;
    case "disputed":
      return `Спірно: люди повідомляють різне, останнє ${ago(verdict.newestAt, now)}. ` +
        "Колір за графіком.";
  }
}

const RANK: Record<Verdict["kind"], number> = { confirmed: 3, disputed: 2, unconfirmed: 1, none: 0 };

/** The verdict that says most about a place: confirmed over disputed over lone, newest first. */
export function mainVerdict(verdicts: readonly Verdict[]): Verdict {
  let best: Verdict = { kind: "none" };
  for (const verdict of verdicts) {
    const newer = verdict.kind !== "none" && best.kind !== "none" && verdict.newestAt > best.newestAt;
    if (RANK[verdict.kind] > RANK[best.kind] || (RANK[verdict.kind] === RANK[best.kind] && newer)) {
      best = verdict;
    }
  }
  return best;
}

/** A place's status line: sockets first, then reports, then the schedule. */
export function placeStatusLabel(place: ReportedPlace): string {
  if (place.socket) return place.socket.value === "on" ? "розетки працюють" : "розетки не працюють";
  const verdict = mainVerdict(place.verdicts);
  // A confirmed report sets the colour with no time; the schedule's "until" would then lie.
  const fromReports = verdict.kind === "confirmed" && place.until === null &&
    place.status === (verdict.value === "on" ? "green" : "red");
  return fromReports ? reportedLabel(place, verdict) : statusLabel(place);
}

/** Added to a place's status line while a visitor's word on free seats lasts; null without one. */
export function seatsNote({ seats }: ReportedPlace, now: Date): string | null {
  return seats && `${seats.value === "on" ? "є місця" : "немає місць"}, ${ago(seats.at, now)}`;
}

/** Why a place has its colour, when reports play a part; null when they do not. */
export function placeReason(place: ReportedPlace, now: Date): string | null {
  if (place.socket) return `За повідомленням відвідувача, ${ago(place.socket.at, now)}`;
  return verdictNote(mainVerdict(place.verdicts), now);
}
