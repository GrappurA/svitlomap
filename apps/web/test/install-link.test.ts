import { describe, expect, it } from "vitest";
import { isInstallPath } from "../src/app/open-link.ts";

describe("install link", () => {
  it("is /install only", () => {
    expect(["/install", "/install/"].map(isInstallPath)).toEqual([true, true]);
    expect(["/", "/installed", "/a/install"].map(isInstallPath)).toEqual([false, false, false]);
  });
});
