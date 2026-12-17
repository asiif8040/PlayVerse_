import { describe, it, expect } from "vitest";
import {
  generateRoomCode,
  normalizeRoomCode,
  calculateElo,
  SlidingWindowRateLimiter,
} from "./index.js";

describe("Game Utils", () => {
  it("generates and normalizes 6-char room codes", () => {
    const code = generateRoomCode(6);
    expect(code).toHaveLength(6);
    expect(normalizeRoomCode(" a7-k9 m2 ")).toBe("A7K9M2");
  });

  it("updates ELO ratings fairly", () => {
    const { newRatingA, newRatingB } = calculateElo(1000, 1000, 1);
    expect(newRatingA).toBe(1016);
    expect(newRatingB).toBe(984);
  });

  it("enforces sliding window rate limits", () => {
    const limiter = new SlidingWindowRateLimiter(2, 1000);
    expect(limiter.allow("c1", 100)).toBe(true);
    expect(limiter.allow("c1", 200)).toBe(true);
    expect(limiter.allow("c1", 300)).toBe(false);
    expect(limiter.allow("c1", 1500)).toBe(true);
  });
});
