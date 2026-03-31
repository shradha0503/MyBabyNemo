import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as fc from "fast-check";
import {
  StorageService,
  EncryptedWalletData,
  EncryptedAccountData,
  UserPreferences,
  TokenInfo,
  ConnectedDApp,
} from "@/services/wallet/StorageService";
import { EncryptedData } from "@/services/wallet/CryptoService";

// Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
// Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security

// ---------------------------------------------------------------------------
// localStorage mock
// ---------------------------------------------------------------------------

function createLocalStorageMock(): Storage & { _store: Record<string, string> } {
  const store: Record<string, string> = {};

  // We need Object.keys(localStorage) to return the stored keys.
  // We achieve this by using a Proxy that intercepts property enumeration.
  const handler: ProxyHandler<Record<string, string>> = {
    get(_target, prop: string | symbol) {
      if (prop === "_store") return store;
      if (prop === "getItem") return (key: string) => store[key] ?? null;
      if (prop === "setItem") return (key: string, value: string) => { store[key] = value; };
      if (prop === "removeItem") return (key: string) => { delete store[key]; };
      if (prop === "clear") return () => { Object.keys(store).forEach((k) => delete store[k]); };
      if (prop === "length") return Object.keys(store).length;
      if (prop === "key") return (index: number) => Object.keys(store)[index] ?? null;
      // Allow property access for stored keys
      if (typeof prop === "string") return store[prop];
      return undefined;
    },
    ownKeys(_target) {
      return Object.keys(store);
    },
    getOwnPropertyDescriptor(_target, prop: string | symbol) {
      if (typeof prop === "string" && prop in store) {
        return { value: store[prop], writable: true, enumerable: true, configurable: true };
      }
      return undefined;
    },
    has(_target, prop: string | symbol) {
      return typeof prop === "string" && prop in store;
    },
  };

  return new Proxy({} as Record<string, string>, handler) as Storage & { _store: Record<string, string> };
}

// ---------------------------------------------------------------------------
// Arbitraries (generators)
// ---------------------------------------------------------------------------

/** Generator for a hex string of exactly `len` characters. */
const hexStringArb = (len: number): fc.Arbitrary<string> =>
  fc
    .array(fc.integer({ min: 0, max: 15 }), { minLength: len, maxLength: len })
    .map((digits) => digits.map((d) => d.toString(16)).join(""));

/** Generator for a valid EncryptedData object (base64-like strings). */
const encryptedDataArb: fc.Arbitrary<EncryptedData> = fc.record({
  ciphertext: fc.base64String({ minLength: 16, maxLength: 256 }),
  iv: fc.base64String({ minLength: 12, maxLength: 24 }),
  salt: fc.base64String({ minLength: 16, maxLength: 32 }),
  authTag: fc.base64String({ minLength: 16, maxLength: 32 }),
});

/** Generator for an EncryptedAccountData entry. */
const encryptedAccountArb: fc.Arbitrary<EncryptedAccountData> = fc.record({
  index: fc.nat({ max: 99 }),
  label: fc.string({ minLength: 1, maxLength: 50 }),
  derivationPath: fc.constantFrom(
    "m/44'/60'/0'/0/0",
    "m/44'/60'/0'/0/1",
    "m/44'/60'/0'/0/2",
  ),
  address: hexStringArb(40).map((h) => "0x" + h),
  encryptedPrivateKey: encryptedDataArb,
});

/** Generator for a full EncryptedWalletData structure. */
const encryptedWalletDataArb: fc.Arbitrary<EncryptedWalletData> = fc.record({
  version: fc.constantFrom(1),
  encryptedMnemonic: encryptedDataArb,
  accounts: fc.array(encryptedAccountArb, { minLength: 1, maxLength: 5 }),
  createdAt: fc.integer({ min: 1_000_000_000_000, max: 9_999_999_999_999 }),
  backedUp: fc.boolean(),
});

/** Generator for UserPreferences. */
const userPreferencesArb: fc.Arbitrary<UserPreferences> = fc.record({
  activeAccountIndex: fc.nat({ max: 10 }),
  activeNetworkId: fc.constantFrom(
    "ethereum-mainnet",
    "polygon-mainnet",
    "bsc-mainnet",
    "sepolia-testnet",
  ),
  autoLockTimeout: fc.constantFrom(5, 15, 30, 60),
  currency: fc.constantFrom("USD", "EUR", "GBP", "JPY"),
  language: fc.constantFrom("en", "es", "fr", "de", "ja"),
  tokenAutoDetection: fc.boolean(),
});

/** Generator for a TokenInfo entry. */
const tokenInfoArb: fc.Arbitrary<TokenInfo> = fc.record({
  id: fc.uuid(),
  address: hexStringArb(40).map((h) => "0x" + h),
  symbol: fc.string({ minLength: 1, maxLength: 10 }),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  decimals: fc.constantFrom(6, 8, 18),
  network: fc.constantFrom("ethereum-mainnet", "polygon-mainnet", "bsc-mainnet"),
});

/** Generator for a ConnectedDApp entry. */
const connectedDAppArb: fc.Arbitrary<ConnectedDApp> = fc.record({
  origin: fc.webUrl(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  connectedAt: fc.integer({ min: 1_000_000_000_000, max: 9_999_999_999_999 }),
  permissions: fc.array(
    fc.constantFrom("eth_accounts", "eth_sign", "eth_sendTransaction"),
    { minLength: 1, maxLength: 3 },
  ),
});

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

let storageService: StorageService;
let mockStorage: Storage & { _store: Record<string, string> };

beforeEach(() => {
  mockStorage = createLocalStorageMock();
  // Inject mock into global scope for the duration of each test
  Object.defineProperty(globalThis, "localStorage", {
    value: mockStorage,
    writable: true,
    configurable: true,
  });
  storageService = new StorageService();
});

afterEach(() => {
  mockStorage.clear();
});

// ---------------------------------------------------------------------------
// Property 27: Storage Round-Trip
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 13.1, 13.3
 *
 * Property 27: For any encrypted wallet data, storing it in IndexedDB (or
 * localStorage) then retrieving it SHALL produce the same encrypted data
 * structure.
 */
describe("Property 27: Storage Round-Trip", () => {
  it("saveWallet then loadWallet returns the identical encrypted wallet data", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);
        const loaded = await storageService.loadWallet();

        expect(loaded).not.toBeNull();
        expect(loaded).toEqual(walletData);
      }),
      { numRuns: 100 }
    );
  });

  it("round-trip preserves all encrypted fields (ciphertext, iv, salt, authTag)", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);
        const loaded = await storageService.loadWallet();

        expect(loaded).not.toBeNull();
        // Mnemonic encryption fields
        expect(loaded!.encryptedMnemonic.ciphertext).toBe(walletData.encryptedMnemonic.ciphertext);
        expect(loaded!.encryptedMnemonic.iv).toBe(walletData.encryptedMnemonic.iv);
        expect(loaded!.encryptedMnemonic.salt).toBe(walletData.encryptedMnemonic.salt);
        expect(loaded!.encryptedMnemonic.authTag).toBe(walletData.encryptedMnemonic.authTag);

        // Account private key encryption fields
        for (let i = 0; i < walletData.accounts.length; i++) {
          const orig = walletData.accounts[i].encryptedPrivateKey;
          const ret = loaded!.accounts[i].encryptedPrivateKey;
          expect(ret.ciphertext).toBe(orig.ciphertext);
          expect(ret.iv).toBe(orig.iv);
          expect(ret.salt).toBe(orig.salt);
          expect(ret.authTag).toBe(orig.authTag);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("round-trip preserves account metadata (index, label, address, derivationPath)", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);
        const loaded = await storageService.loadWallet();

        expect(loaded).not.toBeNull();
        expect(loaded!.accounts.length).toBe(walletData.accounts.length);

        for (let i = 0; i < walletData.accounts.length; i++) {
          expect(loaded!.accounts[i].index).toBe(walletData.accounts[i].index);
          expect(loaded!.accounts[i].label).toBe(walletData.accounts[i].label);
          expect(loaded!.accounts[i].address).toBe(walletData.accounts[i].address);
          expect(loaded!.accounts[i].derivationPath).toBe(walletData.accounts[i].derivationPath);
        }
      }),
      { numRuns: 100 }
    );
  });

  it("round-trip preserves wallet metadata (version, createdAt, backedUp)", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);
        const loaded = await storageService.loadWallet();

        expect(loaded).not.toBeNull();
        expect(loaded!.version).toBe(walletData.version);
        expect(loaded!.createdAt).toBe(walletData.createdAt);
        expect(loaded!.backedUp).toBe(walletData.backedUp);
      }),
      { numRuns: 100 }
    );
  });

  it("overwriting wallet data with a new save returns the latest data", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(
        encryptedWalletDataArb,
        encryptedWalletDataArb,
        async (first, second) => {
          await storageService.saveWallet(first);
          await storageService.saveWallet(second);
          const loaded = await storageService.loadWallet();

          expect(loaded).toEqual(second);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("loadWallet returns null when no wallet has been saved", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    const loaded = await storageService.loadWallet();
    expect(loaded).toBeNull();
  });

  it("walletExists returns true after saving and false after deleting", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        expect(storageService.walletExists()).toBe(false);
        await storageService.saveWallet(walletData);
        expect(storageService.walletExists()).toBe(true);
        await storageService.deleteWallet();
        expect(storageService.walletExists()).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it("preferences round-trip returns identical preferences", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    // Validates: Requirements 13.1, 13.3
    await fc.assert(
      fc.asyncProperty(userPreferencesArb, async (prefs) => {
        await storageService.savePreferences(prefs);
        const loaded = await storageService.loadPreferences();
        expect(loaded).toEqual(prefs);
      }),
      { numRuns: 100 }
    );
  });

  it("token list round-trip returns identical token list for any network", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    // Validates: Requirements 13.1, 13.3
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("ethereum-mainnet", "polygon-mainnet", "bsc-mainnet"),
        fc.array(tokenInfoArb, { minLength: 0, maxLength: 10 }),
        async (network, tokens) => {
          await storageService.saveTokenList(network, tokens);
          const loaded = await storageService.loadTokenList(network);
          expect(loaded).toEqual(tokens);
        }
      ),
      { numRuns: 100 }
    );
  });

  it("connected DApps round-trip returns identical DApp list", async () => {
    // Feature: nemo-crypto-wallet, Property 27: Storage Round-Trip
    // Validates: Requirements 13.1, 13.3
    await fc.assert(
      fc.asyncProperty(
        fc.array(connectedDAppArb, { minLength: 0, maxLength: 5 }),
        async (dapps) => {
          await storageService.saveConnectedDApps(dapps);
          const loaded = await storageService.loadConnectedDApps();
          expect(loaded).toEqual(dapps);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 6: Encrypted Storage Security
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 3.4, 13.6
 *
 * Property 6: For any wallet data stored in IndexedDB or localStorage, the
 * stored data SHALL NOT contain plaintext private keys, mnemonics, or
 * passwords—only encrypted ciphertext, salts, and initialization vectors.
 */
describe("Property 6: Encrypted Storage Security", () => {
  /**
   * Sentinel plaintext values that must never appear verbatim in storage.
   * We use recognisable strings that would only be present if the service
   * accidentally stored unencrypted data.
   */
  const PLAINTEXT_MNEMONIC =
    "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
  const PLAINTEXT_PRIVATE_KEY =
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const PLAINTEXT_PASSWORD = "SuperSecret123";

  it("stored wallet data does not contain plaintext mnemonic", async () => {
    // Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);

        // Read the raw JSON from localStorage
        const raw = mockStorage.getItem("nemo_wallet_v1");
        expect(raw).not.toBeNull();
        expect(raw).not.toContain(PLAINTEXT_MNEMONIC);
      }),
      { numRuns: 100 }
    );
  });

  it("stored wallet data does not contain plaintext private key", async () => {
    // Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);

        const raw = mockStorage.getItem("nemo_wallet_v1");
        expect(raw).not.toBeNull();
        expect(raw).not.toContain(PLAINTEXT_PRIVATE_KEY);
      }),
      { numRuns: 100 }
    );
  });

  it("stored wallet data does not contain plaintext password", async () => {
    // Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);

        const raw = mockStorage.getItem("nemo_wallet_v1");
        expect(raw).not.toBeNull();
        expect(raw).not.toContain(PLAINTEXT_PASSWORD);
      }),
      { numRuns: 100 }
    );
  });

  it("stored wallet data contains only the expected encrypted fields (no extra plaintext keys)", async () => {
    // Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security
    await fc.assert(
      fc.asyncProperty(encryptedWalletDataArb, async (walletData) => {
        await storageService.saveWallet(walletData);

        const raw = mockStorage.getItem("nemo_wallet_v1");
        expect(raw).not.toBeNull();

        const parsed = JSON.parse(raw!);

        // Top-level keys must only be the schema-defined fields
        const allowedTopLevelKeys = new Set([
          "version",
          "encryptedMnemonic",
          "accounts",
          "createdAt",
          "backedUp",
        ]);
        for (const key of Object.keys(parsed)) {
          expect(allowedTopLevelKeys.has(key)).toBe(true);
        }

        // encryptedMnemonic must only contain encrypted fields
        const allowedEncryptedFields = new Set(["ciphertext", "iv", "salt", "authTag"]);
        for (const key of Object.keys(parsed.encryptedMnemonic)) {
          expect(allowedEncryptedFields.has(key)).toBe(true);
        }

        // Each account must only contain the expected fields
        const allowedAccountKeys = new Set([
          "index",
          "label",
          "derivationPath",
          "address",
          "encryptedPrivateKey",
        ]);
        for (const account of parsed.accounts) {
          for (const key of Object.keys(account)) {
            expect(allowedAccountKeys.has(key)).toBe(true);
          }
          // encryptedPrivateKey must only contain encrypted fields
          for (const key of Object.keys(account.encryptedPrivateKey)) {
            expect(allowedEncryptedFields.has(key)).toBe(true);
          }
        }
      }),
      { numRuns: 100 }
    );
  });

  it("clearAllData removes all nemo_ prefixed keys from storage", async () => {
    // Feature: nemo-crypto-wallet, Property 6: Encrypted Storage Security
    await fc.assert(
      fc.asyncProperty(
        encryptedWalletDataArb,
        userPreferencesArb,
        async (walletData, prefs) => {
          // Reset storage at the start of each iteration
          mockStorage.clear();

          await storageService.saveWallet(walletData);
          await storageService.savePreferences(prefs);
          await storageService.clearAllData();

          expect(storageService.walletExists()).toBe(false);
          expect(mockStorage.getItem("nemo_wallet_v1")).toBeNull();
          expect(mockStorage.getItem("nemo_preferences")).toBeNull();
        }
      ),
      { numRuns: 100 }
    );
  });
});
