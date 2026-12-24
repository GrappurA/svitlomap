import { describe, expect, it } from "vitest";
import { isEmptySchedule, parseSchedule, SUBQUEUES } from "../src/index.ts";

const HEADER =
  "<div><p><b>Графік погодинних відключень на 13.12.2026</b></p>\n" +
  "<p><b>Інформація станом на 14:01 13.12.2026</b></p>\n";
const page = (...lines: string[]) => `${HEADER}${lines.map((l) => `<p>${l}</p>`).join("\n")}</div>`;
const ON = "Група 1.2. Електроенергія є.";
const group = (body: string) => parseSchedule(page(`Група 1.1. ${body}`, ON))!.groups["1.1"];

describe("parseSchedule", () => {
  it("reads the date, the time and the groups", () => {
    const parsed = parseSchedule(page(
      "Група 1.1. Електроенергія є.",
      "Група 6.1. Електроенергії немає з 17:30 до 20:00.",
    ))!;
    expect(parsed.date).toBe("2026-12-13");
    expect(parsed.sourceUpdatedAt).toBe("2026-12-13 14:01");
    expect(parsed.groups["1.1"]).toEqual([]);
    expect(parsed.groups["6.1"]).toEqual([{ from: "17:30", to: "20:00" }]);
    expect(parsed.groups["3.2"]).toBeNull();
    expect(Object.keys(parsed.groups)).toEqual(SUBQUEUES);
  });

  it.each([", ", " та ", ", та "])("reads several intervals joined by '%s'", (joint) => {
    expect(group(`Електроенергії немає з 10:00 до 13:00${joint}з 17:00 до 19:00.`)).toEqual([
      { from: "10:00", to: "13:00" },
      { from: "17:00", to: "19:00" },
    ]);
  });

  it("treats midnight as the end of the day", () => {
    expect(group("Електроенергії немає з 22:00 до 00:00."))
      .toEqual([{ from: "22:00", to: "24:00" }]);
  });

  it("accepts non-breaking spaces and inline tags", () => {
    expect(group("<span>Електроенергії</span>&nbsp;немає з 17:30 до 20:00.")).toHaveLength(1);
  });

  it.each([
    "Очікується.",
    "Електроенергії немає.",
    "Електроенергії немає з 17:30.",
    "Електроенергії немає з 17:30 до 20:00",
    "Електроенергії немає з 17:30 до 20:00, з 21:00.",
    "Електроенергії немає з 17:30 до 20:00. Можливі зміни.",
    "Електроенергія є. Можливі відключення.",
    "Електроенергії немає з 20:00 до 17:00.",
    "Електроенергії немає з 17:70 до 20:00.",
    "Електроенергії немає з 17:00 до 25:00.",
  ])("is unknown for '%s'", (body) => {
    expect(group(body)).toBeNull();
  });

  it("is unknown for a line continued in another paragraph", () => {
    const parsed = parseSchedule(page(
      "Група 1.1. Електроенергії немає з 10:00 до 13:00.",
      "та з 17:00 до 19:00.",
      ON,
    ));
    expect(parsed).toBeNull(); // the loose time could belong to any subqueue
  });

  it.each([
    ["before the groups", "Увага! З 18:00 до 20:00 додаткові відключення для всіх груп."],
    ["after the groups", "Увага! З 18:00 до 20:00 додаткові відключення."],
  ])("makes everything unknown for a timed note %s", (where, note) => {
    const lines = ["Група 1.1. Електроенергія є.", ON];
    const parsed = parseSchedule(page(...(where === "before the groups" ? [note, ...lines] : [...lines, note])));
    expect(parsed).toBeNull(); // nothing is known, so the fetch counts as failed
  });

  it.each([
    "Підчерга 1.1: додатково з 18:00 до 20:00.",
    "Черги 1.1 та 2.1 – відключення з 18:00 до 20:00.",
  ])("makes a named subqueue unknown for '%s'", (note) => {
    const parsed = parseSchedule(page("Група 1.1. Електроенергія є.", ON, note))!;
    expect(parsed.groups["1.1"]).toBeNull();
    expect(parsed.groups["1.2"]).toEqual([]);
  });

  it("reads a note added to the heading", () => {
    const html = page("Група 1.1. Електроенергія є.", ON)
      .replace("на 13.12.2026</b>", "на 13.12.2026 (оновлено: група 1.1 з 10:00 до 12:00)</b>");
    expect(parseSchedule(html)!.groups["1.1"]).toBeNull();
  });

  it("pads a one-digit hour in the as-of line", () => {
    const html = page(ON).replace("14:01", "9:05");
    expect(parseSchedule(html)!.sourceUpdatedAt).toBe("2026-12-13 09:05");
  });

  it("is unknown for a subqueue named by a stray note or listed twice differently", () => {
    const first = "Група 1.1. Електроенергія є.";
    const noted = parseSchedule(page(first, ON, "Зміни для групи 1.1."))!;
    expect(noted.groups["1.1"]).toBeNull();
    const second = "Група 1.1. Електроенергії немає з 1:00 до 2:00.";
    expect(parseSchedule(page(first, ON, second))!.groups["1.1"]).toBeNull();
  });

  it.each([
    ["empty text", ""],
    ["no date", `<p>${ON}</p>`],
    ["an impossible date", page(ON).replaceAll("13.12.2026", "31.02.2026")],
    ["two dates", page(ON) + page(ON).replaceAll("13.12", "14.12")],
    ["no readable group", page("Відключень не буде.")],
  ])("rejects %s", (_, html) => {
    expect(parseSchedule(html)).toBeNull();
  });

  it("allows a missing as-of line", () => {
    const html = page(ON).replace(/<p><b>Інформація.*?<\/p>/, "");
    expect(parseSchedule(html)!.sourceUpdatedAt).toBeNull();
  });
});

describe("isEmptySchedule", () => {
  it.each(["", "  \n ", "<p>&nbsp;</p>", "<p> </p>\n<br/>\n<div>&#160;</div>", "<p>\u00a0</p>"])(
    "is true for %j", (html) => expect(isEmptySchedule(html)).toBe(true));

  it.each(["<p>Інше</p>", "<p>.</p>", "Графік погодинних відключень на 13.12.2026",
    '<p><img src="graph.png"></p>', '<iframe src="a.pdf"></iframe>'])(
    "is false for %j", (html) => expect(isEmptySchedule(html)).toBe(false));
});
