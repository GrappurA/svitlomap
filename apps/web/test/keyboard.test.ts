import { describe, expect, it } from "vitest";
import { fieldScroll, keyboardSpace } from "../src/app/keyboard-inset.ts";

const phone = { pageHeight: 800, visibleHeight: 800, visibleTop: 0, scale: 1 };

describe("keyboardSpace", () => {
  it("is null without a keyboard, for a browser bar and when zoomed in", () => {
    expect(keyboardSpace(phone)).toBeNull();
    expect(keyboardSpace({ ...phone, visibleHeight: 740 })).toBeNull();
    expect(keyboardSpace({ ...phone, visibleHeight: 400, scale: 2 })).toBeNull();
  });

  it("puts the panel on the keyboard, also when the page was pushed up", () => {
    expect(keyboardSpace({ ...phone, visibleHeight: 480 })).toEqual({ bottom: 320, height: 480 });
    expect(keyboardSpace({ ...phone, visibleHeight: 480, visibleTop: 100 }))
      .toEqual({ bottom: 220, height: 480 });
    expect(keyboardSpace({ ...phone, visibleHeight: 480, visibleTop: 400 })?.bottom).toBe(0);
  });
});

describe("fieldScroll", () => {
  const panel = { top: 100, bottom: 400 };
  it("does nothing when field and button already show", () => {
    expect(fieldScroll(panel, { top: 120, bottom: 170 }, { top: 180, bottom: 220 })).toBe(0);
  });
  it("scrolls just enough either way", () => {
    expect(fieldScroll(panel, { top: 350, bottom: 400 }, { top: 410, bottom: 450 })).toBe(50);
    expect(fieldScroll(panel, { top: 60, bottom: 110 }, { top: 120, bottom: 160 })).toBe(-40);
  });
  it("puts the field on top when both cannot fit or there is no button", () => {
    expect(fieldScroll(panel, { top: 150, bottom: 300 }, { top: 500, bottom: 550 })).toBe(50);
    expect(fieldScroll(panel, { top: 150, bottom: 200 }, null)).toBe(50);
  });
});
