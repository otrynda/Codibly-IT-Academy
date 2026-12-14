import { describe, it, expect } from "vitest";
import { ApiError } from "../api";
import { errorMessage, type Texts } from "./index";

const t = {
  genericError: "generic",
  networkError: "network",
  errors: { SLOT_TAKEN: "slot taken" },
} as unknown as Texts;

describe("errorMessage", () => {
  it("translates a known error code", () => {
    expect(errorMessage(new ApiError(409, "This slot is already taken", "SLOT_TAKEN"), t)).toBe("slot taken");
  });

  it("does not show raw backend messages for unknown codes", () => {
    expect(errorMessage(new ApiError(500, "Internal server error", "INTERNAL"), t)).toBe("generic");
    expect(errorMessage(new ApiError(500, "HTTP 500"), t)).toBe("generic");
  });

  it("explains network failures", () => {
    expect(errorMessage(new TypeError("Failed to fetch"), t)).toBe("network");
  });
});
