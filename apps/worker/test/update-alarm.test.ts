// F2: the owner is emailed when Lviv's schedule stops updating (docs/audit-fixes-plan.md).
import { describe, expect, it, vi } from "vitest";
import { runCron } from "../src/cron.ts";
import { fakeD1 } from "./fake-d1.ts";
import { scheduleHtml } from "./fixtures.ts";

vi.spyOn(console, "warn").mockImplementation(() => {});
vi.spyOn(console, "error").mockImplementation(() => {});

const NOON = new Date("2026-12-13T12:00:00Z"); // Kyiv 14:00 on the 13th
const later = (from: Date, minutes: number) => new Date(from.getTime() + minutes * 60_000);

function setup(page: () => Response = () => Response.json({ rawHtml: scheduleHtml("13.12.2026", "14:01") })) {
  const { db, sqlite } = fakeD1();
  const sent: { subject: string; text: string }[] = [];
  const state = { page, emailFails: false };
  const fetcher = async (url: string) =>
    url.endsWith("/238") ? state.page() : Response.json({ rawHtml: "" });
  const env = {
    DB: db, FEEDBACK_TO: "owner@example.com",
    EMAIL: {
      send: async (m: { subject: string; text: string }) => {
        if (state.emailFails) throw new Error("mail down");
        sent.push(m);
      },
    },
  } as any;
  const run = (now: Date) => runCron(env, fetcher, now);
  const row = () => sqlite.prepare("SELECT * FROM city_fetch_state WHERE city = 'lviv'").get() as any;
  const storeToday = (date: string) => sqlite.prepare(
    "INSERT INTO schedules (city, date, fetched_at, groups_json) VALUES ('lviv', ?, 'f', '{}')").run(date);
  return { run, row, sent, state, sqlite, db, env, storeToday };
}

const down = () => new Response("no", { status: 503 });

describe("Lviv schedule failure email", () => {
  it("stays silent on good runs and writes nothing for them", async () => {
    const t = setup();
    for (let n = 0; n < 8; n++) await t.run(later(NOON, 10 * n));
    expect(t.row()).toBeUndefined();
    expect(t.sent).toEqual([]);
  });

  it("emails once after 6 failed runs in a row, then not again that day", async () => {
    const t = setup();
    await t.run(NOON);
    t.state.page = down;
    for (let n = 1; n <= 5; n++) await t.run(later(NOON, 10 * n));
    expect(t.sent).toHaveLength(0);
    await t.run(later(NOON, 60));
    expect(t.sent).toHaveLength(1);
    expect(t.sent[0]!.subject).toContain("ЛОЕ");
    expect(t.sent[0]!.text).toContain("HTTP 503");
    expect(t.sent[0]!.text).toContain("Останнє успішне читання");
    await t.run(later(NOON, 70));
    expect(t.sent).toHaveLength(1);
    expect(t.row()).toMatchObject({ fail_count: 7, alarm_day: "2026-12-13" });
  });

  it("emails again on the next Kyiv day if it is still down", async () => {
    const t = setup(down);
    for (let n = 0; n < 6; n++) await t.run(later(NOON, 10 * n));
    expect(t.sent).toHaveLength(1);
    await t.run(new Date("2026-12-14T12:00:00Z"));
    expect(t.sent).toHaveLength(2);
  });

  it("resets after a good run", async () => {
    const t = setup(down);
    for (let n = 0; n < 4; n++) await t.run(later(NOON, 10 * n));
    t.state.page = () => Response.json({ rawHtml: scheduleHtml("13.12.2026", "14:01") });
    await t.run(later(NOON, 40));
    expect(t.row()).toMatchObject({ fail_count: 0, failing_since: null });
    t.state.page = down;
    for (let n = 5; n < 10; n++) await t.run(later(NOON, 10 * n));
    expect(t.sent).toHaveLength(0); // five more failures only
  });

  it.each([
    ["unreadable text", () => Response.json({ rawHtml: "<p>Інше</p>" }), "unparseable"],
    ["an old date", () => Response.json({ rawHtml: scheduleHtml("01.11.2026", "10:00") }), "old date"],
    ["an unknown subqueue", () => Response.json({ rawHtml: scheduleHtml("13.12.2026", "14:01", { "2.1": "Щось нове." }) }), "2.1"],
  ])("counts %s as a failure", async (_, page, text) => {
    const t = setup(page);
    for (let n = 0; n < 6; n++) await t.run(later(NOON, 10 * n));
    expect(t.sent).toHaveLength(1);
    expect(t.sent[0]!.text).toContain(text);
  });

  it("does not count an unreadable tomorrow", async () => {
    const t = setup();
    for (let n = 0; n < 8; n++) await t.run(later(NOON, 10 * n)); // tomorrow answers an empty page
    expect(t.row()).toBeUndefined();
  });

  describe("just after midnight, when LOE still shows yesterday's date", () => {
    const yesterday = () => Response.json({ rawHtml: scheduleHtml("13.12.2026", "23:30") });
    const AT_0030 = new Date("2026-12-13T22:30:00Z"); // Kyiv 00:30 on the 14th

    it("is no failure when today's hours are stored", async () => {
      const t = setup(yesterday);
      t.storeToday("2026-12-14");
      for (let n = 0; n < 10; n++) await t.run(later(AT_0030, 10 * n)); // to 02:00 Kyiv
      expect(t.row()).toBeUndefined();
      expect(t.sent).toEqual([]);
    });

    it("leaves a failure count where it was", async () => {
      const t = setup(down);
      t.storeToday("2026-12-14");
      for (let n = 0; n < 3; n++) await t.run(later(AT_0030, 10 * n));
      t.state.page = yesterday;
      for (let n = 3; n < 6; n++) await t.run(later(AT_0030, 10 * n));
      expect(t.row().fail_count).toBe(3);
    });

    it("is a failure when today's hours are not stored", async () => {
      const t = setup(yesterday);
      for (let n = 0; n < 6; n++) await t.run(later(AT_0030, 10 * n));
      expect(t.sent).toHaveLength(1);
      expect(t.sent[0]!.text).toContain("not today");
    });

    it("is a failure from 06:00 Kyiv", async () => {
      const t = setup(yesterday);
      t.storeToday("2026-12-14");
      const at = new Date("2026-12-14T04:10:00Z"); // Kyiv 06:10
      for (let n = 0; n < 6; n++) await t.run(later(at, 10 * n));
      expect(t.sent).toHaveLength(1);
    });
  });

  it("keeps counting when the email fails, and tries again on the next run", async () => {
    const t = setup(down);
    t.state.emailFails = true;
    for (let n = 0; n < 6; n++) await t.run(later(NOON, 10 * n));
    expect(t.sent).toEqual([]);
    expect(t.row()).toMatchObject({ fail_count: 6, alarm_day: null });
    t.state.emailFails = false;
    await t.run(later(NOON, 60));
    expect(t.sent).toHaveLength(1);
  });

  describe("when LOE's page for today is empty", () => {
    const blank = () => Response.json({ rawHtml: "" });
    const good = () => Response.json({ rawHtml: scheduleHtml("13.12.2026", "14:01") });
    const runs = async (t: ReturnType<typeof setup>, from: number, to: number, start = NOON) => {
      for (let n = from; n < to; n++) await t.run(later(start, 10 * n));
    };

    it.each([["", blank], ["nearly empty", () => Response.json({ rawHtml: "<p>&nbsp;</p>\n<br>" })]])(
      "sends its own email after an hour (%s)", async (_, page) => {
        const t = setup(page);
        await runs(t, 0, 5);
        expect(t.sent).toEqual([]);
        await runs(t, 5, 8);
        expect(t.sent).toHaveLength(1);
        expect(t.sent[0]!.subject).toBe("SvitloMap: ЛОЕ не опублікувало графік");
        expect(t.sent[0]!.text).toContain("читач працює");
        expect(t.row()).toMatchObject({ last_error: "empty", alarm_day: "2026-12-13" });
      });

    it("sends one email for a run of several days", async () => {
      const t = setup(blank);
      await runs(t, 0, 6);
      for (const day of ["14", "15", "20"]) await t.run(new Date(`2026-12-${day}T12:00:00Z`));
      expect(t.sent).toHaveLength(1);
    });

    it("sends again for a new run after a good one, even the same day", async () => {
      const t = setup(blank);
      await runs(t, 0, 6);
      t.state.page = good;
      await runs(t, 6, 7);
      t.state.page = blank;
      await runs(t, 7, 13);
      expect(t.sent).toHaveLength(2);
    });

    it("still emails a fault that follows, after an hour of it, the same day", async () => {
      const t = setup(blank);
      await runs(t, 0, 7);
      t.state.page = down;
      await runs(t, 7, 12);
      expect(t.sent).toHaveLength(1);
      await runs(t, 12, 13);
      expect(t.sent).toHaveLength(2);
      expect(t.sent[1]!.text).toContain("HTTP 503");
      expect(t.row()).toMatchObject({ fail_count: 6, failing_since: later(NOON, 70).toISOString() });
    });

    it("still emails a fault after the empty run ended well, the same day", async () => {
      const t = setup(blank);
      await runs(t, 0, 6);
      t.state.page = good;
      await runs(t, 6, 7);
      t.state.page = down;
      await runs(t, 7, 13);
      expect(t.sent).toHaveLength(2);
      expect(t.sent[1]!.subject).toContain("не оновлює");
    });

    it("emails an empty page that follows a fault, after an hour of it", async () => {
      const t = setup(down);
      await runs(t, 0, 7);
      t.state.page = blank;
      await runs(t, 7, 12);
      expect(t.sent).toHaveLength(1);
      await runs(t, 12, 13);
      expect(t.sent).toHaveLength(2);
      expect(t.sent[1]!.subject).toContain("не опублікувало");
    });

    it("tries again when the email fails", async () => {
      const t = setup(blank);
      t.state.emailFails = true;
      await runs(t, 0, 6);
      t.state.emailFails = false;
      await runs(t, 6, 8);
      expect(t.sent).toHaveLength(1);
    });
  });

  it("never stops the run when the counter cannot be read or written", async () => {
    const t = setup(down);
    const broken = new Proxy(t.db, {
      get: (db, key) => key === "prepare"
        ? (sql: string) => {
          if (sql.includes("city_fetch_state")) throw new Error("D1 down");
          return db.prepare(sql);
        }
        : (db as any)[key],
    });
    t.env.DB = broken;
    await expect(t.run(NOON)).resolves.toBeUndefined();
    expect(t.sqlite.prepare("SELECT last_error FROM fetch_state").get()).toMatchObject({
      last_error: expect.stringContaining("HTTP 503"),
    });
  });
});
