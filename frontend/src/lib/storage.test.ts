// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { readChoice, readJson, readNumber, readPositiveInt } from "./storage";

beforeEach(() => localStorage.clear());

describe("storage", () => {
  it("falls back when a stored choice is not allowed", () => {
    localStorage.setItem("lang", "de");
    expect(readChoice("lang", ["en", "pl"] as const, "en")).toBe("en");
    localStorage.setItem("lang", "pl");
    expect(readChoice("lang", ["en", "pl"] as const, "en")).toBe("pl");
  });

  it("accepts only listed numbers", () => {
    localStorage.setItem("hours", "99");
    expect(readNumber("hours", [1, 2, 3], 3)).toBe(3);
    localStorage.setItem("hours", "2");
    expect(readNumber("hours", [1, 2, 3], 3)).toBe(2);
  });

  it("accepts only positive integers as ids", () => {
    for (const bad of ["-1", "0", "1.5", "abc"]) {
      localStorage.setItem("id", bad);
      expect(readPositiveInt("id", 1)).toBe(1);
    }
    localStorage.setItem("id", "42");
    expect(readPositiveInt("id", 1)).toBe(42);
  });

  it("returns null for broken or invalid JSON", () => {
    const isNumber = (v: unknown): v is number => typeof v === "number";
    localStorage.setItem("x", "{broken");
    expect(readJson("x", isNumber)).toBeNull();
    localStorage.setItem("x", '"text"');
    expect(readJson("x", isNumber)).toBeNull();
    localStorage.setItem("x", "5");
    expect(readJson("x", isNumber)).toBe(5);
  });
});
