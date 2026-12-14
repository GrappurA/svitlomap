import { describe, expect, it } from "vitest";
import { formatMessage, parseCommand } from "../../../scripts/admin/feedback-sql.ts";

describe("feedback command", () => {
  it("reads its arguments", () => {
    expect(parseCommand(["list"])).toEqual({ action: "list", limit: 20, remote: false });
    expect(parseCommand(["delete", "3", "--remote"]))
      .toEqual({ action: "delete", id: 3, remote: true });
    for (const args of [[], ["delete"], ["delete", "1;DROP"], ["list", "--remot"]]) {
      expect(parseCommand(args)).toBeNull();
    }
  });

  it("indents every line of a message", () => {
    expect(formatMessage({ id: 2, created_at: "t", contact: null, text: "a\n#9  b" }))
      .toBe("#2  t\n    a\n    #9  b");
  });
});
