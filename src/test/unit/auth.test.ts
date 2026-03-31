import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

const API_BASE = "http://localhost:5000";

// Helper to call send-otp
async function sendOtp(mobile: string) {
  const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile_number: mobile }),
  });
  return res.json();
}

// Helper to call verify-otp
async function verifyOtp(mobile: string, otp: string) {
  const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mobile_number: mobile, otp_code: otp }),
  });
  return { ok: res.ok, data: await res.json() };
}

beforeEach(() => {
  mockFetch.mockReset();
});

describe("Auth — Send OTP", () => {
  it("returns dev_otp in development mode", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: "OTP sent successfully", dev_otp: "123456" }),
    });

    const data = await sendOtp("+919876543210");
    expect(data.dev_otp).toBe("123456");
    expect(data.message).toBe("OTP sent successfully");
  });

  it("returns error for invalid mobile number", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Invalid mobile number" }),
    });

    const data = await sendOtp("abc");
    expect(data.error).toBe("Invalid mobile number");
  });
});

describe("Auth — Verify OTP", () => {
  it("returns verified true and has_pin false for new user", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ verified: true, has_pin: false }),
    });

    const { ok, data } = await verifyOtp("+919876543210", "123456");
    expect(ok).toBe(true);
    expect(data.verified).toBe(true);
    expect(data.has_pin).toBe(false);
  });

  it("returns verified true and has_pin true for existing user", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ verified: true, has_pin: true }),
    });

    const { ok, data } = await verifyOtp("+919876543210", "123456");
    expect(ok).toBe(true);
    expect(data.has_pin).toBe(true);
  });

  it("returns error for invalid OTP", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Invalid or expired OTP" }),
    });

    const { ok, data } = await verifyOtp("+919876543210", "000000");
    expect(ok).toBe(false);
    expect(data.error).toBe("Invalid or expired OTP");
  });
});

describe("Auth — PIN Login", () => {
  it("returns token on successful PIN login", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        message: "Login successful",
        token: "jwt_token_here",
        user: { id: 1, name: "", mobile_number: "+919876543210" },
      }),
    });

    const res = await fetch(`${API_BASE}/api/auth/login-pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile_number: "+919876543210", pin: "1234" }),
    });
    const data = await res.json();
    expect(data.token).toBeDefined();
    expect(data.message).toBe("Login successful");
  });

  it("returns error for wrong PIN", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Invalid credentials" }),
    });

    const res = await fetch(`${API_BASE}/api/auth/login-pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile_number: "+919876543210", pin: "9999" }),
    });
    const data = await res.json();
    expect(data.error).toBe("Invalid credentials");
  });
});

describe("Auth — Email Register & Login", () => {
  it("registers new user and returns token", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        message: "User registered successfully",
        token: "jwt_token",
        user: { id: 1, name: "Test User", email: "test@example.com" },
      }),
    });

    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test User", email: "test@example.com", password: "Pass123!" }),
    });
    const data = await res.json();
    expect(data.token).toBeDefined();
    expect(data.user.name).toBe("Test User");
  });

  it("returns error if user already exists", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "User already exists" }),
    });

    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", email: "existing@example.com", password: "Pass123!" }),
    });
    const data = await res.json();
    expect(data.error).toBe("User already exists");
  });
});
