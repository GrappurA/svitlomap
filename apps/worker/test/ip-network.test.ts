import { describe, expect, it } from "vitest";
import { ipNetwork } from "../src/reports/hash.ts";

describe("ipNetwork", () => {
  it("keeps an IPv4 address whole, also when mapped", () => {
    expect(ipNetwork("203.0.113.7")).toBe("203.0.113.7");
    expect(ipNetwork("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  it("counts an IPv6 /64 as one network, however it is written", () => {
    const network = "2001:db8:0:1";
    expect(ipNetwork("2001:db8:0:1::5")).toBe(network);
    expect(ipNetwork("2001:0DB8:0000:0001:aaaa:bbbb:cccc:dddd")).toBe(network);
    expect(ipNetwork("2001:db8::1:aaaa:bbbb:cccc:dddd")).toBe(network);
    expect(ipNetwork("2001:db8:0:2::5")).not.toBe(network);
    expect(ipNetwork("::1")).toBe("0:0:0:0");
  });
});
