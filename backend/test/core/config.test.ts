import { describe, it, expect } from "vitest";
import { parseTrustProxy } from "../../src/core/config.js";

describe("parseTrustProxy", () => {
  it("defaults to one proxy (Render's load balancer)", () => {
    expect(parseTrustProxy(undefined)).toBe(1);
    expect(parseTrustProxy("  ")).toBe(1);
  });

  it("accepts a number of proxies", () => {
    expect(parseTrustProxy("2")).toBe(2);
    expect(parseTrustProxy("0")).toBe(0);
  });

  it("accepts true and false", () => {
    expect(parseTrustProxy("true")).toBe(true);
    expect(parseTrustProxy("false")).toBe(false);
  });

  it("accepts a list of trusted addresses", () => {
    expect(parseTrustProxy("loopback, 10.0.0.0/8")).toEqual(["loopback", "10.0.0.0/8"]);
  });
});
