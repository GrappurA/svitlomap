// «Підчерга 4.2» everywhere but Чернівці, which says «Група 8».
import { afterEach, describe, expect, it } from "vitest";
import { setCity } from "../src/city-data/current-city.ts";
import { queueWords } from "../src/city-data/queue-words.ts";
import { ALERT_TEXTS } from "../src/features/lines/alerts/alert-text.ts";
import { draftSummary } from "../src/features/lines/line-model.ts";
import { refusal } from "../src/features/lines/mark-house.ts";
import { LOOKUP_MESSAGES } from "../src/features/search/lookup-rules.ts";

afterEach(() => setCity("lviv"));
const draft = { subqueues: ["4.2" as const], label: "вулиця Руська, 1", point: null, asked: {} as never };
const house = { lat: 48.29, lon: 25.94, subqueues: ["1.1" as const] };
const texts = () => [
  draftSummary(draft), refusal(house, ["4.2"]), LOOKUP_MESSAGES.offline, LOOKUP_MESSAGES.missing,
  LOOKUP_MESSAGES.failed, LOOKUP_MESSAGES.busy, ALERT_TEXTS.consent, ALERT_TEXTS.consentNoPoint,
];

describe("queue words", () => {
  it("say groups in Чернівці", () => {
    setCity("chernivtsi");
    const said = texts();
    expect(said[0]).toBe("вулиця Руська, 1 · група 8");
    expect(said[1]).toBe("Цей будинок у групі 1, а ваша адреса — у 8. Оберіть інший.");
    expect(said[2]).toBe("Для пошуку адреси потрібен інтернет. Групу можна обрати вручну нижче.");
    expect(said.join(" ")).not.toMatch(/черг/i);
  });
  it("keep the other cities' texts", () => {
    const said = texts();
    expect(said[0]).toBe("вулиця Руська, 1 · підчерга 4.2");
    expect(said[1]).toBe("Цей будинок на підчерзі 1.1, а ваша адреса — на 4.2. Оберіть інший.");
    expect(said[2]).toBe("Для пошуку адреси потрібен інтернет. Підчергу можна обрати вручну нижче.");
    expect(said.join(" ")).not.toMatch(/груп/i);
  });
  it("follow the line's own city, not the open one", () => {
    setCity("chernivtsi");
    expect(queueWords("lviv").label("4.2")).toBe("4.2");
    expect(queueWords("chernivtsi").title).toBe("Група");
  });
});
