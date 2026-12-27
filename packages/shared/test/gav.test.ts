// ГАВ from a company's channel. The texts are copied from t.me/s/poltavaOE and lvivoblenergo.
import { describe, expect, it } from "vitest";
import { gavEvents } from "../src/gav-events.ts";
import { type ChannelPost, readChannelPage } from "../src/gav-posts.ts";
import { alertsOf, applyPost, type GavState, replayPage } from "../src/gav-rules.ts";

/** `clock`: Kyiv time on 2026-11-10, winter time. */
const post = (id: number, clock: string, text: string): ChannelPost => {
  const [hours, minutes] = clock.split(":").map(Number);
  return { id, at: new Date(Date.UTC(2026, 10, 10, hours! - 2, minutes)).toISOString(), text };
};
const start = (groups: string) =>
  `В області застосовано ГАВ! О 9:09 отримана команда НЕК “Укренерго” ввести ГАВ ${groups}.`;
const run = (city: "lviv" | "poltava", posts: ChannelPost[]) =>
  posts.reduce<GavState>((state, one) => applyPost(city, state, one), {});

describe("Полтава", () => {
  const on = post(1, "09:17", start("(1-5 черга)"));

  it("starts at the time the post names and ends on «скасовано»", () => {
    expect(run("poltava", [on]).gav).toMatchObject({ since: "2026-11-10 09:09", groups: [1, 2, 3, 4, 5], postId: 1 });
    expect(run("poltava", [on, post(2, "11:04", "ГАВ скасовано! О 10:52 скасовано ГАВ")])).toEqual({});
    expect(run("poltava", [on, post(2, "11:04",
      "ГАВ скасовано! Шановні споживачі, о 10:52 отримана команда від НЕК «Укренерго» про скасування ГАВ.")])).toEqual({});
  });

  it.each([
    "Шановні керівники підприємств Полтавщини! 6 жовтня буде застосовано графік обмеження потужності (ГОП) в обсязі 5 черг.",
    "💡 Чому зараз є відключення? ❓ Коли застосовують ГАВ? Графіки аварійних відключень (ГАВ) вводять за командою Укренерго.",
    "⚡️ Брифінг: у кількох областях застосовані аварійні відключення. ГАВ скасовано у Києві.",
  ])("says nothing for «%s»", (text) => expect(gavEvents("poltava", text, on.at)).toEqual([]));

  it("a part cancelled is not the end; all its groups cancelled is", () => {
    const full = post(1, "09:00", start("в повному обсязі"));
    const half = run("poltava", [full, post(2, "09:40", "ГАВ скасовано! О 9:38 скасовано 5 черг ГАВ (з 6 по 10).")]);
    expect(half.gav).toMatchObject({ groups: [1, 2, 3, 4, 5], count: 5, since: "2026-11-10 09:09" });
    expect(run("poltava", [full, post(2, "10:00", "ГАВ скасовано! О 9:58 скасовано ГАВ 6-10 черги.")]).gav).toBeDefined();
    const five = post(1, "09:00", start("в обсязі 5 черг"));
    expect(run("poltava", [five, post(2, "09:40", "ГАВ скасовано! О 9:38 скасовано 5 черг ГАВ.")])).toEqual({});
  });

  it("added groups count with the first ones", () => {
    const state = run("poltava", [
      post(1, "09:00", start("в обсязі 5 черг")),
      post(2, "10:00", "В області застосовано ГАВ! О 9:58 отримана команда ввести ГАВ додатково 5 черг."),
      post(3, "11:00", "ГАВ скасовано! О 10:53 скасовано 5 черг ГАВ."),
    ]);
    expect(state.gav).toMatchObject({ count: 5 });
  });

  it("ГАВ and СГАВ start and end apart", () => {
    const both = [
      post(1, "17:05", "О 17:02 застосовано СГАВ."),
      post(2, "18:45", "В області застосовано ГАВ! О 18:39 отримана команда ввести ГАВ (1-10 черга)."),
    ];
    const half = [...both, post(3, "18:55", "СГАВ скасовано! О 18: 52 скасовано 2 черги СГАВ.")];
    expect(Object.keys(run("poltava", half)).sort()).toEqual(["gav", "sgav"]); // how many СГАВ had: not said
    const state = run("poltava", [...half,
      post(4, "21:10", "ГАВ скасовано! О 21:07 скасовано ГАВ (6-10 черги. О 20:45 відміна СГАВ.")]);
    expect(Object.keys(state)).toEqual(["gav"]);
    expect(state.gav!.groups).toEqual([1, 2, 3, 4, 5]);
  });

  it("an end never posted: the warning goes 8 hours after the last post", () => {
    const state = run("poltava", [on]);
    expect(alertsOf(state, new Date("2026-11-10T15:16:00Z"))).toHaveLength(1);
    expect(alertsOf(state, new Date("2026-11-10T15:17:00Z"))).toEqual([]);
    // A new notice after that is a new warning, with its own start.
    const next = post(2, "17:30", "В області застосовано ГАВ! О 17:28 отримана команда ввести ГАВ (6-10 черга).");
    expect(applyPost("poltava", state, next).gav).toMatchObject({ since: "2026-11-10 17:28", groups: [6, 7, 8, 9, 10] });
  });

  it("a time after the posting is the day before's", () => {
    const late = post(1, "00:10", "В області застосовано ГАВ! О 23:55 отримана команда.");
    expect(run("poltava", [late]).gav!.since).toBe("2026-11-09 23:55");
  });

  it("the page is replayed whole, so an edited post counts as it now stands", () => {
    const now = new Date("2026-11-10T09:00:00Z");
    const held = replayPage("poltava", [on], {}, now);
    expect(replayPage("poltava", [{ ...on, text: "Помилкове повідомлення" }], held, now)).toEqual({});
    // Its post has left the page: the kept state still counts, until a later post ends it.
    expect(replayPage("poltava", [post(9, "10:00", "Новини")], held, now).gav!.postId).toBe(1);
    expect(replayPage("poltava", [post(9, "10:00", "ГАВ скасовано! О 9:58 скасовано ГАВ.")], held, now)).toEqual({});
  });
});

describe("Львів", () => {
  const on = (text: string) => gavEvents("lviv", text, "2026-11-20T05:44:00Z");

  it.each([
    "За розпорядженням НЕК \"Укренерго\" у Львові та області введені спеціальні аварійні відключення (ГАВ).",
    "За розпорядженням НЕК \"Укренерго\" у Львові та області діють аварійні відключення обсягом 10 черг.",
  ])("starts on «%s»", (text) =>
    expect(on(text)).toEqual([expect.objectContaining({ kind: "gav", type: "start", since: "2026-11-20 07:44" })]));

  it.each([
    "За розпорядженням НЕК \"Укренерго\" сьогодні введенні 10 черг графіків аварійних відключень у північній частині Львівської області.",
    "За розпорядженням НЕК \"Укренерго\" у Шептицькому районі Львівської області замість графіку аварійних відключень буде застосовано підчергу 6.2.",
    "Внаслідок атаки – в окремих регіонах України запроваджені аварійні відключення. Аварійні відключення будуть скасовані після стабілізації.",
    "Всі графіки прийдуть у КомКом: графіки аварійних відключень, планові роботи.",
    "Аварійні відключення (СГАВ та ГАВ) вводять за розпорядженням НЕК «Укренерго» у відповідь на загрозу.",
  ])("does not warn the city for «%s»", (text) => expect(on(text)).toEqual([]));

  it("keeps on through a follow-up and ends on a cancellation of everything", () => {
    const first = post(1, "18:33",
      "За розпорядженням НЕК \"Укренерго\" сьогодні з 18:30 у Львові та області введенні дві черги графіків аварійних відключень.");
    const more = post(2, "18:48",
      "За розпорядженням НЕК \"Укренерго\" сьогодні з 18:37 введена додаткова черга графіків аварійних відключень.");
    expect(run("lviv", [first, more]).gav).toMatchObject({ since: "2026-11-10 18:30", postId: 2 });
    expect(run("lviv", [more])).toEqual({}); // a follow-up names no region: it starts nothing
    expect(run("lviv", [first, post(3, "20:00", "Аварійні відключення у Львові та області скасовані.")])).toEqual({});
  });
});

describe("the channel's preview page", () => {
  const block = (id: number, text: string) => `<div class="tgme_widget_message_wrap js-widget_message_wrap">
<div data-post="poltavaOE/${id}"><div class="tgme_widget_message_text js-message_text" dir="auto">${text}</div>
<time datetime="2026-12-23T06:55:27+00:00" class="time">08:55</time></div></div>`;

  it("reads number, time and plain text", () => {
    expect(readChannelPage(block(5, "О <b>8:40</b><br/>ГАВ&#33;"), "poltavaOE"))
      .toEqual([{ id: 5, at: "2026-12-23T06:55:27+00:00", text: "О 8:40 ГАВ!" }]);
  });

  it("a page with no posts is a failure, not «no ГАВ»", () => {
    expect(() => readChannelPage("<html>Please try again later</html>", "poltavaOE")).toThrow();
  });
});
