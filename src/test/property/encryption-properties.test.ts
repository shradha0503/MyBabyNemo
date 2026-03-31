import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { CryptoService } from "@/services/wallet/CryptoService";

// Feature: nemo-crypto-wallet, Property 4: Encryption Key Derivation Consistency
// Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip

const cryptoService = new CryptoService();

/**
 * Generator for valid passwords (min 8 chars, uppercase, lowercase, digit).
 * Constrained to printable ASCII to avoid encoding edge cases.
 */
const upperChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const lowerChars = "abcdefghijklmnopqrstuvwxyz".split("");
const digitChars = "0123456789".split("");

const validPasswordArb = fc
  .tuple(
    fc.array(fc.constantFrom(...upperChars), { minLength: 1, maxLength: 4 }).map((a) => a.join("")),
    fc.array(fc.constantFrom(...lowerChars), { minLength: 1, maxLength: 4 }).map((a) => a.join("")),
    fc.array(fc.constantFrom(...digitChars), { minLength: 1, maxLength: 4 }).map((a) => a.join("")),
    fc.string({ minLength: 0, maxLength: 8 }),
  )
  .map(([upper, lower, digit, extra]) => upper + lower + digit + extra);

/**
 * Generator for arbitrary sensitive data strings (mnemonics, private keys, etc.)
 * Uses printable ASCII to stay within valid UTF-8 text encoding.
 */
const sensitiveDataArb = fc.string({ minLength: 1, maxLength: 512 });

// ---------------------------------------------------------------------------
// Property 4: Encryption Key Derivation Consistency
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 3.2
 *
 * Property 4: For any password and salt pair, deriving an encryption key using
 * PBKDF2 with the same password and salt SHALL always produce the same key, and
 * deriving with different salts SHALL produce different keys.
 *
 * Note: CryptoKey objects are non-extractable by design (Web Crypto API), so we
 * verify consistency indirectly: a key derived from (password, salt) must
 * successfully decrypt data encrypted with another key derived from the same
 * (password, salt), and must FAIL to decrypt data encrypted with a key derived
 * from a different salt.
 */
describe("Property 4: Encryption Key Derivation Consistency", () => {
  it("same password + same salt always produces a key that decrypts the same ciphertext", async () => {
    // Feature: nemo-crypto-wallet, Property 4: Encryption Key Derivation Consistency
    await fc.assert(
      fc.asyncProperty(validPasswordArb, sensitiveDataArb, async (password, data) => {
        const salt = cryptoService.generateSalt();

        // Derive two independent keys from the same password + salt
        const key1 = await cryptoService.deriveEncryptionKey(password, salt);
        const key2 = await cryptoService.deriveEncryptionKey(password, salt);

        // Encrypt with key1, decrypt with key2 — must succeed and return original data
        const encrypted = await cryptoService.encrypt(data, key1);
        const decrypted = await cryptoService.decrypt(encrypted, key2);

        expect(decrypted).toBe(data);
      }),
      { numRuns: 100 }
    );
  });

  it("same password + different salt produces keys that cannot decrypt each other's ciphertext", async () => {
    // Feature: nemo-crypto-wallet, Property 4: Encryption Key Derivation Consistency
    await fc.assert(
      fc.asyncProperty(validPasswordArb, sensitiveDataArb, async (password, data) => {
        const salt1 = cryptoService.generateSalt();
        const salt2 = cryptoService.generateSalt();

        const key1 = await cryptoService.deriveEncryptionKey(password, salt1);
        const key2 = await cryptoService.deriveEncryptionKey(password, salt2);

        // Encrypt with key1, attempt to decrypt with key2 — must fail
        const encrypted = await cryptoService.encrypt(data, key1);

        await expect(cryptoService.decrypt(encrypted, key2)).rejects.toThrow();
      }),
      { numRuns: 100 }
    );
  });

  it("different passwords + same salt produce keys that cannot decrypt each other's ciphertext", async () => {
    // Feature: nemo-crypto-wallet, Property 4: Encryption Key Derivation Consistency
    await fc.assert(
      fc.asyncProperty(
        validPasswordArb,
        validPasswordArb,
        sensitiveDataArb,
        async (password1, password2, data) => {
          // Only test when passwords differ
          fc.pre(password1 !== password2);

          const salt = cryptoService.generateSalt();

          const key1 = await cryptoService.deriveEncryptionKey(password1, salt);
          const key2 = await cryptoService.deriveEncryptionKey(password2, salt);

          const encrypted = await cryptoService.encrypt(data, key1);

          await expect(cryptoService.decrypt(encrypted, key2)).rejects.toThrow();
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 5: Encryption Round-Trip
// ---------------------------------------------------------------------------

/**
 * Validates: Requirements 3.3, 3.5
 *
 * Property 5: For any sensitive data (mnemonic or private key) and encryption
 * key, encrypting the data then decrypting with the same key SHALL produce the
 * original data unchanged.
 */
describe("Property 5: Encryption Round-Trip", () => {
  it("encrypt then decrypt with the same key always returns the original data", async () => {
    // Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip
    await fc.assert(
      fc.asyncProperty(validPasswordArb, sensitiveDataArb, async (password, data) => {
        const salt = cryptoService.generateSalt();
        const key = await cryptoService.deriveEncryptionKey(password, salt);

        const encrypted = await cryptoService.encrypt(data, key);
        const decrypted = await cryptoService.decrypt(encrypted, key);

        expect(decrypted).toBe(data);
      }),
      { numRuns: 100 }
    );
  });

  it("round-trip preserves mnemonic-like data (12-word phrases)", async () => {
    // Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip
    // Simulate mnemonic strings: 12 lowercase words separated by spaces
    const wordArb = fc.string({ minLength: 3, maxLength: 8 }).filter((s) =>
      /^[a-z]+$/.test(s)
    );
    const mnemonicLikeArb = fc
      .array(wordArb, { minLength: 12, maxLength: 12 })
      .map((words) => words.join(" "));

    await fc.assert(
      fc.asyncProperty(validPasswordArb, mnemonicLikeArb, async (password, mnemonic) => {
        const salt = cryptoService.generateSalt();
        const key = await cryptoService.deriveEncryptionKey(password, salt);

        const encrypted = await cryptoService.encrypt(mnemonic, key);
        const decrypted = await cryptoService.decrypt(encrypted, key);

        expect(decrypted).toBe(mnemonic);
      }),
      { numRuns: 100 }
    );
  });

  it("round-trip preserves private-key-like data (hex strings)", async () => {
    // Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip
    // Simulate Ethereum private keys: 0x-prefixed 64-char hex strings
    const hexChars = "0123456789abcdef".split("");
    const privateKeyLikeArb = fc
      .array(fc.constantFrom(...hexChars), { minLength: 64, maxLength: 64 })
      .map((chars) => "0x" + chars.join(""));

    await fc.assert(
      fc.asyncProperty(validPasswordArb, privateKeyLikeArb, async (password, privateKey) => {
        const salt = cryptoService.generateSalt();
        const key = await cryptoService.deriveEncryptionKey(password, salt);

        const encrypted = await cryptoService.encrypt(privateKey, key);
        const decrypted = await cryptoService.decrypt(encrypted, key);

        expect(decrypted).toBe(privateKey);
      }),
      { numRuns: 100 }
    );
  });

  it("each encryption of the same data produces a different ciphertext (IV randomness)", async () => {
    // Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip
    // Verifies that the IV is freshly generated on each encrypt call
    await fc.assert(
      fc.asyncProperty(validPasswordArb, sensitiveDataArb, async (password, data) => {
        const salt = cryptoService.generateSalt();
        const key = await cryptoService.deriveEncryptionKey(password, salt);

        const encrypted1 = await cryptoService.encrypt(data, key);
        const encrypted2 = await cryptoService.encrypt(data, key);

        // Ciphertexts should differ due to random IVs
        expect(encrypted1.ciphertext).not.toBe(encrypted2.ciphertext);
        expect(encrypted1.iv).not.toBe(encrypted2.iv);

        // But both must still decrypt to the original data
        const decrypted1 = await cryptoService.decrypt(encrypted1, key);
        const decrypted2 = await cryptoService.decrypt(encrypted2, key);
        expect(decrypted1).toBe(data);
        expect(decrypted2).toBe(data);
      }),
      { numRuns: 100 }
    );
  });

  it("decryption with a wrong key always fails", async () => {
    // Feature: nemo-crypto-wallet, Property 5: Encryption Round-Trip
    await fc.assert(
      fc.asyncProperty(
        validPasswordArb,
        validPasswordArb,
        sensitiveDataArb,
        async (password1, password2, data) => {
          fc.pre(password1 !== password2);

          const salt = cryptoService.generateSalt();
          const correctKey = await cryptoService.deriveEncryptionKey(password1, salt);
          const wrongKey = await cryptoService.deriveEncryptionKey(password2, salt);

          const encrypted = await cryptoService.encrypt(data, correctKey);

          await expect(cryptoService.decrypt(encrypted, wrongKey)).rejects.toThrow();
        }
      ),
      { numRuns: 100 }
    );
  });
});
