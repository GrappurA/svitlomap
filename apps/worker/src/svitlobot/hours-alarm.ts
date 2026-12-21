// The text of the owner's email when a Svitlobot city's hours stop updating (rules: schedule/alarm.ts).
import type { CityFetchState } from "../db/city-fetch-state.ts";
import { SENDER } from "../feedback/email.ts";
import { kyivTime } from "../schedule/alarm.ts";

export function alarmEmail(nameGen: string, state: CityFetchState, error: string, to: string) {
  return {
    to,
    from: SENDER,
    subject: "SvitloMap: Світлобот не відповідає",
    text: `Графіки ${nameGen} не оновлюються з ${kyivTime(state.failingSince)} (Київ), ` +
      `${state.failCount} спроб поспіль.\nОстання помилка: ${error}\n` +
      `Останнє успішне читання: ${kyivTime(state.lastSuccessAt)}.\n` +
      "Користувачі бачать останній графік (до 3 днів, з червоною смугою).\n",
  };
}
