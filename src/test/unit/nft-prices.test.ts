import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
global.fetch = mockFetch;

beforeEach(() => mockFetch.mockReset());

// Same logic as NFTPage
async function fetchCryptoPrices() {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum,solana,binancecoin&vs_currencies=usd"
    );
    const data = await res.json();
    return {
      ETH: data.ethereum?.usd ?? 0,
      SOL: data.solana?.usd ?? 0,
      BNB: data.binancecoin?.usd ?? 0,
    };
  } catch {
    return { ETH: 3200, SOL: 140, BNB: 580 };
  }
}

function getUsdPrice(price: number, currency: string, prices: Record<string, number>) {
  return price * (prices[currency] ?? 0);
}

describe("NFT Real Prices", () => {
  it("fetches ETH, SOL, BNB prices from CoinGecko", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ethereum: { usd: 3500 },
        solana: { usd: 150 },
        binancecoin: { usd: 600 },
      }),
    });

    const prices = await fetchCryptoPrices();
    expect(prices.ETH).toBe(3500);
    expect(prices.SOL).toBe(150);
    expect(prices.BNB).toBe(600);
  });

  it("uses fallback prices when API fails", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Network error"));
    const prices = await fetchCryptoPrices();
    expect(prices.ETH).toBe(3200);
    expect(prices.SOL).toBe(140);
    expect(prices.BNB).toBe(580);
  });

  it("calculates correct USD price for NFT", () => {
    const prices = { ETH: 3500, SOL: 150, BNB: 600 };
    expect(getUsdPrice(2.5, "ETH", prices)).toBe(8750);
    expect(getUsdPrice(45, "SOL", prices)).toBe(6750);
    expect(getUsdPrice(3.2, "BNB", prices)).toBeCloseTo(1920);
  });

  it("returns 0 for unknown currency", () => {
    const prices = { ETH: 3500 };
    expect(getUsdPrice(1, "UNKNOWN", prices)).toBe(0);
  });
});
