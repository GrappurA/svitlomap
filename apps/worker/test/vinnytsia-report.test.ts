// The Вінниця comparison report: day lines, differing subqueues and the stop rule.
import { describe, expect, it } from "vitest";
import { formatReport, type ReportRow } from "../../../scripts/admin/vinnytsia-report-text.ts";

const row = (day: string, summary: string, seen: string, extra: Partial<ReportRow> = {}): ReportRow => ({
  day, checked_at: seen, last_seen_at: seen, summary,
  matches: JSON.stringify({ "1.1": summary, "1.2": "same" }),
  svitlobot: JSON.stringify({ "1.1": [], "1.2": [] }),
  svitlolive: JSON.stringify({ "1.1": [{ from: "08:00", to: "10:00" }], "1.2": [] }),
  error: null, ...extra,
});

describe("formatReport", () => {
  it("spells out differing subqueues and the hours as today", () => {
    const text = formatReport([
      row("2026-12-19", "differ", "2026-12-19T08:00:00.000Z",
        { last_seen_at: "2026-12-19T09:45:00.000Z" }),
    ], new Date("2026-12-19T10:00:00Z"));
    expect(text).toContain("2026-12-19  end: differ  as today: differ 2.0 h  rows 1");
    expect(text).toContain("  1.1 differ: svitlobot no outages | svitlo.live 08:00-10:00");
    expect(text).not.toContain("1.2 ");
    expect(text).toContain("Stop rule: 0 agreeing day(s) in a row, 3 needed.");
  });

  it("meets the stop rule after 3 finished agreeing days, ignoring today", () => {
    const rows = [
      row("2026-12-19", "differ", "2026-12-19T20:00:00.000Z"),
      row("2026-12-20", "same", "2026-12-20T20:00:00.000Z"),
      row("2026-12-21", "differ", "2026-12-21T08:00:00.000Z"),
      row("2026-12-21", "rounding", "2026-12-21T20:00:00.000Z"),
      row("2026-12-22", "same", "2026-12-22T20:00:00.000Z"),
      row("2026-12-23", "differ", "2026-12-23T08:00:00.000Z"),
    ];
    const text = formatReport(rows, new Date("2026-12-23T09:00:00Z"));
    expect(text).toContain("Stop rule: 3 agreeing day(s) in a row, 3 needed: MET");
    expect(formatReport(rows.slice(0, 4), new Date("2026-12-22T09:00:00Z")))
      .toContain("Stop rule: 2 agreeing day(s)");
  });

  it("shows the error of the day's last row", () => {
    const text = formatReport([row("2026-12-19", "error", "2026-12-19T08:00:00.000Z",
      { error: "svitlo.live: HTTP 503", svitlolive: null })], new Date("2026-12-19T09:00:00Z"));
    expect(text).toContain("rows 1, with errors 1");
    expect(text).toContain("  error: svitlo.live: HTTP 503");
  });
});
