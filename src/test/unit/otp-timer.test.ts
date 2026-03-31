import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// OTP Timer logic test (same logic as LoginPage)
function createOtpTimer(onTick: (remaining: number) => void, duration = 40) {
  let remaining = duration;
  onTick(remaining);
  const interval = setInterval(() => {
    remaining -= 1;
    onTick(remaining);
    if (remaining <= 0) clearInterval(interval);
  }, 1000);
  return { stop: () => clearInterval(interval) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("OTP Timer", () => {
  it("starts at 40 seconds", () => {
    const ticks: number[] = [];
    createOtpTimer((v) => ticks.push(v));
    expect(ticks[0]).toBe(40);
  });

  it("decrements every second", () => {
    const ticks: number[] = [];
    createOtpTimer((v) => ticks.push(v));
    vi.advanceTimersByTime(3000);
    expect(ticks).toContain(37);
  });

  it("reaches 0 after 40 seconds", () => {
    const ticks: number[] = [];
    createOtpTimer((v) => ticks.push(v));
    vi.advanceTimersByTime(40000);
    expect(ticks[ticks.length - 1]).toBe(0);
  });

  it("does not go below 0", () => {
    const ticks: number[] = [];
    createOtpTimer((v) => ticks.push(v));
    vi.advanceTimersByTime(60000);
    const min = Math.min(...ticks);
    expect(min).toBe(0);
  });

  it("stops ticking after reaching 0", () => {
    const ticks: number[] = [];
    createOtpTimer((v) => ticks.push(v));
    vi.advanceTimersByTime(40000);
    const countAt40 = ticks.length;
    vi.advanceTimersByTime(10000);
    expect(ticks.length).toBe(countAt40); // no new ticks
  });
});
